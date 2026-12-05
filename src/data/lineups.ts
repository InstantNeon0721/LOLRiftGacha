import type { Role } from './types';
import { PLAYERS } from './players';

/** 羁绊阵容定义 */
export interface LineupDef {
  id: string;
  name: string;
  subtitle: string;
  desc: string;
  /** 需要的选手 id（按上单/打野/中单/ADC/辅助顺序） */
  requires: string[];
  /** 奖励金币 */
  gold: number;
  /** 奖励精粹 */
  essence: number;
  /** 阵容主题色 */
  color: string;
  tag: string;
}

export const LINEUPS: LineupDef[] = [
  {
    id: 'zofgk',
    name: 'ZOFGK',
    subtitle: 'T1 · 2023–2024',
    desc: 'Zeus / Oner / Faker / Gumayusi / Keria，SKT 之后 T1 的第二座王朝。',
    requires: ['zeus', 'oner', 'faker', 'gumayusi', 'keria'],
    gold: 3000, essence: 600, color: '#c8a24a', tag: '王朝',
  },
  {
    id: 'skt-brothers',
    name: 'SKT 兄弟',
    subtitle: 'SKT T1 · 2015–2016',
    desc: 'Marin / Bengi / Faker / Bang / Wolf，世界赛 15 胜 1 负的统治级阵容。',
    requires: ['marin', 'bengi', 'faker', 'bang', 'wolf'],
    gold: 3000, essence: 600, color: '#b03a2e', tag: '王朝',
  },
  {
    id: 'ig-2018',
    name: '仁川登峰',
    subtitle: 'Invictus Gaming · 2018',
    desc: 'TheShy / Ning / Rookie / JackeyLove / Baolan，LPL 的第一座召唤师杯。',
    requires: ['theshy', 'ning', 'rookie', 'jackeylove', 'baolan'],
    gold: 3000, essence: 600, color: '#2471a3', tag: '冠军',
  },
  {
    id: 'fpx-2019',
    name: '巴黎奇迹',
    subtitle: 'FunPlus Phoenix · 2019',
    desc: 'GimGoon / Tian / Doinb / Lwx / Crisp，四包二与中野联动的极致。',
    requires: ['gimgoon', 'tian', 'doinb', 'lwx', 'crisp'],
    gold: 3000, essence: 600, color: '#b03a2e', tag: '冠军',
  },
  {
    id: 'edg-2021',
    name: '雷克雅未克之夜',
    subtitle: 'EDG · 2021',
    desc: 'Flandre / Jiejie / Scout / Viper / Meiko，决赛让二追三的奇迹。',
    requires: ['flandre', 'jiejie', 'scout', 'viper', 'meiko'],
    gold: 3000, essence: 600, color: '#1e8449', tag: '冠军',
  },
  {
    id: 'drx-2022',
    name: '最后一舞',
    subtitle: 'DRX · 2022',
    desc: 'Kingen / Pyosik / Zeka / Deft / BeryL，从入围赛一路杀到冠军。',
    requires: ['kingen', 'pyosik', 'zeka', 'deft', 'beryl'],
    gold: 3000, essence: 600, color: '#117a65', tag: '冠军',
  },
  {
    id: 'g2-2019',
    name: '快乐军团',
    subtitle: 'G2 Esports · 2019',
    desc: 'Wunder / Jankos / Caps / Perkz / Mikyx，MSI 冠军与派克摇摆。',
    requires: ['wunder', 'jankos', 'caps', 'perkz', 'mikyx'],
    gold: 2500, essence: 500, color: '#7d3c98', tag: 'MSI',
  },
  {
    id: 'geng-2024',
    name: 'GEN 黄金一代',
    subtitle: 'Gen.G · 2024',
    desc: 'Kiin / Canyon / Chovy / Peyz / Lehends，LCK 的常规赛怪物。',
    requires: ['kiin', 'canyon', 'chovy', 'peyz', 'lehends'],
    gold: 2500, essence: 500, color: '#b9770e', tag: 'MSI',
  },
  {
    id: 'rng-2018',
    name: '全华班之巅',
    subtitle: 'Royal Never Give Up · 2018',
    desc: 'Letme / MLXG / Xiaohu / Uzi / Ming，MSI 与亚运会的双冠之年。',
    requires: ['letme', 'mlxg', 'xiaohu', 'uzi', 'ming'],
    gold: 2500, essence: 500, color: '#a93226', tag: '全华班',
  },
  {
    id: 't1-blood',
    name: 'T1 血脉',
    subtitle: 'T1 三代同堂',
    desc: 'Marin / Bang / Faker / Zeus / Keria，跨越十年的同一面队旗。',
    requires: ['marin', 'bang', 'faker', 'zeus', 'keria'],
    gold: 2000, essence: 400, color: '#c8a24a', tag: '情怀',
  },
  {
    id: 'we-legacy',
    name: '初代 WE',
    subtitle: 'Team WE · 2012',
    desc: 'Misaya / WeiXiao / Clearlove，IPL5 冠军与“世界第一 ADC”的年代。',
    requires: ['misaya', 'weixiao', 'clearlove'],
    gold: 2000, essence: 400, color: '#a93226', tag: '上古',
  },
  {
    id: 'hall-of-fame',
    name: '名人堂',
    subtitle: 'Hall of Fame',
    desc: 'Faker / Uzi / Deft / Mata / Rookie，峡谷名人堂的五块基石。',
    requires: ['faker', 'uzi', 'deft', 'mata', 'rookie'],
    gold: 5000, essence: 1000, color: '#9d2235', tag: '传奇',
  },
];

export const LINEUP_BY_ID: ReadonlyMap<string, LineupDef> = new Map(LINEUPS.map((l) => [l.id, l]));

/** 阵容成员按位置排序展示 */
export const ROLE_ORDER: Record<Role, number> = { TOP: 0, JUG: 1, MID: 2, ADC: 3, SUP: 4 };

export function lineupPlayerNames(ids: string[]): string[] {
  const map = new Map(PLAYERS.map((p) => [p.id, p.name]));
  return ids.map((id) => map.get(id) ?? id);
}

/** 激活一套阵容羁绊获得的经验值 */
export const LINEUP_XP = 200;
