import { computeStats } from './meta';
import { PLAYER_NUMBER, PLAYERS } from './players';
import type { Era, Player, PlayerStats, PlayerVersion, Rarity, Region, Role } from './types';

/**
 * 逐年版本模型。
 *
 * 数据说明：以公开赛事资料为底，按选手生涯年份生成赛季卡；早年战队统一使用
 * 其生涯代表战队，转会细节可由社区继续补充。2026 赛季结果截止 S16 总决赛。
 */

const SEASON_START: Record<Era, number> = { LEGEND: 2011, GOLDEN: 2018, MODERN: 2021 };
const SEASON_END: Record<Era, number> = { LEGEND: 2017, GOLDEN: 2022, MODERN: 2024 };
const LAST_SEASON = 2026;

/** S16 2026 总决赛：BLG 3-1 GEN，Knight 决赛 FMVP；T1 四强。 */
const S16_CHAMPION = 'BLG';
const S16_FINALIST = 'GEN';
const S16_SEMIFINAL = 'T1';

/** 已知出道年份，用于把逐年卡补全到真实生涯长度；未收录的选手按时代起点估算。 */
const DEBUT: Record<string, number> = {
  faker: 2013, uzi: 2012, deft: 2013, rookie: 2014, ruler: 2016, chovy: 2018,
  knight: 2018, bin: 2019, theshy: 2014, jackeylove: 2018, ning: 2017, tian: 2018,
  doinb: 2015, ambition: 2012, madlife: 2011, imp: 2012, mata: 2013, clearlove: 2012,
  weixiao: 2011, misaya: 2011, caomei: 2011, rekkles: 2013, caps: 2016, perkz: 2015,
  jankos: 2014, wunder: 2016, mikyx: 2016, nemesis: 2017, hylissang: 2014,
  doublelift: 2011, bjergsen: 2013, sneaky: 2013, jensen: 2015, impact: 2012,
  corejj: 2014, bang: 2013, wolf: 2013, marin: 2013, bengi: 2012, keria: 2020,
  gumayusi: 2018, oner: 2020, zeus: 2020, peyz: 2021, viper: 2017, scout: 2015,
  meiko: 2014, jiejie: 2019, flandre: 2013, crisp: 2014, lwx: 2015, tian2: 2018,
  nuguri: 2017, canyon: 2018, showmaker: 2018, beryl: 2018, ghost: 2018,
  xun: 2020, kiin: 2017, bdd: 2016, teddy: 2016, score: 2011, pray: 2011, gorilla: 2012,
  smeb: 2013, peanut: 2015, kuro: 2015, huni: 2014, blank: 2015,
};

function eraOf(year: number): Era {
  if (year <= 2017) return 'LEGEND';
  if (year <= 2022) return 'GOLDEN';
  return 'MODERN';
}

function seYear(n: number): number {
  return 2010 + n;
}

/** 从一条荣誉里解析出所有年份：S3 -> 2013，MSI 2016 -> 2016。 */
export function yearsOf(title: string): number[] {
  const years = new Set<number>();
  for (const m of title.matchAll(/S(\d{1,2})/g)) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 16) years.add(seYear(n));
  }
  for (const m of title.matchAll(/(20\d{2})/g)) years.add(Number(m[1]));
  return [...years];
}

function titleYears(player: Player): number[] {
  return [...new Set(player.titles.flatMap(yearsOf))].sort((a, b) => a - b);
}

function careerRange(player: Player): [number, number] {
  const ys = titleYears(player);
  const from = Math.max(2011, Math.min(DEBUT[player.id] ?? Math.min(ys[0] ?? SEASON_START[player.era], SEASON_START[player.era]), LAST_SEASON));
  const titleEnd = (ys[ys.length - 1] ?? from + 2) + 1;
  const to = player.status === 'active'
    ? LAST_SEASON
    : Math.min(LAST_SEASON, Math.max(SEASON_END[player.era], titleEnd, from + 2));
  return [from, Math.max(from, to)];
}

function has(title: string, re: RegExp): boolean {
  return re.test(title);
}

function rarityOf(player: Player, year: number, titles: string[]): Rarity {
  if (year === LAST_SEASON && player.status === 'active') {
    if (player.team === S16_CHAMPION) return 'UR';
    if (player.team === S16_FINALIST) return 'SSR';
    if (player.team === S16_SEMIFINAL) return 'SR';
  }
  if (titles.some((t) => has(t, /世界冠军/))) return 'UR';
  if (titles.some((t) => has(t, /世界亚军/) || (has(t, /MSI/) && has(t, /冠军/)))) return 'SSR';
  if (titles.some((t) => has(t, /世界四强|世界半决赛/) || (has(t, /MSI/) && has(t, /亚军/)) || has(t, /(LPL|LCK|LEC|LCS).*(冠军|×)/))) return 'SR';
  // 无当年冠军记录时，按选手整体档次给一个下限，避免 90+ OVR 的赛季变成 N 卡。
  if (player.ovr >= 95) return 'SR';
  if (player.ovr >= 88) return 'R';
  return 'N';
}

function peakYearOf(player: Player, from: number, to: number, titles: number[]): number {
  if (player.status === 'active' && player.team === S16_CHAMPION) return LAST_SEASON;
  const world = player.titles.flatMap((t) => (has(t, /世界冠军/) ? yearsOf(t) : []));
  if (world.length) return Math.max(...world);
  if (titles.length) return Math.max(...titles);
  return Math.round((from + to) / 2);
}

function adjustStats(player: Player, diff: number): PlayerStats {
  const base = computeStats(player);
  const penalty = Math.max(0, diff - 2) * 1.4;
  const out = {} as PlayerStats;
  for (const [key, value] of Object.entries(base) as [keyof PlayerStats, number][]) {
    out[key] = Math.max(42, Math.min(99, Math.round(value - penalty)));
  }
  return out;
}

function build(): PlayerVersion[] {
  const list: PlayerVersion[] = [];
  for (const player of PLAYERS) {
    const [from, to] = careerRange(player);
    const parsed = titleYears(player);
    const peak = peakYearOf(player, from, to, parsed);
    for (let year = from; year <= to; year += 1) {
      const titles = player.titles.filter((t) => yearsOf(t).includes(year));
      if (year === LAST_SEASON && player.status === 'active') {
        if (player.team === S16_CHAMPION) {
          titles.push('S16 世界冠军');
          if (player.id === 'knight') titles.push('S16 决赛 FMVP');
        } else if (player.team === S16_FINALIST) {
          titles.push('S16 世界亚军');
        } else if (player.team === S16_SEMIFINAL) {
          titles.push('S16 世界四强');
        }
      }
      const diff = Math.abs(year - peak);
      const team = player.team;
      const baseOvr = Math.round(player.ovr - Math.max(0, diff - 2) * 1.35);
      const ovr = Math.max(60, Math.min(99, year === LAST_SEASON && player.team === S16_CHAMPION ? baseOvr + 2 : baseOvr));
      const rarity = rarityOf(player, year, titles);
      const stats = adjustStats(player, diff);
      list.push({
        id: `${player.id}-${year}`,
        playerId: player.id,
        year,
        team,
        region: player.region as Region,
        role: player.role as Role,
        rarity,
        ovr,
        status: player.status,
        era: eraOf(year),
        titles,
        champs: player.champs,
        stats,
        isPeak: year === peak,
      });
    }
  }
  return list.sort((a, b) => b.ovr - a.ovr || a.year - b.year || a.playerId.localeCompare(b.playerId));
}

export const PLAYER_VERSIONS = build();
export const VERSION_BY_ID = new Map(PLAYER_VERSIONS.map((v) => [v.id, v]));
export const PLAYER_VERSION_COUNT = PLAYER_VERSIONS.length;

const rankMap = new Map<string, number>();
PLAYER_VERSIONS.forEach((v, i) => rankMap.set(v.id, i + 1));

const ordered = [...PLAYER_VERSIONS].sort(
  (a, b) => (PLAYER_NUMBER.get(a.playerId) ?? 0) - (PLAYER_NUMBER.get(b.playerId) ?? 0) || a.year - b.year,
);
export const VERSION_NUMBER = new Map(ordered.map((v, i) => [v.id, i + 1]));

export function versionNo(id: string): string {
  return String(VERSION_NUMBER.get(id) ?? 0).padStart(4, '0');
}

export function versionRank(id: string): number {
  return rankMap.get(id) ?? 0;
}

export function getVersion(id: string): PlayerVersion | undefined {
  return VERSION_BY_ID.get(id);
}

export function versionsOf(playerId: string): PlayerVersion[] {
  return PLAYER_VERSIONS.filter((v) => v.playerId === playerId).sort((a, b) => b.year - a.year);
}

export function latestVersion(playerId: string): PlayerVersion | undefined {
  return versionsOf(playerId)[0];
}

export function peakVersion(playerId: string): PlayerVersion | undefined {
  return versionsOf(playerId).find((v) => v.isPeak) ?? versionsOf(playerId)[0];
}

/** 某一选手的某个年份版本；年份越界时取最近版本。 */
export function versionAt(playerId: string, year: number): PlayerVersion | undefined {
  const list = versionsOf(playerId);
  return list.find((v) => v.year === year) ?? list[0];
}

export function ownsVersion(dex: Record<string, unknown>, versionId: string): boolean {
  return !!dex[versionId];
}

/** 阵容羁绊只要求拥有该选手的任意一个赛季版本。 */
export function ownsPlayer(dex: Record<string, unknown>, playerId: string): boolean {
  return versionsOf(playerId).some((v) => !!dex[v.id]);
}
