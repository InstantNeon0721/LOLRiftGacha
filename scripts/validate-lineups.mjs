import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = path.dirname(fileURLToPath(import.meta.url)) + '/..';
const tmp = path.join(root, '.tmp-lineups.mjs');

const result = await build({
  entryPoints: [path.join(root, 'src/data/lineups.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  logLevel: 'silent',
});
fs.writeFileSync(tmp, result.outputFiles[0].text);
const mod = await import(pathToFileURL(tmp).href + `?t=${Date.now()}`);
const { LINEUPS } = mod;
fs.unlinkSync(tmp);

// 直接重新打包 players 以便校验 id，而不是依赖临时文件。
const p = await build({
  entryPoints: [path.join(root, 'src/data/players.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  logLevel: 'silent',
});
fs.writeFileSync(tmp, p.outputFiles[0].text);
const playersMod = await import(pathToFileURL(tmp).href + `?t=${Date.now()}`);
fs.unlinkSync(tmp);
const PLAYERS = playersMod.PLAYERS;
const byId = new Map(PLAYERS.map((p) => [p.id, p]));

const errors = [];
const ids = new Set();
const categories = new Set(['worlds', 'msi', 'duo', 'theme']);
let totalMembers = 0;
const byCategory = { worlds: [], msi: [], duo: [], theme: [] };

for (const l of LINEUPS) {
  if (ids.has(l.id)) errors.push(`重复阵容 id: ${l.id}`);
  ids.add(l.id);
  if (!categories.has(l.category)) errors.push(`${l.id} 分类非法: ${l.category}`);
  if (!Array.isArray(l.requiredPlayers) || l.requiredPlayers.length < 2) errors.push(`${l.id} 缺少 requiredPlayers`);
  if (!(l.xp > 0)) errors.push(`${l.id} xp 非法`);
  const seen = new Set();
  for (const id of l.requiredPlayers) {
    if (seen.has(id)) errors.push(`${l.id} 重复选手: ${id}`);
    seen.add(id);
    if (!byId.has(id)) errors.push(`${l.id} 引用了不存在的选手: ${id}`);
    totalMembers++;
  }
  byCategory[l.category]?.push(l);
}

const skipCheck = ['sOAZ', 'Cyanide', 'Lamia', 'Toyz', 'Stanley', 'Lilballz', 'Bebe', 'Mistake', 'Piglet', 'PoohManDu', 'Dandy', 'Looper', 'Koro1', 'Wei', 'Cryin', 'Huni', 'Blank', 'Doran', 'Duro'];
const presentSkip = skipCheck.filter((name) => PLAYERS.some((p) => p.name.toLowerCase() === name.toLowerCase()));
console.log(`players: ${PLAYERS.length}`);
console.log(`lineups: ${LINEUPS.length}`);
console.log(`members: ${totalMembers}`);
for (const [cat, list] of Object.entries(byCategory)) {
  console.log(`${cat}: ${list.length}`);
}
if (errors.length) {
  console.error('ERRORS:');
  for (const e of errors) console.error(' - ' + e);
  process.exitCode = 1;
} else {
  console.log('OK: 所有羁绊引用的选手均存在，id/分类/xp 校验通过。');
}
if (presentSkip.length) console.log(`skip-list still present: ${presentSkip.join(', ')}`);
else console.log('skip-list: 全部不在当前卡池（S1/S2/S3/S4 完整阵容等按计划跳过）');
