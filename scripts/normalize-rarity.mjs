/**
 * 按荣誉重算 players.json 的 rarity，并写回原文件。
 *
 * 规则见 scripts/rarity.mjs：
 * UR = S 赛冠军；SSR = 无 S 冠的 MSI 冠军；其余按 OVR 60/57 分 SR/R/N。
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  countByRarity,
  isMsiChampion,
  isWorldsChampion,
  rarityOf,
} from './rarity.mjs';

const root = path.resolve(import.meta.dirname, '..');
const file = path.join(root, 'players.json');
const rows = JSON.parse(fs.readFileSync(file, 'utf8'));

for (const row of rows) row.rarity = rarityOf(row);
fs.writeFileSync(file, `${JSON.stringify(rows, null, 2)}\n`, 'utf8');

const counts = countByRarity(rows);
console.log(
  `players.json: ${rows.length} -> ${['UR', 'SSR', 'SR', 'R', 'N']
    .map((r) => `${r}:${counts[r]}`)
    .join(' ')}`,
);

const worlds = rows.filter((row) => isWorldsChampion(row.titles ?? []));
const msi = rows.filter(
  (row) => !isWorldsChampion(row.titles ?? []) && isMsiChampion(row.titles ?? []),
);
const highNoIntl = rows
  .filter(
    (row) =>
      !isWorldsChampion(row.titles ?? []) &&
      !isMsiChampion(row.titles ?? []) &&
      row.ovr >= 80,
  )
  .slice(0, 5);

console.log(`UR (Worlds): ${worlds.map((row) => `${row.name}(${row.ovr})`).join(', ') || '-'}`);
console.log(`SSR (MSI only): ${msi.map((row) => `${row.name}(${row.ovr})`).join(', ') || '-'}`);
console.log(
  `high-OVR without intl title -> ${highNoIntl
    .map((row) => `${row.name}(${row.ovr}, ${row.rarity})`)
    .join(', ') || '-'}`,
);
