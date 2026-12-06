import type { Role } from './types';
import { PLAYERS } from './players';

export type LineupCategory = 'worlds' | 'msi' | 'duo' | 'theme';

export const LINEUP_CATEGORY_META: Record<LineupCategory, { label: string; color: string }> = {
  worlds: { label: 'S赛冠军', color: '#c8a24a' },
  msi: { label: 'MSI 冠军', color: '#2471a3' },
  duo: { label: '经典搭档', color: '#7d3c98' },
  theme: { label: '主题羁绊', color: '#9d2235' },
};

export const LINEUP_CATEGORY_ORDER: LineupCategory[] = ['worlds', 'msi', 'duo', 'theme'];

/** 羁绊阵容定义 */
export interface LineupDef {
  id: string;
  name: string;
  subtitle: string;
  desc: string;
  category: LineupCategory;
  /** 需要的选手 id；核心组合不足五人时只列真实存在者 */
  requiredPlayers: string[];
  /** 奖励金币 */
  gold: number;
  /** 奖励精粹 */
  essence: number;
  /** 奖励经验 */
  xp: number;
  /** 阵容主题色 */
  color: string;
  tag: string;
}

export const LINEUPS: LineupDef[] = [
  // ── S 赛冠军 ──────────────────────────────────────────────
  {
    id: 'zofgk',
    name: 'ZOFGK',
    subtitle: 'T1 · 2023–2024',
    desc: 'Zeus / Oner / Faker / Gumayusi / Keria，SKT 之后 T1 的第二座王朝。',
    category: 'worlds',
    requiredPlayers: ['zeus', 'oner', 'faker', 'gumayusi', 'keria'],
    gold: 3000, essence: 600, xp: 400, color: '#c8a24a', tag: '王朝',
  },
  {
    id: 'skt-brothers',
    name: 'SKT 兄弟',
    subtitle: 'SKT T1 · 2015',
    desc: 'Marin / Bengi / Faker / Bang / Wolf，2015 年世界赛 15 胜 1 负的统治级阵容。',
    category: 'worlds',
    requiredPlayers: ['marin', 'bengi', 'faker', 'bang', 'wolf'],
    gold: 3000, essence: 600, xp: 400, color: '#b03a2e', tag: '王朝',
  },
  {
    id: 'ig-2018',
    name: '仁川登峰',
    subtitle: 'Invictus Gaming · 2018',
    desc: 'TheShy / Ning / Rookie / JackeyLove / Baolan，LPL 的第一座召唤师杯。',
    category: 'worlds',
    requiredPlayers: ['theshy', 'ning', 'rookie', 'jackeylove', 'baolan'],
    gold: 3000, essence: 600, xp: 400, color: '#2471a3', tag: '冠军',
  },
  {
    id: 'fpx-2019',
    name: '巴黎奇迹',
    subtitle: 'FunPlus Phoenix · 2019',
    desc: 'GimGoon / Tian / Doinb / Lwx / Crisp，四包二与中野联动的极致。',
    category: 'worlds',
    requiredPlayers: ['gimgoon', 'tian', 'doinb', 'lwx', 'crisp'],
    gold: 3000, essence: 600, xp: 400, color: '#b03a2e', tag: '冠军',
  },
  {
    id: 'edg-2021',
    name: '雷克雅未克之夜',
    subtitle: 'EDG · 2021',
    desc: 'Flandre / Jiejie / Scout / Viper / Meiko，决赛让二追三的奇迹。',
    category: 'worlds',
    requiredPlayers: ['flandre', 'jiejie', 'scout', 'viper', 'meiko'],
    gold: 3000, essence: 600, xp: 400, color: '#1e8449', tag: '冠军',
  },
  {
    id: 'drx-2022',
    name: '最后一舞',
    subtitle: 'DRX · 2022',
    desc: 'Kingen / Pyosik / Zeka / Deft / BeryL，从入围赛一路杀到冠军。',
    category: 'worlds',
    requiredPlayers: ['kingen', 'pyosik', 'zeka', 'deft', 'beryl'],
    gold: 3000, essence: 600, xp: 400, color: '#117a65', tag: '冠军',
  },
  {
    id: 's3-skt-core',
    name: 'S3 SKT 冠军三核',
    subtitle: 'SKT T1 · 2013',
    desc: 'Impact / Bengi / Faker 的 2013 冠军中上野；Piglet 与 PoohManDu 不在当前卡池，保留可集齐的核心。',
    category: 'worlds',
    requiredPlayers: ['impact', 'bengi', 'faker'],
    gold: 2200, essence: 450, xp: 300, color: '#a93226', tag: '核心',
  },
  {
    id: 'ssw-2014-core',
    name: 'SSW 2014 冠军三核',
    subtitle: 'Samsung White · 2014',
    desc: 'Pawn / Imp / Mata 的 2014 冠军中下辅；Dandy、Looper 不在当前卡池，保留可集齐的核心。',
    category: 'worlds',
    requiredPlayers: ['pawn', 'imp', 'mata'],
    gold: 2200, essence: 450, xp: 300, color: '#5b2c6f', tag: '核心',
  },
  {
    id: 's6-skt',
    name: 'S6 三冠王朝',
    subtitle: 'SKT T1 · 2016',
    desc: 'Duke / Bengi / Faker / Bang / Wolf，SKT 的第三座召唤师杯。',
    category: 'worlds',
    requiredPlayers: ['duke', 'bengi', 'faker', 'bang', 'wolf'],
    gold: 3000, essence: 600, xp: 400, color: '#c8a24a', tag: '王朝',
  },
  {
    id: 's7-ssg',
    name: '三星北京封王',
    subtitle: 'Samsung Galaxy · 2017',
    desc: 'CuVee / Ambition / Crown / Ruler / CoreJJ，3-0 击败 SKT 的三星。',
    category: 'worlds',
    requiredPlayers: ['cuvee', 'ambition', 'crown', 'ruler', 'corejj'],
    gold: 3000, essence: 600, xp: 400, color: '#2471a3', tag: '冠军',
  },
  {
    id: 's10-dwg',
    name: 'DWG 新王登基',
    subtitle: 'DAMWON Gaming · 2020',
    desc: 'Nuguri / Canyon / ShowMaker / Ghost / BeryL，LCK 复兴的起点。',
    category: 'worlds',
    requiredPlayers: ['nuguri', 'canyon', 'showmaker', 'ghost', 'beryl'],
    gold: 3000, essence: 600, xp: 400, color: '#117a65', tag: '王朝',
  },
  {
    id: 's16-blg',
    name: 'BLG 纽约首冠',
    subtitle: 'Bilibili Gaming · 2026',
    desc: 'Bin / Xun / Knight / Elk / ON，S16 决赛 3-1 击败 GEN，队史首座召唤师杯。',
    category: 'worlds',
    requiredPlayers: ['bin', 'xun', 'knight', 'elk', 'on'],
    gold: 3000, essence: 600, xp: 400, color: '#d4af37', tag: '新冠军',
  },

  // ── MSI 冠军 ─────────────────────────────────────────────
  {
    id: 'rng-2018',
    name: '全华班之巅',
    subtitle: 'Royal Never Give Up · 2018',
    desc: 'Letme / MLXG / Xiaohu / Uzi / Ming，MSI 与亚运会的双冠之年。',
    category: 'msi',
    requiredPlayers: ['letme', 'mlxg', 'xiaohu', 'uzi', 'ming'],
    gold: 2500, essence: 500, xp: 300, color: '#a93226', tag: '全华班',
  },
  {
    id: 'g2-2019',
    name: '快乐军团',
    subtitle: 'G2 Esports · 2019',
    desc: 'Wunder / Jankos / Caps / Perkz / Mikyx，MSI 冠军与派克摇摆。',
    category: 'msi',
    requiredPlayers: ['wunder', 'jankos', 'caps', 'perkz', 'mikyx'],
    gold: 2500, essence: 500, xp: 300, color: '#7d3c98', tag: 'MSI',
  },
  {
    id: 'geng-2024',
    name: 'GEN 黄金一代',
    subtitle: 'Gen.G · 2024',
    desc: 'Kiin / Canyon / Chovy / Peyz / Lehends，LCK 的常规赛怪物。',
    category: 'msi',
    requiredPlayers: ['kiin', 'canyon', 'chovy', 'peyz', 'lehends'],
    gold: 2500, essence: 500, xp: 300, color: '#b9770e', tag: 'MSI',
  },
  {
    id: 'msi-2015-edg-core',
    name: 'EDG 2015 MSI 四核',
    subtitle: 'EDward Gaming · 2015',
    desc: 'Clearlove / Pawn / Deft / Meiko，LPL 第一座 MSI 冠军四核；Koro1 不在当前卡池。',
    category: 'msi',
    requiredPlayers: ['clearlove', 'pawn', 'deft', 'meiko'],
    gold: 2000, essence: 400, xp: 250, color: '#1e8449', tag: '核心',
  },
  {
    id: 'msi-2021-rng-core',
    name: 'RNG 2021 MSI 三核',
    subtitle: 'Royal Never Give Up · 2021',
    desc: 'Xiaohu / Gala / Ming，冰岛 MSI 冠军三核；Wei、Cryin 不在当前卡池。',
    category: 'msi',
    requiredPlayers: ['xiaohu', 'gala', 'ming'],
    gold: 1800, essence: 350, xp: 220, color: '#a93226', tag: '核心',
  },
  {
    id: 'msi-2022-rng-core',
    name: 'RNG 2022 MSI 四核',
    subtitle: 'Royal Never Give Up · 2022',
    desc: 'Bin / Xiaohu / Gala / Ming，釜山 MSI 冠军四核；Wei 不在当前卡池。',
    category: 'msi',
    requiredPlayers: ['bin', 'xiaohu', 'gala', 'ming'],
    gold: 2000, essence: 400, xp: 250, color: '#a93226', tag: '核心',
  },
  {
    id: 'msi-2023-jdg',
    name: 'JDG 2023 黄金五人',
    subtitle: 'JD Gaming · 2023',
    desc: '369 / Kanavi / Knight / Ruler / Missing，伦敦 MSI 的统治级冠军。',
    category: 'msi',
    requiredPlayers: ['369', 'kanavi', 'knight', 'ruler', 'missing'],
    gold: 2500, essence: 500, xp: 300, color: '#b03a2e', tag: 'MSI',
  },

  // ── 经典搭档 / 三叉戟 ────────────────────────────────────
  {
    id: 'duo-uzi-ming',
    name: 'Uzi × Ming',
    subtitle: 'RNG 下路',
    desc: 'LPL 最具压制力的下路组合，Uzi 的对线与 Ming 的开团彼此成就。',
    category: 'duo',
    requiredPlayers: ['uzi', 'ming'],
    gold: 1500, essence: 300, xp: 200, color: '#a93226', tag: '下路',
  },
  {
    id: 'duo-showmaker-canyon',
    name: 'ShowMaker × Canyon',
    subtitle: 'DWG 中野',
    desc: 'DWG 王朝的中野发动机，ShowMaker 的线权与 Canyon 的野区路线互为答案。',
    category: 'duo',
    requiredPlayers: ['showmaker', 'canyon'],
    gold: 1500, essence: 300, xp: 200, color: '#117a65', tag: '中野',
  },
  {
    id: 'duo-rookie-theshy',
    name: 'Rookie × TheShy',
    subtitle: 'iG 上中',
    desc: '仁川 iG 的双核，Rookie 的稳定与 TheShy 的极限操作构成 LPL 最锋利的上中。',
    category: 'duo',
    requiredPlayers: ['rookie', 'theshy'],
    gold: 1500, essence: 300, xp: 200, color: '#2471a3', tag: '上中',
  },
  {
    id: 'duo-caps-perkz',
    name: 'Caps × Perkz',
    subtitle: 'G2 双法王',
    desc: 'G2 的双法王摇摆，Caps 与 Perkz 让对手的中路 Ban/Pick 永远不够用。',
    category: 'duo',
    requiredPlayers: ['caps', 'perkz'],
    gold: 1500, essence: 300, xp: 200, color: '#7d3c98', tag: '双 C',
  },
  {
    id: 'duo-chovy-canyon',
    name: 'Chovy × Canyon',
    subtitle: 'GEN 中野',
    desc: 'LCK 最强中野之一，Chovy 的补刀压制与 Canyon 的节奏串联。',
    category: 'duo',
    requiredPlayers: ['chovy', 'canyon'],
    gold: 1500, essence: 300, xp: 200, color: '#b9770e', tag: '中野',
  },
  {
    id: 'duo-knight-bin',
    name: 'Knight × Bin',
    subtitle: 'BLG 上中',
    desc: 'BLG 的左右手，Knight 的中路输出与 Bin 的上路单带构成 S16 冠军骨架。',
    category: 'duo',
    requiredPlayers: ['knight', 'bin'],
    gold: 1500, essence: 300, xp: 200, color: '#d4af37', tag: '上中',
  },
  {
    id: 'duo-jackeylove-meiko',
    name: 'JackeyLove × Meiko',
    subtitle: 'TES 下路',
    desc: '两位冠军选手的下路组合，JackeyLove 的激进与 Meiko 的保护形成互补。',
    category: 'duo',
    requiredPlayers: ['jackeylove', 'meiko'],
    gold: 1500, essence: 300, xp: 200, color: '#2471a3', tag: '下路',
  },
  {
    id: 'duo-faker-bengi',
    name: 'Faker × Bengi',
    subtitle: 'SKT 中野',
    desc: 'SKT 王朝最经典的中野，Faker 的线权与 Bengi 的草食节奏。',
    category: 'duo',
    requiredPlayers: ['faker', 'bengi'],
    gold: 1500, essence: 300, xp: 200, color: '#c8a24a', tag: '中野',
  },
  {
    id: 'duo-deft-meiko',
    name: 'Deft × Meiko',
    subtitle: 'EDG 下路',
    desc: 'EDG 的老搭档，Deft 的团战输出与 Meiko 的开团保护。',
    category: 'duo',
    requiredPlayers: ['deft', 'meiko'],
    gold: 1500, essence: 300, xp: 200, color: '#1e8449', tag: '下路',
  },
  {
    id: 'duo-bang-wolf',
    name: 'Bang × Wolf',
    subtitle: 'SKT 下路',
    desc: 'SKT 王朝的下路基石，Bang 的稳定输出与 Wolf 的游走开团。',
    category: 'duo',
    requiredPlayers: ['bang', 'wolf'],
    gold: 1500, essence: 300, xp: 200, color: '#b03a2e', tag: '下路',
  },
  {
    id: 'duo-gumayusi-keria',
    name: 'Gumayusi × Keria',
    subtitle: 'T1 下路',
    desc: 'T1 新生代下路，Gumayusi 的大核与 Keria 的游走英雄池。',
    category: 'duo',
    requiredPlayers: ['gumayusi', 'keria'],
    gold: 1500, essence: 300, xp: 200, color: '#c8a24a', tag: '下路',
  },
  {
    id: 'duo-peanut-smeb',
    name: 'Peanut × Smeb',
    subtitle: 'ROX 上野',
    desc: 'ROX Tigers 的上野，Smeb 的carry型上单与 Peanut 的入侵节奏。',
    category: 'duo',
    requiredPlayers: ['peanut', 'smeb'],
    gold: 1500, essence: 300, xp: 200, color: '#b03a2e', tag: '上野',
  },
  {
    id: 'duo-doinb-tian',
    name: 'Doinb × Tian',
    subtitle: 'FPX 中野',
    desc: 'FPX 冠军中野，Doinb 的游走体系与 Tian 的野区节奏。',
    category: 'duo',
    requiredPlayers: ['doinb', 'tian'],
    gold: 1500, essence: 300, xp: 200, color: '#b03a2e', tag: '中野',
  },

  // ── 主题羁绊 ─────────────────────────────────────────────
  {
    id: 't1-blood',
    name: 'T1 血脉',
    subtitle: 'T1 三代同堂',
    desc: 'Marin / Bang / Faker / Zeus / Keria，跨越十年的同一面队旗。',
    category: 'theme',
    requiredPlayers: ['marin', 'bang', 'faker', 'zeus', 'keria'],
    gold: 2000, essence: 400, xp: 250, color: '#c8a24a', tag: '情怀',
  },
  {
    id: 'we-legacy',
    name: '初代 WE',
    subtitle: 'Team WE · 2012',
    desc: 'Misaya / WeiXiao / Clearlove，IPL5 冠军与“世界第一 ADC”的年代。',
    category: 'theme',
    requiredPlayers: ['misaya', 'weixiao', 'clearlove'],
    gold: 2000, essence: 400, xp: 250, color: '#a93226', tag: '上古',
  },
  {
    id: 'hall-of-fame',
    name: '名人堂',
    subtitle: 'Hall of Fame',
    desc: 'Faker / Uzi / Deft / Mata / Rookie，峡谷名人堂的五块基石。',
    category: 'theme',
    requiredPlayers: ['faker', 'uzi', 'deft', 'mata', 'rookie'],
    gold: 5000, essence: 1000, xp: 500, color: '#9d2235', tag: '传奇',
  },
  {
    id: 'fmvp-hall',
    name: 'S 赛 FMVP 殿堂',
    subtitle: 'Finals MVP · 2014–2024',
    desc: 'Mata / Marin / Faker / Ruler / Ning / Tian / Canyon / Scout / Kingen / Zeus，十位在决赛舞台留下名字的 FMVP。',
    category: 'theme',
    requiredPlayers: ['mata', 'marin', 'faker', 'ruler', 'ning', 'tian', 'canyon', 'scout', 'kingen', 'zeus'],
    gold: 5000, essence: 1000, xp: 500, color: '#9d2235', tag: 'FMVP',
  },
  {
    id: 'msi-mid-goats',
    name: 'MSI 冠军中单群像',
    subtitle: 'Mid Lane · MSI Winners',
    desc: 'Faker / Pawn / Xiaohu / Caps / Knight / Chovy，MSI 冠军中单的六种答案。',
    category: 'theme',
    requiredPlayers: ['faker', 'pawn', 'xiaohu', 'caps', 'knight', 'chovy'],
    gold: 3000, essence: 600, xp: 400, color: '#2471a3', tag: '中单',
  },
  {
    id: 'lck-top-legends',
    name: 'LCK 历代级上单',
    subtitle: 'Top Lane · LCK Legends',
    desc: 'Marin / Smeb / Khan / Nuguri / Zeus / Kiin，LCK 上单的六代天花板。',
    category: 'theme',
    requiredPlayers: ['marin', 'smeb', 'khan', 'nuguri', 'zeus', 'kiin'],
    gold: 3000, essence: 600, xp: 400, color: '#b9770e', tag: '上单',
  },
  {
    id: 'asian-games-2023',
    name: '亚运金牌阵容',
    subtitle: 'China · 2022 Asian Games',
    desc: 'Bin / Jiejie / Knight / Elk / Meiko，杭州亚运会英雄联盟项目金牌阵容。',
    category: 'theme',
    requiredPlayers: ['bin', 'jiejie', 'knight', 'elk', 'meiko'],
    gold: 3000, essence: 600, xp: 400, color: '#d4af37', tag: '亚运',
  },
  {
    id: 'early-legends',
    name: '初代元老',
    subtitle: 'Season 1–2 Legends',
    desc: 'xPeke / Froggen / Yellowstar / Misaya / WeiXiao / Clearlove，英雄联盟最早的一批传奇名字。',
    category: 'theme',
    requiredPlayers: ['xpeke', 'froggen', 'yellowstar', 'misaya', 'weixiao', 'clearlove'],
    gold: 3000, essence: 600, xp: 400, color: '#7d3c98', tag: '元老',
  },
];

export const LINEUP_BY_ID: ReadonlyMap<string, LineupDef> = new Map(LINEUPS.map((l) => [l.id, l]));

/** 阵容成员按位置排序展示 */
export const ROLE_ORDER: Record<Role, number> = { TOP: 0, JUG: 1, MID: 2, ADC: 3, SUP: 4 };

export function lineupPlayerNames(ids: string[]): string[] {
  const map = new Map(PLAYERS.map((p) => [p.id, p.name]));
  return ids.map((id) => map.get(id) ?? id);
}

/** 旧存档/旧逻辑的默认经验；新阵容使用各自 xp 字段 */
export const LINEUP_XP = 200;
