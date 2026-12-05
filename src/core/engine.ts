import { ACHIEVEMENTS, type AchievementCtx, type AchievementDef } from '../data/achievements';
import { LINEUPS, type LineupDef } from '../data/lineups';
import { RARITY_META, RARITY_ORDER } from '../data/meta';
import { PACK_BY_ID, poolOf } from '../data/packs';
import { PLAYERS } from '../data/players';
import type { PackId, PackOpening, Player, PullResult, Rarity } from '../data/types';
import { getSave, patchSave, todayKey, xpNeeded, type SaveData } from './persistence';

/** 等级带来的高稀有度加成上限（每级 +2%，最高 +58%） */
const LEVEL_BONUS = 0.02;
const LEVEL_CAP = 30;
/** 40 抽必出 UR（若该卡池含 UR） */
const PITY_UR = 40;

export interface OpenOutcome {
  opening: PackOpening;
  newAchievements: AchievementDef[];
  newLineups: LineupDef[];
  leveledTo: number | null;
}

export type OpenResult = { ok: true; outcome: OpenOutcome } | { ok: false; error: string };

export interface DailyResult {
  ok: boolean;
  gold: number;
  essence: number;
  msg: string;
}

/** 等级修正后的各稀有度权重（用于 UI 展示与抽卡） */
export function effectiveOdds(packId: PackId, level = getSave().level): Record<Rarity, number> {
  const pack = PACK_BY_ID.get(packId);
  if (!pack) return { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 };
  const bonus = Math.min(Math.max(level - 1, 0), LEVEL_CAP) * LEVEL_BONUS;
  const raw: Record<Rarity, number> = {
    N: pack.odds.N,
    R: pack.odds.R,
    SR: pack.odds.SR * (1 + bonus),
    SSR: pack.odds.SSR * (1 + bonus * 1.25),
    UR: pack.odds.UR * (1 + bonus * 1.5),
  };
  const total = RARITY_ORDER.reduce((sum, r) => sum + raw[r], 0);
  if (total <= 0) return { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 };
  const out = {} as Record<Rarity, number>;
  RARITY_ORDER.forEach((r) => { out[r] = raw[r] / total; });
  return out;
}

function rollRarity(packId: PackId, level: number, pity: number): Rarity {
  const pack = PACK_BY_ID.get(packId);
  if (!pack) return 'N';
  if (pack.odds.UR > 0 && pity >= PITY_UR - 1) return 'UR';
  const odds = effectiveOdds(packId, level);
  const roll = Math.random();
  let acc = 0;
  for (const rarity of RARITY_ORDER) {
    acc += odds[rarity];
    if (roll < acc) return rarity;
  }
  return 'R';
}

/** 在卡池里找指定稀有度的选手；若该稀有度为空则向下兼容 */
function pickPlayer(pool: Player[], rarity: Rarity): Player {
  const order = [...RARITY_ORDER];
  let idx = order.indexOf(rarity);
  while (idx >= 0) {
    const candidates = pool.filter((p) => p.rarity === order[idx]);
    if (candidates.length > 0) {
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      if (picked) return picked;
    }
    idx -= 1;
  }
  const fallback = pool[Math.floor(Math.random() * pool.length)];
  if (fallback) return fallback;
  const anyPlayer = PLAYERS[Math.floor(Math.random() * PLAYERS.length)];
  if (!anyPlayer) throw new Error('选手数据库为空');
  return anyPlayer;
}

function pullXp(rarity: Rarity): number {
  return { N: 10, R: 16, SR: 30, SSR: 60, UR: 120 }[rarity];
}

function grantAchievements(save: SaveData): AchievementDef[] {
  const ctx: AchievementCtx = {
    save,
    dexCount: Object.keys(save.dex).length,
    activeLineups: save.lineups.length,
  };
  const unlocked: AchievementDef[] = [];
  for (const def of ACHIEVEMENTS) {
    if (save.achievements[def.id]) continue;
    if (!def.check(ctx)) continue;
    save.achievements[def.id] = Date.now();
    save.gold += def.gold;
    save.essence += def.essence;
    save.stats.goldEarned += def.gold;
    save.stats.essenceEarned += def.essence;
    unlocked.push(def);
  }
  return unlocked;
}

function grantLineups(save: SaveData): LineupDef[] {
  const unlocked: LineupDef[] = [];
  for (const lineup of LINEUPS) {
    if (save.lineups.includes(lineup.id)) continue;
    if (!lineup.requires.every((id) => !!save.dex[id])) continue;
    save.lineups.push(lineup.id);
    save.gold += lineup.gold;
    save.essence += lineup.essence;
    save.stats.goldEarned += lineup.gold;
    save.stats.essenceEarned += lineup.essence;
    unlocked.push(lineup);
  }
  return unlocked;
}

/** 开包：校验金币 → 抽卡 → 入图鉴 → 结算成就 / 羁绊 */
export function openPack(packId: PackId): OpenResult {
  const pack = PACK_BY_ID.get(packId);
  if (!pack) return { ok: false, error: '卡包不存在' };
  const save = getSave();
  if (save.gold < pack.price) return { ok: false, error: '金币不足' };

  const pool = poolOf(pack);
  if (pool.length === 0) return { ok: false, error: '卡池是空的' };

  let leveledTo: number | null = null;
  let newAchievements: AchievementDef[] = [];
  let newLineups: LineupDef[] = [];
  let result: OpenResult = { ok: false, error: '未知错误' };

  patchSave((s) => {
    s.gold -= pack.price;
    s.stats.spentGold += pack.price;
    s.stats.packsOpened += 1;
    s.packs[packId] = (s.packs[packId] ?? 0) + 1;

    // 先决定稀有度，再套保底，最后选人
    const rarities: Rarity[] = [];
    for (let i = 0; i < pack.cards; i += 1) rarities.push(rollRarity(packId, s.level, s.pity));

    const hasSrPlus = rarities.some((r) => RARITY_ORDER.indexOf(r) >= 2);
    if (pack.price >= 700 && !hasSrPlus && rarities.length > 0) {
      rarities[rarities.length - 1] = 'SR';
    }

    const cards: PullResult[] = [];
    const now = Date.now();
    let xpGain = 0;
    rarities.forEach((rarity, index) => {
      const player = pickPlayer(pool, rarity);
      const entry = s.dex[player.id];
      const isNew = !entry;
      const essence = isNew ? 0 : RARITY_META[rarity].essence;
      if (entry) {
        entry.count += 1;
        entry.lastAt = now;
      } else {
        s.dex[player.id] = { count: 1, firstAt: now, lastAt: now, rarity: player.rarity };
      }
      if (essence > 0) {
        s.essence += essence;
        s.stats.essenceEarned += essence;
      }
      s.stats.totalPulls += 1;
      s.stats.byRarity[rarity] += 1;
      if (rarity === 'UR') s.pity = 0;
      else s.pity += 1;
      xpGain += pullXp(rarity);
      cards.push({ player, rarity, isNew, essence, packId, index });
      s.recent.unshift({ playerId: player.id, rarity, isNew, at: now, packId });
    });
    s.recent = s.recent.slice(0, 40);
    s.xp += xpGain;
    while (s.xp >= xpNeeded(s.level)) {
      s.xp -= xpNeeded(s.level);
      s.level += 1;
      const reward = 100 + s.level * 20;
      s.gold += reward;
      s.essence += 10;
      s.stats.goldEarned += reward;
      s.stats.essenceEarned += 10;
      leveledTo = s.level;
    }

    newLineups = grantLineups(s);
    newAchievements = grantAchievements(s);

    const opening: PackOpening = { packId, cards, at: now };
    result = { ok: true, outcome: { opening, newAchievements, newLineups, leveledTo } };
  });

  return result;
}

/** 每日免费补给：300 金币 + 40 精粹 */
export function claimDaily(): DailyResult {
  const key = todayKey();
  const save = getSave();
  if (save.lastDaily === key) return { ok: false, gold: 0, essence: 0, msg: '今天已经领过啦，明天再来' };
  let gold = 0;
  let essence = 0;
  patchSave((s) => {
    s.lastDaily = key;
    s.gold += 300;
    s.essence += 40;
    s.stats.goldEarned += 300;
    s.stats.essenceEarned += 40;
    gold = 300;
    essence = 40;
    grantAchievements(s);
  });
  return { ok: true, gold, essence, msg: '补给已到账' };
}

export function canClaimDaily(): boolean {
  return getSave().lastDaily !== todayKey();
}

/** 金币兑换精粹 */
export const EXCHANGE_GOLD = 1000;
export const EXCHANGE_ESSENCE = 120;

export function exchangeGoldToEssence(times = 1): { ok: boolean; msg: string } {
  const save = getSave();
  const cost = EXCHANGE_GOLD * times;
  if (save.gold < cost) return { ok: false, msg: '金币不足' };
  patchSave((s) => {
    s.gold -= cost;
    s.essence += EXCHANGE_ESSENCE * times;
    s.stats.spentGold += cost;
    s.stats.essenceEarned += EXCHANGE_ESSENCE * times;
    grantAchievements(s);
  });
  return { ok: true, msg: `获得 ${EXCHANGE_ESSENCE * times} 精粹` };
}

export const CRAFT_COST: Record<Exclude<Rarity, 'N'>, number> = {
  R: 60,
  SR: 180,
  SSR: 600,
  UR: 2500,
};

/** 用精粹定向合成选手 */
export function craft(playerId: string): { ok: boolean; msg: string } {
  const player = PLAYERS.find((p) => p.id === playerId);
  if (!player) return { ok: false, msg: '选手不存在' };
  if (player.rarity === 'N') return { ok: false, msg: 'N 卡无法合成' };
  const cost = CRAFT_COST[player.rarity];
  const save = getSave();
  if (save.essence < cost) return { ok: false, msg: `精粹不足（需要 ${cost}）` };

  patchSave((s) => {
    s.essence -= cost;
    s.stats.spentEssence += cost;
    const entry = s.dex[player.id];
    if (entry) {
      entry.count += 1;
      entry.lastAt = Date.now();
    } else {
      s.dex[player.id] = { count: 1, firstAt: Date.now(), lastAt: Date.now(), rarity: player.rarity };
    }
    s.stats.totalPulls += 1;
    s.stats.byRarity[player.rarity] += 1;
    grantLineups(s);
    grantAchievements(s);
  });
  return { ok: true, msg: `合成成功：${player.name}` };
}

/** 分解所有重复卡（保留 1 张），换取精粹 */
export function dustDuplicates(): { count: number; essence: number } {
  let count = 0;
  let essence = 0;
  patchSave((s) => {
    for (const [, entry] of Object.entries(s.dex)) {
      if (entry.count <= 1) continue;
      const extra = entry.count - 1;
      count += extra;
      essence += extra * RARITY_META[entry.rarity].essence;
      entry.count = 1;
    }
    if (essence > 0) {
      s.essence += essence;
      s.stats.essenceEarned += essence;
      grantAchievements(s);
    }
  });
  return { count, essence };
}

/** 图鉴概览 */
export function collectionSummary(): {
  owned: number;
  total: number;
  pct: number;
  byRarity: Record<Rarity, { owned: number; total: number }>;
  duplicates: number;
} {
  const save = getSave();
  const byRarity = {} as Record<Rarity, { owned: number; total: number }>;
  RARITY_ORDER.forEach((r) => { byRarity[r] = { owned: 0, total: 0 }; });
  for (const p of PLAYERS) byRarity[p.rarity].total += 1;
  let duplicates = 0;
  for (const [id, entry] of Object.entries(save.dex)) {
    const player = PLAYERS.find((p) => p.id === id);
    if (!player) continue;
    byRarity[player.rarity].owned += 1;
    if (entry.count > 1) duplicates += entry.count - 1;
  }
  const owned = Object.keys(save.dex).length;
  const total = PLAYERS.length;
  return { owned, total, pct: total ? Math.round((owned / total) * 100) : 0, byRarity, duplicates };
}

/** 手动再检查一次羁绊与成就（用于设置页/调试） */
export function settle(): { achievements: AchievementDef[]; lineups: LineupDef[] } {
  let achievements: AchievementDef[] = [];
  let lineups: LineupDef[] = [];
  patchSave((s) => {
    lineups = grantLineups(s);
    achievements = grantAchievements(s);
  });
  return { achievements, lineups };
}
