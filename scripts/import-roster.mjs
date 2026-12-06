/**
 * 把根目录的 players.json 转换成 src/data/roster.generated.ts。
 *
 * 只做一次性数据清洗：
 * - 跳过与手工传奇表重名的选手（在 players.ts 合并时按 nameKey 去重）
 * - 国家全名 -> ISO 3166-1 alpha-2
 * - 状态中文 -> active / retired
 * - 生成稳定 id：g-<slug>，同名追加 -2/-3
 *
 * 用法：node scripts/import-roster.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { countByRarity, rarityOf } from './rarity.mjs';

const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'players.json');
const out = path.join(root, 'src/data/roster.generated.ts');

const raw = JSON.parse(fs.readFileSync(src, 'utf8'));
const comments = JSON.parse(fs.readFileSync(path.join(root, 'data/player_comments.json'), 'utf8'));

const COUNTRY = {
  '': '', Albania: 'AL', Andorra: 'AD', Argentina: 'AR', Australia: 'AU', Austria: 'AT',
  Belgium: 'BE', Bolivia: 'BO', 'Bosnia and Herzegovina': 'BA', Brazil: 'BR', Bulgaria: 'BG',
  Canada: 'CA', Chile: 'CL', China: 'CN', Colombia: 'CO', 'Costa Rica': 'CR', Croatia: 'HR',
  Cuba: 'CU', 'Czech Republic': 'CZ', 'DR Congo': 'CD', Denmark: 'DK',
  'Dominican Republic': 'DO', Ecuador: 'EC', Egypt: 'EG', Estonia: 'EE', 'Faroe Islands': 'FO',
  Finland: 'FI', France: 'FR', Germany: 'DE', Greece: 'GR', Guam: 'GU', Guatemala: 'GT',
  Guyana: 'GY', 'Hong Kong': 'HK', Hungary: 'HU', Iceland: 'IS', India: 'IN', Indonesia: 'ID',
  Iran: 'IR', Iraq: 'IQ', Israel: 'IL', Italy: 'IT', Japan: 'JP', Jordan: 'JO',
  Kazakhstan: 'KZ', Kosovo: 'XK', Kuwait: 'KW', Latvia: 'LV', Lebanon: 'LB', Lithuania: 'LT',
  Malaysia: 'MY', Malta: 'MT', Mexico: 'MX', Moldova: 'MD', Morocco: 'MA',
  Netherlands: 'NL', 'North Macedonia': 'MK', Norway: 'NO', Palestine: 'PS', Panama: 'PA',
  Paraguay: 'PY', Peru: 'PE', Philippines: 'PH', Poland: 'PL', Portugal: 'PT',
  'Republic of Ireland': 'IE', Romania: 'RO', Russia: 'RU', 'Saudi Arabia': 'SA', Serbia: 'RS',
  Slovakia: 'SK', Slovenia: 'SI', 'South Korea': 'KR', Spain: 'ES', Sweden: 'SE',
  Switzerland: 'CH', Syria: 'SY', Taiwan: 'TW', Thailand: 'TH', Tunisia: 'TN', Turkey: 'TR',
  Ukraine: 'UA', 'United Arab Emirates': 'AE', 'United Kingdom': 'GB', 'United States': 'US',
  Uruguay: 'UY', Venezuela: 'VE', Vietnam: 'VN',
};

const clean = (s) =>
  String(s ?? '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const slug = (s) =>
  clean(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'player';

const titleYear = (t) => {
  const years = [...String(t).matchAll(/(?:S(\d{1,2})|20(\d{2}))/gi)].map((m) =>
    m[1] ? 2010 + Number(m[1]) : 2000 + Number(m[2]),
  );
  return years.length ? Math.max(...years) : null;
};

/** 没有年份字段，用最近荣誉年 + 状态推断一个展示年份。 */
function displayYear(card, status) {
  const years = (card.titles ?? []).map(titleYear).filter(Boolean);
  if (years.length) return Math.max(...years);
  if (status === 'active') return 2026;
  return 2024;
}

function displayEra(year, status) {
  if (status === 'active') return 'MODERN';
  if (year <= 2017) return 'LEGEND';
  if (year <= 2022) return 'GOLDEN';
  return 'MODERN';
}

const used = new Set();
const rows = [];
for (const card of raw) {
  const name = clean(card.name);
  if (!name) continue;
  let id = slug(name);
  let n = 1;
  while (used.has(id)) id = `${slug(name)}-${++n}`;
  used.add(id);
  const status = card.status === '退役' ? 'retired' : 'active';
  const year = displayYear(card, status);
  const rarity = rarityOf(card);
  const wantsComment = rarity === 'UR' || (rarity === 'SSR' && card.region === 'LPL');
  rows.push({
    id: `g-${id}`,
    name,
    realName: clean(card.realName),
    country: COUNTRY[clean(card.country)] ?? '',
    region: card.region,
    role: card.role,
    team: clean(card.team),
    era: displayEra(year, status),
    rarity,
    ovr: card.ovr,
    status,
    champs: (card.champs ?? []).map(clean).filter(Boolean),
    titles: (card.titles ?? []).map(clean).filter(Boolean),
    tags: (card.tags ?? []).map(clean).filter(Boolean),
    comment: wantsComment ? comments[name] : undefined,
    stats: card.stats,
    wikiUrl: clean(card.wikiUrl),
  });
}

const payload = JSON.stringify(JSON.stringify(rows));
fs.writeFileSync(
  out,
  `/* 此文件由 scripts/import-roster.mjs 生成，请勿手工编辑。 */\nimport type { Player } from './types';\n\nconst raw = ${payload};\n\nexport const ROSTER_GENERATED: Player[] = JSON.parse(raw) as Player[];\n`,
  'utf8',
);

const counts = countByRarity(rows);
console.log(`wrote ${rows.length} players -> ${path.relative(root, out)}`);
console.log(
  `rarity ${['UR', 'SSR', 'SR', 'R', 'N'].map((r) => `${r}:${counts[r]}`).join(' ')}`,
);
