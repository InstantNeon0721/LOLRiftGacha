import type { PackId, Player, Rarity } from './types';
import { PLAYERS } from './players';

/** 卡池定义 */
export interface PackDef {
  id: PackId;
  name: string;
  subtitle: string;
  desc: string;
  /** 主题色（卡包主色） */
  color: string;
  /** 卡包封面图标名 */
  cover: string;
  /** 价格（金币） */
  price: number;
  /** 一包几张 */
  cards: number;
  /** 基础概率（引擎会随等级做微调） */
  odds: Record<Rarity, number>;
  /** 卡池筛选 */
  filter?: (p: Player) => boolean;
  /** 角标文案 */
  tag?: string;
}

const byRole = (role: string) => (p: Player) => p.role === role;
const byEra = (era: string) => (p: Player) => p.era === era;

export const PACKS: PackDef[] = [
  {
    id: 'worlds',
    name: '全球总决赛',
    subtitle: 'WORLDS VAULT',
    desc: '历届世界冠军与传奇名宿同池，SSR 以上概率 20%。',
    color: '#c8a24a',
    cover: 'trophy',
    price: 1800,
    cards: 5,
    odds: { N: 0.2, R: 0.32, SR: 0.28, SSR: 0.15, UR: 0.05 },
    tag: '含 5 冠王',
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
    odds: { N: 0.38, R: 0.36, SR: 0.18, SSR: 0.07, UR: 0.01 },
    filter: (p) => p.region === 'LPL',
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
    odds: { N: 0.38, R: 0.36, SR: 0.18, SSR: 0.07, UR: 0.01 },
    filter: (p) => p.region === 'LCK',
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
    odds: { N: 0.42, R: 0.36, SR: 0.16, SSR: 0.055, UR: 0.005 },
    filter: (p) => p.region === 'LEC',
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
    odds: { N: 0.45, R: 0.35, SR: 0.15, SSR: 0.045, UR: 0.005 },
    filter: (p) => p.region === 'LCS',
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
    odds: { N: 0.34, R: 0.34, SR: 0.2, SSR: 0.1, UR: 0.02 },
    filter: byRole('TOP'),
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
    odds: { N: 0.34, R: 0.34, SR: 0.2, SSR: 0.1, UR: 0.02 },
    filter: byRole('JUG'),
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
    odds: { N: 0.34, R: 0.34, SR: 0.2, SSR: 0.1, UR: 0.02 },
    filter: byRole('MID'),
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
    odds: { N: 0.34, R: 0.34, SR: 0.2, SSR: 0.1, UR: 0.02 },
    filter: byRole('ADC'),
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
    odds: { N: 0.34, R: 0.34, SR: 0.2, SSR: 0.1, UR: 0.02 },
    filter: byRole('SUP'),
  },
  {
    id: 'legends',
    name: '上古卷轴',
    subtitle: 'LEGENDS VAULT',
    desc: 'S1–S7 的洪荒纪元：faker 的初冠、SSW 的完美、ROX 的悲歌。',
    color: '#6e2c00',
    cover: 'book',
    price: 1000,
    cards: 3,
    odds: { N: 0.22, R: 0.34, SR: 0.26, SSR: 0.14, UR: 0.04 },
    filter: byEra('LEGEND'),
    tag: '限定池',
  },
  {
    id: 'allstar',
    name: '全明星精选',
    subtitle: 'ALL-STAR',
    desc: '只出综合评分 90+ 的顶级选手，闭眼抽也血赚。',
    color: '#9d2235',
    cover: 'star',
    price: 1500,
    cards: 3,
    odds: { N: 0.1, R: 0.3, SR: 0.34, SSR: 0.2, UR: 0.06 },
    filter: (p) => p.ovr >= 90,
    tag: '精选',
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
    tag: '必出 UR',
  },
];

export const PACK_BY_ID: ReadonlyMap<string, PackDef> = new Map(PACKS.map((p) => [p.id, p]));

export function poolOf(pack: PackDef): Player[] {
  return pack.filter ? PLAYERS.filter(pack.filter) : PLAYERS.slice();
}

export const PACK_POOL_SIZE: ReadonlyMap<string, number> = new Map(PACKS.map((p) => [p.id, poolOf(p).length]));
