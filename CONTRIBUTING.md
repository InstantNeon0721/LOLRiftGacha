# 贡献指南

感谢愿意一起完善 RiftGacha。无论是补充选手、修正数据、增加阵容，还是改进卡面与交互，都欢迎提交 PR。

## 开发环境

- Node.js 20+
- pnpm 9+
- 浏览器：最新版 Chrome / Edge / Firefox / Safari

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm build
```

## 可以贡献什么

- **选手数据**：新增选手、修正战队/赛区/荣誉/英雄、调整定位与评分。
- **卡包与概率**：新的主题卡包、保底规则、价格与权重平衡。
- **历史阵容**：新的冠军阵容、羁绊命名与奖励。
- **成就**：新的收集/挑战目标与图标。
- **卡面与动效**：CSS 卡面、稀有度光效、开包流程。
- **工程与可访问性**：性能、键盘操作、减少动效、移动端适配、文档。

## 数据贡献

选手数据有两个入口：

- 批量名单：编辑根目录 `players.json`，运行 `node scripts/normalize-rarity.mjs` 重算稀有度，再运行 `node scripts/import-roster.mjs` 生成 `src/data/roster.generated.ts`；也可参考 `scripts/fetch-lol-players.py` 从 Leaguepedia 重新抓取（需要 Python requests）；
- 手工传奇：编辑 `src/data/players.ts` 中的 `LEGENDS`，用于补充原 JSON 缺失的知名选手；
- 传奇评语：编辑 `data/player_comments.json`（key 为选手 name），然后运行 `node scripts/apply-comments.mjs` 与 `node scripts/import-roster.mjs`；评语只应覆盖 UR 与 LPL SSR。

新增手工数据时请保持以下约束：

```ts
{
  id: 'player-id',        // 稳定、全小写、kebab-case，一旦发布不要改
  name: 'PlayerName',     // 展示名，通常为比赛 ID
  realName: '中文名',      // 可选，公开资料
  country: 'KR',          // ISO 3166-1 alpha-2
  region: 'LCK',          // LCK | LPL | LEC | LCS | PCS | VCS | CBLOL | LJL | OTHER
  role: 'MID',            // TOP | JUG | MID | ADC | SUP
  team: 'T1',             // 战队全名或简称；未知队名会自动生成缩写与队色
  era: 'LEGEND',          // LEGEND(S1-S7) | GOLDEN(S8-S12) | MODERN(S13+)
  rarity: 'UR',           // N | R | SR | SSR | UR
  ovr: 98,                // 46-99
  status: 'active',       // active | retired | coach | legend
  champs: ['阿兹尔', '乐芙兰', '瑞兹'],
  titles: ['S3 / S5 / S6 / S13 / S14 世界冠军'],
  tags: ['五冠王', '大魔王'],
  bio: '一句话生涯描述，仅 UR 需要',
  mods: { honor: 99, major: 99 } // 可选，覆盖六维中的某一项
}
```

规则：

0. 当前为**一人一卡**：`src/data/versions.ts` 为每位选手生成一个 `PlayerVersion`，`id = playerId`；不要手写重复卡。批量名单更新后，`players.ts` 会按姓名去重合并手工表与导入表。
1. **只使用公开赛事资料**，不添加未公开的个人信息、私生活或争议性内容。
2. `champs` 使用中文英雄名，2–4 个为宜，避免重复。
3. `titles` 写可核实的团队/个人荣誉，使用统一格式（如 `S8 世界冠军`、`MSI 2019 冠军`、`LCK ×10`）。
4. 稀有度必须符合 `src/data/rarity.ts`：UR 仅 S 赛冠军，SSR 仅无 S 冠的 MSI 冠军，其余按 OVR 60/57 分 SR/R/N；不要按 OVR 直接把选手改成 SSR/UR。
5. 常见战队可在 `src/data/meta.ts` 的 `TEAMS` 中补 `name/short/color`；未登记的完整队名会自动生成缩写与颜色，不影响使用。
6. 修改后运行 `pnpm typecheck && pnpm build`，并在浏览器中检查图鉴、详情与开包。

## 卡包 / 阵容 / 成就

- 卡包：`src/data/packs.ts`，`odds` 的键必须覆盖五种稀有度，`cards` 为单包张数；`guarantee` 为包内保底，`level` 为解锁等级，`source` 区分市场 / 工坊 / 等级 / 奖励。
- 阵容：`src/data/lineups.ts`，使用 `requiredPlayers`（选手 `id`）与 `category`（S赛冠军 / MSI冠军 / 经典搭档 / 主题羁绊）、`xp` 奖励；新增或修改后运行 `pnpm validate:lineups`，脚本会打包真实 `PLAYERS` 校验每个 id 是否在卡池、分类/xp/重复成员是否合法。
- 成就：`src/data/achievements.ts`，实现 `check(ctx)` 与可选的 `progress(ctx)`，奖励为金币 + 经验（铜 40 / 银 80 / 金 150），并补充 `AchievementCategory` 分类。

## 代码约定

- TypeScript 严格模式；不要引入 `any`，公共函数写清返回类型。
- 不新增运行时依赖；UI 使用原生 DOM、CSS 变量与现有 `.btn/.sheet/.pcard/.tag` 等类。
- 新增样式优先放进 `src/styles.css` 对应区块，颜色使用 `--ink/--gold/--red/--accent` 等变量。
- 界面以 480px 单列手机画布为基准，改动后请在 390px 与 480px 宽度下检查溢出与 Dock 遮挡。
- 交互要同时考虑键盘与触屏；动画需兼容 `reduce-motion`。
- 不要提交 `node_modules/`、`dist/`、`.shots/`、浏览器用户数据或本地存档。

## 提交 PR

1. Fork 并创建分支：`feat/xxx`、`fix/xxx`、`data/xxx`、`docs/xxx`。
2. 提交信息使用 `type(scope): summary`，例如 `data(players): add 2024 JDG roster`。
3. 确认 `pnpm typecheck` 与 `pnpm build` 通过。
4. 附上改动说明；数据类 PR 请给出来源链接，视觉类 PR 请附截图。
5. 保持 PR 聚焦，一个 PR 只做一件事。

## 免责声明

本项目为非商业粉丝作品，与 Riot Games 及任何俱乐部无隶属关系。请勿提交官方 Logo、选手肖像、付费素材或任何侵权内容。英雄联盟及相关名称、战队标识归 Riot Games 与各俱乐部所有。
