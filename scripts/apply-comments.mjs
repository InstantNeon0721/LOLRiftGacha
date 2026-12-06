/**
 * 把 data/player_comments.json 的评语注入 players.json。
 * 评语以选手 name 为 key，只写入有评语的选手，其余选手不保留旧 comment。
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const comments = JSON.parse(fs.readFileSync(path.join(root, 'data/player_comments.json'), 'utf8'));
const playersFile = path.join(root, 'players.json');
const players = JSON.parse(fs.readFileSync(playersFile, 'utf8'));

let hit = 0;
for (const player of players) {
  const wantsComment = player.rarity === 'UR' || (player.rarity === 'SSR' && player.region === 'LPL');
  const comment = wantsComment ? comments[player.name] : undefined;
  if (comment) {
    player.comment = comment;
    hit += 1;
  } else {
    delete player.comment;
  }
}

fs.writeFileSync(playersFile, `${JSON.stringify(players, null, 2)}\n`, 'utf8');
console.log(`players.json: ${hit}/${players.length} 条写入评语（comments 共 ${Object.keys(comments).length} 条）`);
