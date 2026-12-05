import type { Era, PlayerStats, Rarity, Region, Role } from './types';

export const RARITY_ORDER: Rarity[] = ['N', 'R', 'SR', 'SSR', 'UR'];

export const RARITY_META: Record<
  Rarity,
  {
    label: string;
    name: string;
    en: string;
    /** 基础掉率 */
    weight: number;
    color: string;
    soft: string;
    /** 分解/重复卡转化的精粹 */
    essence: number;
    /** 星数 */
    stars: number;
  }
> = {
  N: { label: '普通', name: '初代选手', en: 'NOVICE', weight: 0.35, color: '#5b574c', soft: '#e8e4d6', essence: 2, stars: 1 },
  R: { label: '主力', name: '联赛主力', en: 'REGULAR', weight: 0.33, color: '#0b6bcb', soft: '#dcebff', essence: 5, stars: 2 },
  SR: { label: '明星', name: '明星选手', en: 'STAR', weight: 0.15, color: '#7c3aed', soft: '#e9e0ff', essence: 15, stars: 3 },
  SSR: { label: '传奇', name: '世界冠军', en: 'LEGEND', weight: 0.05, color: '#d97706', soft: '#ffefce', essence: 40, stars: 4 },
  UR: { label: '神话', name: '峡谷神话', en: 'MYTHIC', weight: 0.015, color: '#d92d20', soft: '#ffe3df', essence: 120, stars: 5 },
};

export const ROLE_META: Record<Role, { label: string; en: string; icon: string; desc: string }> = {
  TOP: { label: '上单', en: 'TOP', icon: 'sword', desc: '边线之王' },
  JUG: { label: '打野', en: 'JUG', icon: 'compass', desc: '节奏引擎' },
  MID: { label: '中单', en: 'MID', icon: 'zap', desc: '中路法王' },
  ADC: { label: '下路', en: 'ADC', icon: 'target', desc: '后期大核' },
  SUP: { label: '辅助', en: 'SUP', icon: 'shield', desc: '团队大脑' },
};

export const REGION_META: Record<Region, { label: string; en: string; color: string }> = {
  LCK: { label: '韩国', en: 'LCK', color: '#2b4a8b' },
  LPL: { label: '中国', en: 'LPL', color: '#b81f2a' },
  LEC: { label: '欧洲', en: 'LEC', color: '#1d7a5f' },
  LCS: { label: '北美', en: 'LCS', color: '#1f4f9c' },
  PCS: { label: '太平洋', en: 'PCS', color: '#0f8b8d' },
  VCS: { label: '越南', en: 'VCS', color: '#b8860b' },
  CBLOL: { label: '巴西', en: 'CBLOL', color: '#1f8a4c' },
  LJL: { label: '日本', en: 'LJL', color: '#c0392b' },
  OTHER: { label: '其他赛区', en: 'INTL', color: '#6b7280' },
};

export const ERA_META: Record<Era, { label: string; short: string; range: string; color: string }> = {
  LEGEND: { label: '洪荒纪元', short: 'S1-S7', range: '2011 — 2017', color: '#8a6d3b' },
  GOLDEN: { label: '黄金时代', short: 'S8-S12', range: '2018 — 2022', color: '#b8860b' },
  MODERN: { label: '新纪元', short: 'S13+', range: '2023 — 至今', color: '#1d7a5f' },
};

export interface TeamMeta {
  short: string;
  name: string;
  color: string;
  region: Region;
}

/** 战队主色用于生成程序化队徽，不涉及任何官方素材 */
export const TEAMS: Record<string, TeamMeta> = {
  T1: { short: 'T1', name: 'T1', color: '#e2012d', region: 'LCK' },
  SSW: { short: 'SSW', name: 'Samsung White', color: '#1b4c9c', region: 'LCK' },
  SSG: { short: 'SSG', name: 'Samsung Galaxy', color: '#0b3d91', region: 'LCK' },
  GEN: { short: 'GEN', name: 'Gen.G', color: '#b99a4a', region: 'LCK' },
  DK: { short: 'DK', name: 'Dplus KIA', color: '#00a9a5', region: 'LCK' },
  DRX: { short: 'DRX', name: 'DRX', color: '#1c2c5b', region: 'LCK' },
  HLE: { short: 'HLE', name: 'Hanwha Life', color: '#ff6b00', region: 'LCK' },
  KT: { short: 'KT', name: 'KT Rolster', color: '#ff1e1e', region: 'LCK' },
  ROX: { short: 'ROX', name: 'ROX Tigers', color: '#ff6a00', region: 'LCK' },
  CJ: { short: 'CJ', name: 'CJ Entus', color: '#1f4e9c', region: 'LCK' },
  AZF: { short: 'AZF', name: 'Azubu Frost', color: '#2f6db3', region: 'LCK' },
  iG: { short: 'iG', name: 'Invictus Gaming', color: '#0b1f3a', region: 'LPL' },
  FPX: { short: 'FPX', name: 'FunPlus Phoenix', color: '#d7263d', region: 'LPL' },
  EDG: { short: 'EDG', name: 'Edward Gaming', color: '#111827', region: 'LPL' },
  RNG: { short: 'RNG', name: 'Royal Never Give Up', color: '#c8102e', region: 'LPL' },
  TES: { short: 'TES', name: 'Top Esports', color: '#1e90ff', region: 'LPL' },
  JDG: { short: 'JDG', name: 'JD Gaming', color: '#e63946', region: 'LPL' },
  BLG: { short: 'BLG', name: 'Bilibili Gaming', color: '#1f4fd8', region: 'LPL' },
  LNG: { short: 'LNG', name: 'LNG Esports', color: '#00b2a9', region: 'LPL' },
  WE: { short: 'WE', name: 'Team WE', color: '#e01f26', region: 'LPL' },
  SN: { short: 'SN', name: 'Suning', color: '#f0a500', region: 'LPL' },
  G2: { short: 'G2', name: 'G2 Esports', color: '#e6002d', region: 'LEC' },
  FNC: { short: 'FNC', name: 'Fnatic', color: '#ff5900', region: 'LEC' },
  MAD: { short: 'MAD', name: 'MAD Lions', color: '#00d0a0', region: 'LEC' },
  RGE: { short: 'RGE', name: 'Rogue', color: '#e8ff00', region: 'LEC' },
  CLG: { short: 'CLG', name: 'Counter Logic Gaming', color: '#0b1560', region: 'LCS' },
  'CLG.EU': { short: 'EU', name: 'CLG Europe', color: '#123a7a', region: 'LEC' },
  TSM: { short: 'TSM', name: 'Team SoloMid', color: '#a6192e', region: 'LCS' },
  TL: { short: 'TL', name: 'Team Liquid', color: '#1f6fd0', region: 'LCS' },
  C9: { short: 'C9', name: 'Cloud9', color: '#00a3e0', region: 'LCS' },
  PSG: { short: 'PSG', name: 'PSG Talon', color: '#e4002b', region: 'PCS' },
  FW: { short: 'FW', name: 'Flash Wolves', color: '#00b2a9', region: 'PCS' },
  GAM: { short: 'GAM', name: 'GAM Esports', color: '#f7d117', region: 'VCS' },
};

const ROLE_MODEL: Record<Role, Partial<PlayerStats>> = {
  TOP: { lane: 5, team: 0, major: 2, honor: 1 },
  JUG: { lane: 1, team: 4, intl: 3, major: 1 },
  MID: { lane: 4, team: 1, major: 3, honor: 2 },
  ADC: { lane: 3, team: 2, major: 3, honor: 2 },
  SUP: { lane: -3, team: 6, exp: 3, intl: 2 },
};

const RARITY_MODEL: Record<Rarity, Partial<PlayerStats>> = {
  N: { honor: -4, exp: -2 },
  R: { honor: 0 },
  SR: { honor: 1, intl: 1 },
  SSR: { honor: 3, major: 2, intl: 2 },
  UR: { honor: 4, major: 3, intl: 3, exp: 2 },
};

/** 稳定的字符串哈希，用于生成确定性的卡面纹理 */
export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * 六维评分模型：
 * 以 ovr 为基线，叠加位置倾向、稀有度倾向，再用 id 做 ±3 的确定性抖动，
 * 最后应用选手的定点微调。这样数据文件只需要写少量 "mods"。
 */
export function computeStats(player: {
  id: string;
  role: Role;
  rarity: Rarity;
  ovr: number;
  mods?: Partial<PlayerStats>;
  stats?: PlayerStats;
}): PlayerStats {
  if (player.stats) return { ...player.stats };
  const seed = hashString(player.id);
  const jitter = (offset: number) => ((seed >> offset) % 7) - 3;
  const keys: (keyof PlayerStats)[] = ['honor', 'major', 'lane', 'team', 'intl', 'exp'];
  const out = {} as PlayerStats;
  keys.forEach((key, i) => {
    const base = player.ovr;
    const role = ROLE_MODEL[player.role][key] ?? 0;
    const rarity = RARITY_MODEL[player.rarity][key] ?? 0;
    const value = base + role + rarity + jitter((i * 5) % 16);
    out[key] = clamp(Math.round(value), 46, 99);
  });
  if (player.mods) {
    for (const key of keys) {
      const mod = player.mods[key];
      if (typeof mod === 'number') out[key] = clamp(Math.round(mod), 46, 99);
    }
  }
  return out;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** ISO 国家码转旗帜 emoji，无需图片资源 */
export function flagEmoji(code: string): string {
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return '🏳️';
  return String.fromCodePoint(...[...upper].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
