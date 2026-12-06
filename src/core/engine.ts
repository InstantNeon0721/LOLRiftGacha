import {
  ACHIEVEMENTS,
  achievementXp,
  type AchievementCtx,
  type AchievementDef,
} from '../data/achievements';
import { LINEUPS, LINEUP_XP, type LineupDef } from '../data/lineups';
import { RARITY_META, RARITY_ORDER } from '../data/meta';
import { CRAFT_RECIPES, PACK_BY_ID, poolOf, type CraftRecipe } from '../data/packs';
import { getPlayer } from '../data/players';
import type { PackId, PackOpening, PlayerVersion, PullResult, Rarity } from '../data/types';
import { PLAYER_VERSIONS, VERSION_BY_ID, ownsPlayer } from '../data/versions';
import { getSave, patchSave, todayKey, xpNeeded, type SaveData } from './persistence';

/** 等级带来的高稀有度加成上限（每级 +2%，最高 +58%） */
const LEVEL_BONUS = 0.02;
const LEVEL_CAP = 30;

/** 跨卡包共享保底阈值（抽数） */
export const PITY_THRESHOLDS: Record<Rarity, number> = {
  N: 0,
  R: 10,
  SR: 30,
  SSR: 100,
  UR: 300,
};

/** 每 6 小时刷新一次货架 / 免费基础包 */
export const FREE_INTERVAL = 6 * 60 * 60 * 1000;

export interface OpenOutcome {
  opening: PackOpening;
  newAchievements: AchievementDef[];
  newLineups: LineupDef[];
  leveledTo: number | null;
  /** 本次开包前的等级；未升级时为 null */
  leveledFrom: number | null;
  xpGained: number;
  remaining: number;
  chests: number;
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

function rankOf(rarity: Rarity): number {
  return RARITY_ORDER.indexOf(rarity);
}

function pityForced(pity: SaveData['pity']): Rarity | null {
  if (pity.ur >= PITY_THRESHOLDS.UR - 1) return 'UR';
  if (pity.ssr >= PITY_THRESHOLDS.SSR - 1) return 'SSR';
  if (pity.sr >= PITY_THRESHOLDS.SR - 1) return 'SR';
  if (pity.r >= PITY_THRESHOLDS.R - 1) return 'R';
  return null;
}

/** 只在本池实际存在的稀有度上滚点，避免出现池子里没有的稀有度 */
function rollRarity(packId: PackId, level: number, pity: SaveData['pity'], pool: PlayerVersion[]): Rarity {
  const pack = PACK_BY_ID.get(packId);
  if (!pack) return 'N';
  const present = new Set(pool.map((p) => p.rarity));
  const forced = pityForced(pity);
  if (forced && present.has(forced)) return forced;

  const odds = effectiveOdds(packId, level);
  const total = RARITY_ORDER.reduce((sum, r) => (present.has(r) ? sum + odds[r] : sum), 0);
  const roll = Math.random() * (total > 0 ? total : 1);
  let acc = 0;
  for (const rarity of RARITY_ORDER) {
    if (!present.has(rarity)) continue;
    acc += odds[rarity];
    if (roll < acc) return rarity;
  }
  return pool[0]?.rarity ?? 'N';
}

/** 在卡池里找指定稀有度的赛季版本；若该稀有度为空则向下兼容 */
function pickVersion(pool: PlayerVersion[], rarity: Rarity): PlayerVersion {
  let idx = rankOf(rarity);
  while (idx >= 0) {
    const candidates = pool.filter((v) => v.rarity === RARITY_ORDER[idx]);
    if (candidates.length > 0) {
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      if (picked) return picked;
    }
    idx -= 1;
  }
  const fallback = pool[Math.floor(Math.random() * pool.length)];
  if (fallback) return fallback;
  const anyVersion = PLAYER_VERSIONS[0];
  if (!anyVersion) throw new Error('选手版本数据库为空');
  return anyVersion;
}

function pullXp(rarity: Rarity): number {
  return { N: 10, R: 16, SR: 30, SSR: 60, UR: 120 }[rarity];
}

function bumpPity(pity: SaveData['pity'], rarity: Rarity): void {
  pity.r += 1;
  pity.sr += 1;
  pity.ssr += 1;
  pity.ur += 1;
  if (rankOf(rarity) >= rankOf('R')) pity.r = 0;
  if (rankOf(rarity) >= rankOf('SR')) pity.sr = 0;
  if (rankOf(rarity) >= rankOf('SSR')) pity.ssr = 0;
  if (rarity === 'UR') pity.ur = 0;
}

/** 增加经验并结算升级宝箱，返回升到的最高等级 */
export function addXp(save: SaveData, amount: number): number | null {
  let leveledTo: number | null = null;
  save.xp += amount;
  while (save.xp >= xpNeeded(save.level)) {
    save.xp -= xpNeeded(save.level);
    save.level += 1;
    save.chests += 1;
    leveledTo = save.level;
    if (save.level >= 99) {
      save.xp = 0;
      break;
    }
  }
  return leveledTo;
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
    save.stats.goldEarned += def.gold;
    addXp(save, achievementXp(def));
    unlocked.push(def);
  }
  return unlocked;
}

function grantLineups(save: SaveData): LineupDef[] {
  const unlocked: LineupDef[] = [];
  for (const lineup of LINEUPS) {
    if (save.lineups.includes(lineup.id)) continue;
    if (!lineup.requiredPlayers.every((id) => ownsPlayer(save.dex, id))) continue;
    save.lineups.push(lineup.id);
    save.gold += lineup.gold;
    save.essence += lineup.essence;
    save.stats.goldEarned += lineup.gold;
    save.stats.essenceEarned += lineup.essence;
    addXp(save, lineup.xp || LINEUP_XP);
    unlocked.push(lineup);
  }
  return unlocked;
}

/** 开包：消耗库存 → 抽卡 → 入图鉴 → 结算经验 / 宝箱 / 成就 / 羁绊 */
export function openPack(packId: PackId, count = 1): OpenResult {
  const pack = PACK_BY_ID.get(packId);
  if (!pack) return { ok: false, error: '卡包不存在' };
  const save = getSave();
  const packsToOpen = Math.max(1, Math.min(10, Math.floor(count)));
  const stock = save.inventory[packId] ?? 0;
  if (stock < packsToOpen) return { ok: false, error: `库存不足（剩 ${stock} 包）` };
  if (pack.level && save.level < pack.level) return { ok: false, error: `需要等级 Lv.${pack.level}` };
  const pool = poolOf(pack);
  if (pool.length === 0) return { ok: false, error: '卡池是空的' };

  let result: OpenResult = { ok: false, error: '未知错误' };

  patchSave((s) => {
    const left = (s.inventory[packId] ?? 0) - packsToOpen;
    if (left > 0) s.inventory[packId] = left;
    else delete s.inventory[packId];
    s.stats.packsOpened += packsToOpen;
    s.packs[packId] = (s.packs[packId] ?? 0) + packsToOpen;

    const cards: PullResult[] = [];
    const levelBefore = s.level;
    const now = Date.now();
    let xpGain = 0;
    let index = 0;

    for (let p = 0; p < packsToOpen; p += 1) {
      const rarities: Rarity[] = [];
      for (let i = 0; i < pack.cards; i += 1) {
        rarities.push(rollRarity(packId, s.level, s.pity, pool));
      }
      // 卡包自带保底：若整包没有达到保底稀有度，把最后一张升级
      if (pack.guarantee) {
        const minRank = rankOf(pack.guarantee);
        const hasGuarantee = rarities.some((r) => rankOf(r) >= minRank);
        const poolHas = pool.some((pl) => rankOf(pl.rarity) >= minRank);
        if (!hasGuarantee && poolHas && rarities.length > 0) {
          rarities[rarities.length - 1] = pack.guarantee;
        }
      }

      for (const rarity of rarities) {
        const version = pickVersion(pool, rarity);
        const player = getPlayer(version.playerId);
        if (!player) continue;
        const actual = version.rarity;
        const entry = s.dex[version.id];
        const isNew = !entry;
        if (entry) {
          entry.count += 1;
          entry.lastAt = now;
        } else {
          s.dex[version.id] = { count: 1, firstAt: now, lastAt: now, rarity: actual };
        }
        bumpPity(s.pity, actual);
        s.stats.totalPulls += 1;
        s.stats.byRarity[actual] += 1;
        xpGain += pullXp(actual);
        cards.push({ player, version, rarity: actual, isNew, essence: 0, packId, index: index++ });
        s.recent.unshift({ playerId: player.id, versionId: version.id, rarity: actual, isNew, at: now, packId });
      }
    }

    s.recent = s.recent.slice(0, 40);
    const leveledTo = addXp(s, xpGain);
    const newLineups = grantLineups(s);
    const newAchievements = grantAchievements(s);
    const levelAfter = s.level;

    result = {
      ok: true,
      outcome: {
        opening: { packId, cards, at: now },
        newAchievements,
        newLineups,
        leveledTo: levelAfter > levelBefore ? levelAfter : leveledTo,
        leveledFrom: levelAfter > levelBefore ? levelBefore : null,
        xpGained: xpGain,
        remaining: left,
        chests: s.chests,
      },
    };
  });

  return result;
}

/** 市场购买卡包：扣金币，加入库存 */
export function buyPack(packId: PackId, qty = 1): { ok: boolean; msg: string } {
  const pack = PACK_BY_ID.get(packId);
  if (!pack) return { ok: false, msg: '卡包不存在' };
  if (pack.source !== 'market') return { ok: false, msg: '这个卡包不能直接购买' };
  if (pack.level && getSave().level < pack.level) return { ok: false, msg: `需要等级 Lv.${pack.level}` };
  const n = Math.max(1, Math.min(10, Math.floor(qty)));
  const cost = pack.price * n;
  const save = getSave();
  if (save.gold < cost) return { ok: false, msg: '金币不足' };
  patchSave((s) => {
    s.gold -= cost;
    s.stats.spentGold += cost;
    s.inventory[packId] = (s.inventory[packId] ?? 0) + n;
    grantAchievements(s);
  });
  return { ok: true, msg: `已购买 ${pack.name} ×${n}` };
}

/** 购买 10 级限定包（一次性） */
export function buyLevelPack(): { ok: boolean; msg: string } {
  const save = getSave();
  if (save.level < 10) return { ok: false, msg: '达到 Lv.10 后解锁' };
  if (save.levelPackClaimed > 0) return { ok: false, msg: '等级包已经购买过了' };
  const pack = PACK_BY_ID.get('level');
  if (!pack) return { ok: false, msg: '卡包不存在' };
  if (save.gold < pack.price) return { ok: false, msg: '金币不足' };
  patchSave((s) => {
    s.gold -= pack.price;
    s.stats.spentGold += pack.price;
    s.inventory.level = (s.inventory.level ?? 0) + 1;
    s.levelPackClaimed = s.level;
    grantAchievements(s);
  });
  return { ok: true, msg: '黄金等级包已放入库存' };
}

export function canClaimFreePack(): boolean {
  const save = getSave();
  return Date.now() - save.freePackAt >= FREE_INTERVAL;
}

export function freePackRemaining(): number {
  return Math.max(0, FREE_INTERVAL - (Date.now() - getSave().freePackAt));
}

/** 免费领取基础包 ×5 */
export function claimFreePacks(): { ok: boolean; msg: string } {
  if (!canClaimFreePack()) return { ok: false, msg: '免费补给还未刷新' };
  patchSave((s) => {
    s.freePackAt = Date.now();
    s.inventory.basic = (s.inventory.basic ?? 0) + 5;
    grantAchievements(s);
  });
  return { ok: true, msg: '基础包 ×5 已放入库存' };
}

export function shelfRemaining(): number {
  const save = getSave();
  return Math.max(0, save.shelfAt + FREE_INTERVAL - Date.now());
}

/** 货架到期后重置周期 */
export function refreshShelf(): void {
  const save = getSave();
  if (Date.now() < save.shelfAt + FREE_INTERVAL) return;
  patchSave((s) => {
    s.shelfAt = Date.now();
  });
}

export function canClaimDaily(): boolean {
  return getSave().lastDaily !== todayKey();
}

/** 每日免费补给：300 金币 */
export function claimDaily(): DailyResult {
  const key = todayKey();
  const save = getSave();
  if (save.lastDaily === key) return { ok: false, gold: 0, essence: 0, msg: '今天已经领过啦，明天再来' };
  patchSave((s) => {
    s.lastDaily = key;
    s.gold += 300;
    s.stats.goldEarned += 300;
    grantAchievements(s);
  });
  return { ok: true, gold: 300, essence: 0, msg: '补给已到账' };
}

/** 领取升级宝箱：基础包 ×2 + 400 金币 */
export function claimLevelChest(): { ok: boolean; msg: string } {
  const save = getSave();
  if (save.chests < 1) return { ok: false, msg: '还没有可领取的升级宝箱' };
  patchSave((s) => {
    s.chests -= 1;
    s.gold += 400;
    s.stats.goldEarned += 400;
    s.inventory.basic = (s.inventory.basic ?? 0) + 2;
    grantAchievements(s);
  });
  return { ok: true, msg: '升级宝箱：基础包 ×2 + 400 金币' };
}

/** 各稀有度多余重复卡数量 */
export function duplicateCounts(): Record<Rarity, number> {
  const save = getSave();
  const out: Record<Rarity, number> = { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 };
  for (const entry of Object.values(save.dex)) {
    if (entry.count > 1) out[entry.rarity] += entry.count - 1;
  }
  return out;
}

/** 消耗重复卡合成卡包 */
export function craftPack(recipeId: string): { ok: boolean; msg: string } {
  const recipe: CraftRecipe | undefined = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, msg: '配方不存在' };
  const dup = duplicateCounts();
  if (dup[recipe.rarity] < recipe.cost) {
    return { ok: false, msg: `${recipe.rarity} 重复卡不足（${dup[recipe.rarity]}/${recipe.cost}）` };
  }
  patchSave((s) => {
    let need = recipe.cost;
    for (const entry of Object.values(s.dex)) {
      if (need <= 0) break;
      if (entry.rarity !== recipe.rarity || entry.count <= 1) continue;
      const take = Math.min(entry.count - 1, need);
      entry.count -= take;
      need -= take;
    }
    s.inventory[recipe.pack] = (s.inventory[recipe.pack] ?? 0) + 1;
    grantAchievements(s);
  });
  return { ok: true, msg: `${recipe.name} 已放入库存` };
}

export function toggleFavorite(versionId: string): boolean {
  let active = false;
  patchSave((s) => {
    const idx = s.favorites.indexOf(versionId);
    if (idx >= 0) s.favorites.splice(idx, 1);
    else {
      s.favorites.push(versionId);
      active = true;
    }
  });
  return active;
}

export function isFavorite(versionId: string): boolean {
  return getSave().favorites.includes(versionId);
}

/** 图鉴概览 */
export function collectionSummary(): {
  owned: number;
  total: number;
  pct: number;
  byRarity: Record<Rarity, { owned: number; total: number }>;
  duplicates: number;
  favorites: number;
  best: Rarity;
} {
  const save = getSave();
  const byRarity = {} as Record<Rarity, { owned: number; total: number }>;
  RARITY_ORDER.forEach((r) => { byRarity[r] = { owned: 0, total: 0 }; });
  for (const v of PLAYER_VERSIONS) byRarity[v.rarity].total += 1;
  let duplicates = 0;
  for (const [id, entry] of Object.entries(save.dex)) {
    const version = VERSION_BY_ID.get(id);
    const rarity = entry.rarity ?? version?.rarity;
    if (!rarity) continue;
    byRarity[rarity].owned += 1;
    if (entry.count > 1) duplicates += entry.count - 1;
  }
  const owned = Object.keys(save.dex).length;
  const total = PLAYER_VERSIONS.length;
  const best = RARITY_ORDER.filter((r) => byRarity[r].owned > 0).pop() ?? 'N';
  return {
    owned,
    total,
    pct: total ? Math.round((owned / total) * 100) : 0,
    byRarity,
    duplicates,
    favorites: save.favorites.length,
    best,
  };
}

/** 距离下一个保底还有多少抽 */
export function pityStatus(): { rarity: Rarity; left: number }[] {
  const pity = getSave().pity;
  const keys = [
    { rarity: 'R' as Rarity, key: 'r' as const },
    { rarity: 'SR' as Rarity, key: 'sr' as const },
    { rarity: 'SSR' as Rarity, key: 'ssr' as const },
    { rarity: 'UR' as Rarity, key: 'ur' as const },
  ];
  return keys.map(({ rarity, key }) => ({
    rarity,
    left: Math.max(0, PITY_THRESHOLDS[rarity] - pity[key]),
  }));
}

/** 手动再检查一次羁绊与成就 */
export function settle(): { achievements: AchievementDef[]; lineups: LineupDef[] } {
  let achievements: AchievementDef[] = [];
  let lineups: LineupDef[] = [];
  patchSave((s) => {
    lineups = grantLineups(s);
    achievements = grantAchievements(s);
  });
  return { achievements, lineups };
}

/** 稀有度名称，供 UI 快速展示 */
export function rarityName(rarity: Rarity): string {
  return RARITY_META[rarity].name;
}
