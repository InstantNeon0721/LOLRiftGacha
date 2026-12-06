import type { Player, Rarity } from './types';

/**
 * 荣誉关键词里带这些词的都不算“冠军”：
 * 亚军/四强/八强、入围赛/预选赛/Play-In/Qualifier、Road to、舞台/参赛。
 * 只保留正赛冠军。
 */
const NON_CHAMPION =
  /(入围赛|预选赛|play[-\s]?in|qualifier|road\s*to|世界亚军|世界四强|世界八强|亚军|四强|八强|舞台|参赛|出场)/i;

const WORLDS_CN = /S\d{1,2}.*(世界冠军|全球总决赛冠军|S赛冠军)/i;
const WORLDS_CN_REVERSE = /(世界冠军|全球总决赛冠军|S赛冠军).*S\d{1,2}/i;
const WORLDS_EN = /\bWorlds\s*(?:19|20)\d{2}\b/i;

const MSI_CN = /MSI.*(?:冠军|夺冠)|(?:季中冠军赛|Mid-Season Invitational).*(?:冠军|夺冠)/i;
const MSI_EN = /\bMSI\s*(?:19|20)\d{2}\b/i;

/** 是否拿过 S 赛（全球总决赛）正赛冠军。 */
export function isWorldsChampion(titles: readonly string[]): boolean {
  return titles.some((title) => {
    if (NON_CHAMPION.test(title)) return false;
    return WORLDS_CN.test(title) || WORLDS_CN_REVERSE.test(title) || WORLDS_EN.test(title);
  });
}

/** 是否拿过 MSI 正赛冠军；入围赛/预选赛/亚军/舞台等不算。 */
export function isMsiChampion(titles: readonly string[]): boolean {
  return titles.some((title) => {
    if (NON_CHAMPION.test(title)) return false;
    return MSI_CN.test(title) || MSI_EN.test(title);
  });
}

/**
 * 严格稀有度：
 * 1. UR：仅 S 赛冠军；
 * 2. SSR：无 S 冠、但有 MSI 冠军；
 * 3. SR/R/N：其余按 OVR 分位线（60/57）依次划分。
 *
 * 普通选手即使 OVR 很高，也只能到 SR，不会因为总评进入 SSR/UR。
 */
export function resolveRarity(player: Pick<Player, 'titles' | 'ovr'>): Rarity {
  if (isWorldsChampion(player.titles)) return 'UR';
  if (isMsiChampion(player.titles)) return 'SSR';
  if (player.ovr >= 60) return 'SR';
  if (player.ovr >= 57) return 'R';
  return 'N';
}
