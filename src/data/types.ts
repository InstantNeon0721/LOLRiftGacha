/** 稀有度，从低到高 */
export type Rarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR';

/** 位置 */
export type Role = 'TOP' | 'JUG' | 'MID' | 'ADC' | 'SUP';

/** 赛区 */
export type Region = 'LCK' | 'LPL' | 'LEC' | 'LCS' | 'PCS' | 'VCS' | 'CBLOL' | 'LJL' | 'OTHER';

/** 选手巅峰年代分组 */
export type Era = 'LEGEND' | 'GOLDEN' | 'MODERN';

export type PlayerStatus = 'active' | 'retired';

/** 卡片六维：荣誉 / 大赛 / 对线 / 团战 / 国际 / 资历 */
export interface PlayerStats {
  honor: number;
  major: number;
  lane: number;
  team: number;
  intl: number;
  exp: number;
}

export interface Player {
  /** 稳定的英文 id，用于存档，不要随意改动 */
  id: string;
  name: string;
  realName: string;
  /** ISO 3166-1 alpha-2，用于生成国旗 */
  country: string;
  region: Region;
  role: Role;
  /** 巅峰期效力战队（TEAMS 的 key） */
  team: string;
  era: Era;
  rarity: Rarity;
  /** 综合评分 1-99 */
  ovr: number;
  status: PlayerStatus;
  /** 招牌英雄 */
  champs: string[];
  /** 主要荣誉 */
  titles: string[];
  /** 人物标签 */
  tags: string[];
  /** 一句话介绍，可选 */
  bio?: string;
  /** 传奇评语 / 球探点评，仅重点选手维护 */
  comment?: string;
  /** 对六维评分的定点微调（覆盖模型计算值） */
  mods?: Partial<PlayerStats>;
  /** 外部数据直接给出的六维（优先于模型计算） */
  stats?: PlayerStats;
  /** 外部资料页 */
  wikiUrl?: string;
}

/** 选手卡的版本适配层；当前一人一卡，id 与 playerId 相同 */
export interface PlayerVersion {
  /** 稳定 id：当前等于 playerId */
  id: string;
  playerId: string;
  /** 展示年份（最近荣誉年/现役 2026/退役 2024），不代表逐年版本 */
  year: number;
  /** 展示战队，可为全名或 TEAMS 的 key */
  team: string;
  region: Region;
  role: Role;
  rarity: Rarity;
  ovr: number;
  status: PlayerStatus;
  era: Era;
  /** 该赛季取得的荣誉 */
  titles: string[];
  champs: string[];
  /** 传奇评语 / 球探点评，可选 */
  comment?: string;
  /** 该赛季六维 */
  stats: PlayerStats;
  /** 是否生涯巅峰赛季 */
  isPeak: boolean;
}

export type PackId =
  | 'basic'
  | 'rare'
  | 'level'
  | 'refined'
  | 'violet'
  | 'golden'
  | 'worlds'
  | 'lpl'
  | 'lck'
  | 'lec'
  | 'lcs'
  | 'top'
  | 'jug'
  | 'mid'
  | 'adc'
  | 'sup'
  | 'legends'
  | 'allstar'
  | 'mythic';

/** 卡包内一张卡的产出 */
export interface PullResult {
  player: Player;
  version: PlayerVersion;
  rarity: Rarity;
  isNew: boolean;
  /** 重复卡转化成的精粹 */
  essence: number;
  packId: PackId;
  /** 该包内第几张（0-based） */
  index: number;
}

export interface PackOpening {
  packId: PackId;
  cards: PullResult[];
  at: number;
}

export interface Lineup {
  id: string;
  name: string;
  subtitle: string;
  memberIds: string[];
  reward: { essence: number; pack?: PackId; packCount?: number };
  /** 徽章图标名 */
  icon: string;
}

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  icon: string;
  reward: { xp: number; essence: number };
}

export interface PullRecord {
  playerId: string;
  versionId: string;
  rarity: Rarity;
  isNew: boolean;
  at: number;
  packId: PackId;
}
