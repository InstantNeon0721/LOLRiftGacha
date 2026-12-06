/**
 * 选手稀有度规则（数据脚本版，必须与 src/data/rarity.ts 保持一致）：
 * - UR：仅 S 赛正赛冠军；
 * - SSR：无 S 冠，但有 MSI 正赛冠军；
 * - SR/R/N：其余按 OVR 60/57 分档。
 *
 * 排除：入围赛、预选赛、Play-In、Qualifier、Road to、亚军/四强/八强、
 *       MSI 舞台/参赛等非冠军字样。
 */
const NON_CHAMPION =
  /(入围赛|预选赛|play[-\s]?in|qualifier|road\s*to|世界亚军|世界四强|世界八强|亚军|四强|八强|舞台|参赛|出场)/i;

const WORLDS_CN = /S\d{1,2}.*(世界冠军|全球总决赛冠军|S赛冠军)/i;
const WORLDS_CN_REVERSE = /(世界冠军|全球总决赛冠军|S赛冠军).*S\d{1,2}/i;
const WORLDS_EN = /\bWorlds\s*(?:19|20)\d{2}\b/i;

const MSI_CN = /MSI.*(?:冠军|夺冠)|(?:季中冠军赛|Mid-Season Invitational).*(?:冠军|夺冠)/i;
const MSI_EN = /\bMSI\s*(?:19|20)\d{2}\b/i;

export const RARITY_THRESHOLDS = { sr: 60, r: 57 };

export function isWorldsChampion(titles = []) {
  return titles.some((title) => {
    if (NON_CHAMPION.test(title)) return false;
    return WORLDS_CN.test(title) || WORLDS_CN_REVERSE.test(title) || WORLDS_EN.test(title);
  });
}

export function isMsiChampion(titles = []) {
  return titles.some((title) => {
    if (NON_CHAMPION.test(title)) return false;
    return MSI_CN.test(title) || MSI_EN.test(title);
  });
}

export function rarityOf(card) {
  const titles = card.titles ?? [];
  if (isWorldsChampion(titles)) return 'UR';
  if (isMsiChampion(titles)) return 'SSR';
  if (card.ovr >= RARITY_THRESHOLDS.sr) return 'SR';
  if (card.ovr >= RARITY_THRESHOLDS.r) return 'R';
  return 'N';
}

export function countByRarity(rows) {
  const counts = { UR: 0, SSR: 0, SR: 0, R: 0, N: 0 };
  for (const row of rows) counts[rarityOf(row)] += 1;
  return counts;
}
