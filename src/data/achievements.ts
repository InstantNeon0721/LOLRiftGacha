import type { Rarity } from './types';
import type { SaveData } from '../core/persistence';
import { ownsPlayer } from './versions';

export interface AchievementCtx {
  save: SaveData;
  dexCount: number;
  activeLineups: number;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  tier: 'bronze' | 'silver' | 'gold';
  gold: number;
  essence: number;
  check: (ctx: AchievementCtx) => boolean;
  progress?: (ctx: AchievementCtx) => { cur: number; total: number };
}

const rarityCount = (save: SaveData, r: Rarity): number =>
  Object.entries(save.dex).filter(([id]) => {
    const e = save.dex[id];
    return e && e.rarity === r;
  }).length;

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-pack', name: '初次撕包', desc: '开启你的第一个卡包。', icon: 'gift', tier: 'bronze',
    gold: 200, essence: 20,
    check: (c) => c.save.stats.packsOpened >= 1,
    progress: (c) => ({ cur: Math.min(c.save.stats.packsOpened, 1), total: 1 }),
  },
  {
    id: 'ten-packs', name: '手气不错', desc: '累计开启 10 个卡包。', icon: 'box', tier: 'bronze',
    gold: 300, essence: 40,
    check: (c) => c.save.stats.packsOpened >= 10,
    progress: (c) => ({ cur: Math.min(c.save.stats.packsOpened, 10), total: 10 }),
  },
  {
    id: 'fifty-packs', name: '开包成瘾', desc: '累计开启 50 个卡包。', icon: 'box', tier: 'silver',
    gold: 800, essence: 120,
    check: (c) => c.save.stats.packsOpened >= 50,
    progress: (c) => ({ cur: Math.min(c.save.stats.packsOpened, 50), total: 50 }),
  },
  {
    id: 'hundred-packs', name: '峡谷钞能力', desc: '累计开启 100 个卡包。', icon: 'coins', tier: 'gold',
    gold: 2000, essence: 300,
    check: (c) => c.save.stats.packsOpened >= 100,
    progress: (c) => ({ cur: Math.min(c.save.stats.packsOpened, 100), total: 100 }),
  },
  {
    id: 'first-sr', name: '紫色信号', desc: '获得第一位 SR 选手。', icon: 'star', tier: 'bronze',
    gold: 150, essence: 20,
    check: (c) => Object.values(c.save.dex).some((e) => e.rarity === 'SR'),
  },
  {
    id: 'first-ssr', name: '世界冠军', desc: '获得第一位 SSR 选手。', icon: 'medal', tier: 'silver',
    gold: 400, essence: 60,
    check: (c) => Object.values(c.save.dex).some((e) => e.rarity === 'SSR'),
  },
  {
    id: 'first-ur', name: '神话降临', desc: '获得第一位 UR 选手。', icon: 'crown', tier: 'gold',
    gold: 1200, essence: 200,
    check: (c) => Object.values(c.save.dex).some((e) => e.rarity === 'UR'),
  },
  {
    id: 'ur-two', name: '双神在手', desc: '收藏 2 位 UR 选手。', icon: 'crown', tier: 'gold',
    gold: 1500, essence: 250,
    check: (c) => rarityCount(c.save, 'UR') >= 2,
    progress: (c) => ({ cur: Math.min(rarityCount(c.save, 'UR'), 2), total: 2 }),
  },
  {
    id: 'collect-25', name: '图鉴入门', desc: '图鉴收集 25 张赛季卡。', icon: 'album', tier: 'bronze',
    gold: 300, essence: 40,
    check: (c) => c.dexCount >= 25,
    progress: (c) => ({ cur: Math.min(c.dexCount, 25), total: 25 }),
  },
  {
    id: 'collect-50', name: '收藏家', desc: '图鉴收集 50 张赛季卡。', icon: 'book', tier: 'silver',
    gold: 800, essence: 120,
    check: (c) => c.dexCount >= 50,
    progress: (c) => ({ cur: Math.min(c.dexCount, 50), total: 50 }),
  },
  {
    id: 'collect-100', name: '图鉴大师', desc: '图鉴收集 100 张赛季卡。', icon: 'layers', tier: 'gold',
    gold: 2500, essence: 400,
    check: (c) => c.dexCount >= 100,
    progress: (c) => ({ cur: Math.min(c.dexCount, 100), total: 100 }),
  },
  {
    id: 'faker', name: '大魔王认证', desc: '获得 Faker。', icon: 'spark', tier: 'gold',
    gold: 1000, essence: 150,
    check: (c) => ownsPlayer(c.save.dex, 'faker'),
  },
  {
    id: 'zofgk', name: 'ZOFGK 合体', desc: '集齐 Zeus / Oner / Faker / Gumayusi / Keria。', icon: 'trophy', tier: 'gold',
    gold: 3000, essence: 500,
    check: (c) => ['zeus', 'oner', 'faker', 'gumayusi', 'keria'].every((id) => ownsPlayer(c.save.dex, id)),
    progress: (c) => ({
      cur: ['zeus', 'oner', 'faker', 'gumayusi', 'keria'].filter((id) => ownsPlayer(c.save.dex, id)).length,
      total: 5,
    }),
  },
  {
    id: 'first-lineup', name: '羁绊初现', desc: '首次激活一套阵容羁绊。', icon: 'users', tier: 'silver',
    gold: 600, essence: 80,
    check: (c) => c.activeLineups >= 1,
    progress: (c) => ({ cur: Math.min(c.activeLineups, 1), total: 1 }),
  },
  {
    id: 'three-lineups', name: '阵容大师', desc: '激活 3 套阵容羁绊。', icon: 'layers', tier: 'gold',
    gold: 1500, essence: 250,
    check: (c) => c.activeLineups >= 3,
    progress: (c) => ({ cur: Math.min(c.activeLineups, 3), total: 3 }),
  },
  {
    id: 'level-10', name: '召唤师 Lv.10', desc: '账号等级达到 10 级。', icon: 'bolt', tier: 'bronze',
    gold: 500, essence: 60,
    check: (c) => c.save.level >= 10,
    progress: (c) => ({ cur: Math.min(c.save.level, 10), total: 10 }),
  },
  {
    id: 'level-25', name: '峡谷老兵', desc: '账号等级达到 25 级。', icon: 'shield', tier: 'gold',
    gold: 2000, essence: 300,
    check: (c) => c.save.level >= 25,
    progress: (c) => ({ cur: Math.min(c.save.level, 25), total: 25 }),
  },
  {
    id: 'gold-10000', name: '财富自由', desc: '累计赚取 10,000 金币。', icon: 'coins', tier: 'silver',
    gold: 500, essence: 60,
    check: (c) => c.save.stats.goldEarned >= 10000,
    progress: (c) => ({ cur: Math.min(c.save.stats.goldEarned, 10000), total: 10000 }),
  },
  {
    id: 'essence-500', name: '精粹储备', desc: '累计获得 500 精粹。', icon: 'gem', tier: 'silver',
    gold: 500, essence: 0,
    check: (c) => c.save.stats.essenceEarned >= 500,
    progress: (c) => ({ cur: Math.min(c.save.stats.essenceEarned, 500), total: 500 }),
  },
  {
    id: 'all-packs', name: '全池体验官', desc: '每一种卡包都至少开过一包。', icon: 'grid', tier: 'gold',
    gold: 1200, essence: 200,
    check: (c) => Object.keys(c.save.packs).length >= 19,
    progress: (c) => ({ cur: Math.min(Object.keys(c.save.packs).length, 19), total: 19 }),
  },
  {
    id: 'share', name: '欧皇认证', desc: '复制过一次分享文本。', icon: 'share', tier: 'bronze',
    gold: 200, essence: 20,
    check: (c) => c.save.stats.shares >= 1,
  },
  {
    id: 'sound', name: '听见峡谷', desc: '播放过卡牌音效。', icon: 'volume', tier: 'bronze',
    gold: 100, essence: 10,
    check: (c) => c.save.stats.sounds >= 1,
  },
];

export function achievementProgress(def: AchievementDef, ctx: AchievementCtx): { cur: number; total: number; done: boolean } {
  const done = def.check(ctx);
  if (def.progress) {
    const p = def.progress(ctx);
    return { ...p, done };
  }
  return { cur: done ? 1 : 0, total: 1, done };
}

export type AchievementCategory = 'collection' | 'lineup' | 'player' | 'milestone' | 'luck' | 'egg';

const CATEGORY_MAP: Record<string, AchievementCategory> = {
  'collect-25': 'collection',
  'collect-50': 'collection',
  'collect-100': 'collection',
  'first-lineup': 'lineup',
  'three-lineups': 'lineup',
  zofgk: 'lineup',
  faker: 'player',
  'ur-two': 'player',
  'first-pack': 'milestone',
  'ten-packs': 'milestone',
  'fifty-packs': 'milestone',
  'hundred-packs': 'milestone',
  'level-10': 'milestone',
  'level-25': 'milestone',
  'gold-10000': 'milestone',
  'essence-500': 'milestone',
  'all-packs': 'milestone',
  'first-sr': 'luck',
  'first-ssr': 'luck',
  'first-ur': 'luck',
  share: 'egg',
  sound: 'egg',
};

export function achievementCategory(def: AchievementDef): AchievementCategory {
  return CATEGORY_MAP[def.id] ?? 'milestone';
}

/** 成就奖励的经验值 */
export function achievementXp(def: AchievementDef): number {
  return { bronze: 40, silver: 80, gold: 150 }[def.tier];
}

export const ACHIEVEMENT_CATEGORY_LABELS: Record<AchievementCategory, string> = {
  collection: '收藏',
  lineup: '阵容羁绊',
  player: '选手全集',
  milestone: '里程碑',
  luck: '欧非运气',
  egg: '彩蛋',
};
