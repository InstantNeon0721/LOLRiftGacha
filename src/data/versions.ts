import { getStats, PLAYER_NUMBER, PLAYERS } from './players';
import type { Player, PlayerVersion } from './types';

/**
 * 当前产品形态是「一位选手一张卡」，因此每个 Player 只生成一个版本。
 * 保留 PlayerVersion 抽象是为了让抽卡、图鉴、收藏、详情继续按 versionId 工作；
 * 如果以后要恢复逐年版本，只需要在这里按选手生成多条记录。
 */

function titleYear(title: string): number | null {
  const years = [...title.matchAll(/(?:S(\d{1,2})|20(\d{2}))/gi)].map((m) =>
    m[1] ? 2010 + Number(m[1]) : 2000 + Number(m[2]),
  );
  return years.length ? Math.max(...years) : null;
}

function displayYear(player: Player): number {
  const years = player.titles.map(titleYear).filter((y): y is number => y !== null);
  if (years.length) return Math.max(...years);
  return player.status === 'active' ? 2026 : 2024;
}

// 只给 2026 已知阵容补 S16，避免把退役的 T1/GEN 名宿也算成 2026 四强/亚军。
const S16_BY_PLAYER: Record<string, string> = {
  bin: 'S16 世界冠军',
  knight: 'S16 世界冠军',
  elk: 'S16 世界冠军',
  on: 'S16 世界冠军',
  xun: 'S16 世界冠军',
  chovy: 'S16 世界亚军',
  ruler: 'S16 世界亚军',
  canyon: 'S16 世界亚军',
  kiin: 'S16 世界亚军',
  lehends: 'S16 世界亚军',
  faker: 'S16 世界四强',
  oner: 'S16 世界四强',
  gumayusi: 'S16 世界四强',
  keria: 'S16 世界四强',
};

/** 名单数据停在 2025，补上 2026 世界赛结果；已有 S16 记录时不重复。 */
function titlesWithS16(player: Player): string[] {
  const honor = S16_BY_PLAYER[player.id];
  if (!honor || player.titles.some((t) => /S16/.test(t))) return player.titles;
  const extra = player.id === 'knight' ? ['S16 决赛 FMVP'] : [];
  return [honor, ...extra, ...player.titles];
}

export const PLAYER_VERSIONS: PlayerVersion[] = PLAYERS.map((player) => {
  const titles = titlesWithS16(player);
  return {
    id: player.id,
    playerId: player.id,
    year: displayYear({ ...player, titles }),
    team: player.team,
    region: player.region,
    role: player.role,
    rarity: player.rarity,
    ovr: player.ovr,
    status: player.status,
    era: player.era,
    titles,
    champs: player.champs,
    stats: getStats(player.id),
    isPeak: true,
  };
});

export const VERSION_BY_ID = new Map(PLAYER_VERSIONS.map((v) => [v.id, v]));
export const PLAYER_VERSION_COUNT = PLAYER_VERSIONS.length;

const rankMap = new Map<string, number>();
PLAYER_VERSIONS.forEach((v, i) => rankMap.set(v.id, i + 1));

const ordered = [...PLAYER_VERSIONS].sort(
  (a, b) => (PLAYER_NUMBER.get(a.playerId) ?? 0) - (PLAYER_NUMBER.get(b.playerId) ?? 0),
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
  return PLAYER_VERSIONS.filter((v) => v.playerId === playerId);
}

export function latestVersion(playerId: string): PlayerVersion | undefined {
  return versionsOf(playerId)[0];
}

export function peakVersion(playerId: string): PlayerVersion | undefined {
  return versionsOf(playerId)[0];
}

/** 兼容旧调用：现在只有一张卡，所以总是返回该选手。 */
export function versionAt(playerId: string, _year: number): PlayerVersion | undefined {
  return latestVersion(playerId);
}

export function ownsVersion(dex: Record<string, unknown>, versionId: string): boolean {
  return !!dex[versionId];
}

/** 阵容羁绊只要求拥有该选手。 */
export function ownsPlayer(dex: Record<string, unknown>, playerId: string): boolean {
  return versionsOf(playerId).some((v) => !!dex[v.id]);
}
