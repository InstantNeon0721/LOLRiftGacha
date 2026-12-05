import type { PackId, PlayerVersion, Rarity } from './types';
import { PLAYER_VERSIONS } from './versions';

/** 参考站基础掉率（Lv.1，基础包） */
export const BASE_ODDS: Record<Rarity, number> = {
  N: 0.78,
  R: 0.19,
  SR: 0.026,
  SSR: 0.00375,
  UR: 0.00025,
};

export interface PackDef {
  id: PackId;
  name: string;
  subtitle: string;
  desc: string;
  /** 主题色（卡包主色） */
  color: string;
  /** 卡包封面图标名 */
  cover: string;
  /** 市场售价（金币），0 表示不直接出售 */
  price: number;
  /** 一包几张 */
  cards: number;
  /** 基础概率（引擎会随等级做微调） */
  odds: Record<Rarity, number>;
  /** 卡池筛选（按赛季版本） */
  filter?: (v: PlayerVersion) => boolean;
  /** 角标文案 */
  tag?: string;
  /** 保底稀有度（这一包内至少一张） */
  guarantee?: Rarity;
  /** 解锁等级 */
  level?: number;
  /** 获取方式展示 */
  source: 'market' | 'workshop' | 'level' | 'reward';
}

const regionOdds: Record<Rarity, number> = { N: 0.7, R: 0.24, SR: 0.05, SSR: 0.009, UR: 0.001 };
const roleOdds: Record<Rarity, number> = { N: 0.7, R: 0.24, SR: 0.05, SSR: 0.009, UR: 0.001 };
const rareOdds: Record<Rarity, number> = { N: 0.6, R: 0.3, SR: 0.08, SSR: 0.018, UR: 0.002 };
const allstarOdds: Record<Rarity, number> = { N: 0.4, R: 0.35, SR: 0.18, SSR: 0.06, UR: 0.01 };

const byRole = (role: string) => (v: PlayerVersion) => v.role === role;
const byEra = (era: string) => (v: PlayerVersion) => v.era === era;

export const PACKS: PackDef[] = [
  {
    id: 'basic',
    name: '基础包',
    subtitle: 'RIFT SUPPLY',
    desc: '峡谷补给站的基础卡包，三张卡，轻轻一撕。',
    color: '#8b6f47',
    cover: 'box',
    price: 200,
    cards: 3,
    odds: BASE_ODDS,
    tag: '入门',
    source: 'market',
  },
  {
    id: 'rare',
    name: '稀有全明星包',
    subtitle: 'RARE ALL-STAR',
    desc: '保底 R 卡，更高概率遇见主力选手。',
    color: '#2471a3',
    cover: 'gem',
    price: 900,
    cards: 3,
    odds: rareOdds,
    guarantee: 'R',
    tag: '保底 R',
    source: 'market',
  },
  {
    id: 'level',
    name: '黄金等级包',
    subtitle: 'LEVEL VAULT',
    desc: '10 级解锁，保底 SSR，五张卡一次开个够。',
    color: '#c8a24a',
    cover: 'crown',
    price: 3000,
    cards: 5,
    odds: { N: 0.35, R: 0.4, SR: 0.2, SSR: 0.045, UR: 0.005 },
    guarantee: 'SSR',
    level: 10,
    tag: 'Lv.10',
    source: 'level',
  },
  {
    id: 'refined',
    name: '精炼补给包',
    subtitle: 'REFINED SUPPLY',
    desc: '用 10 张 N 重复卡换来的五连补给，更容易出 SR。',
    color: '#6b7280',
    cover: 'layers',
    price: 0,
    cards: 5,
    odds: { N: 0.55, R: 0.32, SR: 0.1, SSR: 0.027, UR: 0.003 },
    tag: '工坊',
    source: 'workshop',
  },
  {
    id: 'violet',
    name: '紫晶明星包',
    subtitle: 'VIOLET ALL-STAR',
    desc: '10 张 SR 重复卡打造，保底 SR，三张明星卡。',
    color: '#7d3c98',
    cover: 'sparkles',
    price: 0,
    cards: 3,
    odds: { N: 0.45, R: 0.35, SR: 0.15, SSR: 0.045, UR: 0.005 },
    guarantee: 'SR',
    tag: '工坊 · 保底 SR',
    source: 'workshop',
  },
  {
    id: 'golden',
    name: '黄金传奇包',
    subtitle: 'GOLDEN LEGEND',
    desc: '5 张 SSR 重复卡铸造，保底 SSR 的传奇三连。',
    color: '#b9770e',
    cover: 'medal',
    price: 0,
    cards: 3,
    odds: { N: 0.3, R: 0.38, SR: 0.24, SSR: 0.075, UR: 0.005 },
    guarantee: 'SSR',
    tag: '工坊 · 保底 SSR',
    source: 'workshop',
  },
  {
    id: 'worlds',
    name: '全球总决赛',
    subtitle: 'WORLDS VAULT',
    desc: '历届世界冠军与传奇名宿同池，五张卡，保底 SR。',
    color: '#c8a24a',
    cover: 'trophy',
    price: 1800,
    cards: 5,
    odds: { N: 0.5, R: 0.32, SR: 0.13, SSR: 0.045, UR: 0.005 },
    guarantee: 'SR',
    tag: '五连 · 保底 SR',
    source: 'market',
  },
  {
    id: 'lpl',
    name: 'LPL 赛区包',
    subtitle: 'LPL SUPPLY',
    desc: 'LPL 全明星阵容，仁川、巴黎、雷克雅未克、旧金山记忆齐聚。',
    color: '#c0392b',
    cover: 'flag',
    price: 500,
    cards: 3,
    odds: regionOdds,
    filter: (p) => p.region === 'LPL',
    tag: '赛区',
    source: 'market',
  },
  {
    id: 'lck',
    name: 'LCK 赛区包',
    subtitle: 'LCK SUPPLY',
    desc: '从首尔到洛杉矶，LCK 的王朝选手与新一代天才。',
    color: '#2c5f8d',
    cover: 'flag',
    price: 500,
    cards: 3,
    odds: regionOdds,
    filter: (p) => p.region === 'LCK',
    tag: '赛区',
    source: 'market',
  },
  {
    id: 'lec',
    name: 'LEC 赛区包',
    subtitle: 'LEC SUPPLY',
    desc: '欧洲法王与快乐军团，法核、四一分推与黑科技。',
    color: '#8e44ad',
    cover: 'flag',
    price: 400,
    cards: 3,
    odds: regionOdds,
    filter: (p) => p.region === 'LEC',
    tag: '赛区',
    source: 'market',
  },
  {
    id: 'lcs',
    name: 'LCS 赛区包',
    subtitle: 'LCS SUPPLY',
    desc: '北美之光、“大师兄”、TSM 与 C9 的旧日荣光。',
    color: '#2471a3',
    cover: 'flag',
    price: 400,
    cards: 3,
    odds: regionOdds,
    filter: (p) => p.region === 'LCS',
    tag: '赛区',
    source: 'market',
  },
  {
    id: 'top',
    name: '上单之神',
    subtitle: 'TOP LANE',
    desc: 'TheShy、Marin、Bin、Zeus——单带与剑姬的浪漫。',
    color: '#b9770e',
    cover: 'swords',
    price: 700,
    cards: 3,
    odds: roleOdds,
    filter: byRole('TOP'),
    tag: '位置',
    source: 'market',
  },
  {
    id: 'jug',
    name: '野区王者',
    subtitle: 'JUNGLE',
    desc: 'Bengi、Canyon、Tian、Karsa——控图、入侵与节奏。',
    color: '#1e8449',
    cover: 'target',
    price: 700,
    cards: 3,
    odds: roleOdds,
    filter: byRole('JUG'),
    tag: '位置',
    source: 'market',
  },
  {
    id: 'mid',
    name: '中路法王',
    subtitle: 'MID LANE',
    desc: 'Faker、Rookie、Caps、Chovy——中路即战场。',
    color: '#7d3c98',
    cover: 'sparkles',
    price: 700,
    cards: 3,
    odds: roleOdds,
    filter: byRole('MID'),
    tag: '位置',
    source: 'market',
  },
  {
    id: 'adc',
    name: '下路大核',
    subtitle: 'BOT LANE',
    desc: 'Uzi、Deft、Ruler、Viper——团战最后的底牌。',
    color: '#a93226',
    cover: 'target',
    price: 700,
    cards: 3,
    odds: roleOdds,
    filter: byRole('ADC'),
    tag: '位置',
    source: 'market',
  },
  {
    id: 'sup',
    name: '辅助之魂',
    subtitle: 'SUPPORT',
    desc: 'Mata、Keria、Meiko、MadLife——视野与开团的艺术家。',
    color: '#117a65',
    cover: 'shield',
    price: 700,
    cards: 3,
    odds: roleOdds,
    filter: byRole('SUP'),
    tag: '位置',
    source: 'market',
  },
  {
    id: 'legends',
    name: '上古卷轴',
    subtitle: 'LEGENDS VAULT',
    desc: 'S1–S7 的洪荒纪元：Faker 的初冠、SSW 的完美、ROX 的悲歌。',
    color: '#6e2c00',
    cover: 'book',
    price: 1000,
    cards: 3,
    odds: { N: 0.58, R: 0.3, SR: 0.09, SSR: 0.027, UR: 0.003 },
    filter: byEra('LEGEND'),
    tag: '限定池',
    source: 'market',
  },
  {
    id: 'allstar',
    name: '全明星精选',
    subtitle: 'ALL-STAR',
    desc: '只出综合评分 90+ 的顶级选手，保底 SR，闭眼抽也血赚。',
    color: '#9d2235',
    cover: 'star',
    price: 1500,
    cards: 3,
    odds: allstarOdds,
    filter: (p) => p.ovr >= 90,
    guarantee: 'SR',
    tag: '精选 · 保底 SR',
    source: 'market',
  },
  {
    id: 'mythic',
    name: '神话召唤',
    subtitle: 'MYTHIC',
    desc: '必出 UR！十位峡谷神话随机降临，单张成神。',
    color: '#b03a2e',
    cover: 'crown',
    price: 5000,
    cards: 1,
    odds: { N: 0, R: 0, SR: 0, SSR: 0, UR: 1 },
    filter: (p) => p.rarity === 'UR',
    guarantee: 'UR',
    tag: '必出 UR',
    source: 'market',
  },
];

export const PACK_BY_ID: ReadonlyMap<string, PackDef> = new Map(PACKS.map((p) => [p.id, p]));

export function poolOf(pack: PackDef): PlayerVersion[] {
  return pack.filter ? PLAYER_VERSIONS.filter(pack.filter) : PLAYER_VERSIONS.slice();
}

export const PACK_POOL_SIZE: ReadonlyMap<string, number> = new Map(PACKS.map((p) => [p.id, poolOf(p).length]));

/** 市场货架顺序 */
export const MARKET_PACKS: PackId[] = [
  'basic',
  'lpl',
  'lck',
  'lec',
  'lcs',
  'top',
  'jug',
  'mid',
  'adc',
  'sup',
  'rare',
  'worlds',
  'legends',
  'allstar',
  'mythic',
];

/** 图鉴工坊配方 */
export interface CraftRecipe {
  id: string;
  name: string;
  desc: string;
  rarity: Rarity;
  cost: number;
  pack: PackId;
  color: string;
}

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'refined',
    name: '精炼补给包',
    desc: 'N ×10 → 5 张卡',
    rarity: 'N',
    cost: 10,
    pack: 'refined',
    color: '#6b7280',
  },
  {
    id: 'rare-allstar',
    name: '稀有全明星包',
    desc: 'R ×10 → 保底 R',
    rarity: 'R',
    cost: 10,
    pack: 'rare',
    color: '#2471a3',
  },
  {
    id: 'violet',
    name: '紫晶明星包',
    desc: 'SR ×10 → 保底 SR',
    rarity: 'SR',
    cost: 10,
    pack: 'violet',
    color: '#7d3c98',
  },
  {
    id: 'golden',
    name: '黄金传奇包',
    desc: 'SSR ×5 → 保底 SSR',
    rarity: 'SSR',
    cost: 5,
    pack: 'golden',
    color: '#b9770e',
  },
];
