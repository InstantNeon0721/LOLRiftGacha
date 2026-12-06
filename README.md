# RiftGacha

> 撕开卡包，收集整个峡谷。一个开源的英雄联盟职业选手抽卡收藏游戏。

[![License: MIT](https://img.shields.io/badge/license-MIT-black.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646cff.svg)](https://vite.dev/)
[![No Backend](https://img.shields.io/badge/backend-none-1f6f43.svg)](#)

RiftGacha 是一个**手机优先、纯前端、无后端、无账号、无内购**的粉丝向收集游戏。当前收录 **2372 位职业选手**，一人一张卡，19 种卡包、40 套历史阵容、22 项成就；卡面、雷达图、卡包与音效全部由代码生成，不使用任何官方图片或音频素材。

**在线试玩：<https://instantneon0721.github.io/LOLRiftGacha/>**

选手数据以根目录的 `players.json`（2272 条公开名单）为基础，并保留 115 位手工整理的传奇选手作为补充（Faker、T1 等不在原 JSON 中的选手由手工表提供）。数据截止 **S16 总决赛（2026）**：BLG 3-1 GEN 夺冠，Knight 获决赛 FMVP。

存档保存在浏览器 `localStorage`，支持 gzip 压缩分享码与 JSON 文件导入导出；所有数值公开，没有概率付费墙。

## 截图

<p align="center">
  <img src="docs/preview-home.png" width="220" alt="RiftGacha 首页：卡包与撕包入口">
  &nbsp;
  <img src="docs/preview-dex.png" width="220" alt="RiftGacha 图鉴：三列全息选手卡">
  &nbsp;
  <img src="docs/preview-detail.png" width="220" alt="RiftGacha 选手全息卡与赛事战绩">
  <br>
  <img src="docs/preview-card.png" width="220" alt="RiftGacha 单张翻牌：卡面数据与六维雷达">
  &nbsp;
  <img src="docs/preview-levelup.png" width="220" alt="RiftGacha 升级弹层：等级与掉率变化">
  &nbsp;
  <img src="docs/preview-trophies.png" width="220" alt="RiftGacha 阵容羁绊：分类、进度与已拥有/缺少选手">
</p>

## 特性

- **单列手机界面**：480px 纸感方格画布、2px 描边、硬阴影；桌面端居中展示，移动端全宽适配。
- **顶部状态栏**：邮件/更新日志（红点）、等级与 10 段经验、掉率详情、升级宝箱、金币/重复卡/收藏数、音效与设置。
- **双层 Dock**：上层为仅首页显示的卡包库存条，下层为常驻的主页 / 图鉴 / 奖杯 / 市场导航。
- **完整开包体验**：3D 卡包翻转看卡池掉率、按住右滑撕包（或直接撕开）、单张大卡逐张翻开、“下一张 / 收下全部”流程、NEW 标记、稀有度音效与结算面板；升级时弹出 **LEVEL UP** 面板，对照升级前后的五档掉率。
- **开包仪式感**：撕拉进度满格后，顶部虚线撕条错位飞出、包体蓄力震动、暖色光爆与金屑迸发（约 400–700ms）再切入翻牌；SSR / UR 出卡触发金色 / 虹彩边缘光、旋转光束与星屑，十连可用“全部收下”跳过翻牌。
- **收藏级卡面**：UR 卡带全息镭射扫光、动态渐变描边与呼吸光晕，详情大卡支持指针/触控 3D 倾斜反光；SSR 卡带鎏金扫光、金色描边与星级微光，图鉴缩略卡同步；所有流光层 `pointer-events: none`，不遮挡文字。
- **库存与十连**：卡包按库存管理，同种卡包 ≥10 时可十连开 ×10；库存耗尽时引导到市场补给。
- **五档稀有度**：N / R / SR / SSR / UR，基础概率公开；等级每级提升高稀有度权重，跨卡包共享 R/SR/SSR/UR 保底。
- **19 种卡包**：入门、稀有、等级限定、全球总决赛、五大赛区、五个位置、上古卷轴、全明星、神话召唤，以及工坊合成的精炼/紫晶/黄金包。
- **全量选手名单**：2272 条 `players.json` 记录 + 115 位手工传奇，按姓名去重合并为 2372 位选手；覆盖 LCK / LPL / LEC / LCS / PCS / VCS / CBLOL / LJL 等赛区，含大量高校、次级与半职业选手。
- **选手卡**：全库编号、NEW、Wiki 外链、分享、收藏、OVR、星级、战队/赛区/位置/状态、六维雷达、球探标签、招牌英雄、全池排名与荣誉。
- **图鉴三视图**：已收录 / 已收藏 / 全库图鉴；三列全息小卡（UR 彩虹渐变）、搜索 + 赛区/位置/稀有度/系列/年份/排序组合筛选；未拥有卡以 SCOUT DRAFT 卡背显示。
- **全息详情页**：大卡展示 OVR、星级、生涯三格数据、六维雷达（每项带稀有度徽章）、球探标签；“主要赛事前三战绩”浮层展示荣誉、简介与相关阵容。
- **传奇评语**：51 位 UR 与 11 位 LPL 赛区 SSR 拥有独立球探评语，展示在开包卡面与图鉴详情；其余选手不渲染评语区块，不留空白占位。
- **重复卡工坊**：N×10 → 精炼补给包、R×10 → 稀有全明星包（保底 R）、SR×10 → 紫晶明星包（保底 SR）、SSR×5 → 黄金传奇包（保底 SSR）。
- **奖杯与阵容羁绊**：全部 / 快达成 / 已达成 / 未达成 / 阵容羁绊筛选；40 套羁绊覆盖 S 赛冠军、MSI 冠军、经典搭档与跨队主题，卡片展示 `3 / 5` 进度、已拥有高亮与缺少选手灰显；激活羁绊奖励金币、精粹与 200–500 经验。
- **市场**：周期补给倒计时、每 6 小时免费基础包×5、Lv.10 等级限定包、15 种卡包直购。
- **本地优先**：localStorage 自动存档、gzip + base64url 压缩分享码、JSON 导出/导入、一键清档；没有任何网络请求。
- **零运行时依赖**：TypeScript + 原生 DOM + WebAudio；构建后 JS 约 1.02 MB（gzip 约 157 KB），CSS 约 62 KB（gzip 约 13 KB）。全量名单不再拆分加载。

## 快速开始

需要 Node.js 20+ 与 pnpm 9+。

```bash
pnpm install
pnpm dev          # http://127.0.0.1:5173
```

其他命令：

```bash
pnpm typecheck    # TypeScript 严格模式检查
pnpm build        # 类型检查 + 构建到 dist/
pnpm preview      # 本地预览构建产物
node scripts/import-roster.mjs   # 更新 players.json 后重新生成名单
```

仓库内的 `pnpm-workspace.yaml` 与 `.npmrc` 固定了 `nodeLinker: hoisted`，用于规避 Windows 下 pnpm 符号链接导致的 Rollup 解析问题；若改用 npm / yarn，可删除这两个文件后重新安装。

## 构建与部署

```bash
pnpm build
```

将 `dist/` 部署到任意静态托管即可（GitHub Pages、Netlify、Vercel、Cloudflare Pages、Nginx）。Vite 的 `base` 已设为 `./`，可部署在子路径下；路由使用 hash（`#/dex`、`#/trophies`、`#/market`），无需服务器重写规则。

## 玩法与概率

每次开包按当前等级计算稀有度权重，再在卡包指定池中抽取选手；重复卡自动折算为精粹。

| 稀有度 | 基础概率 | 重复返还精粹 | 说明 |
| --- | ---: | ---: | --- |
| N | 78% | 2 | 初代选手 |
| R | 19% | 5 | 联赛主力 |
| SR | 2.6% | 15 | 明星选手 |
| SSR | 0.375% | 40 | MSI 冠军（无 S 冠） |
| UR | 0.025% | 120 | S 赛冠军 |

- 收藏家每升 1 级，高稀有度权重 +2%，最高 30 级（累计 +60%）。
- **跨卡包共享保底**：R 每 10 抽、SR 每 30 抽、SSR 每 100 抽、UR 每 300 抽；计数在全部卡包之间累计，出对应稀有度后清零。
- 卡包自带的保底优先于共享保底：稀有包保底 R，紫晶包 / 全球总决赛保底 SR，黄金包保底 SSR，神话召唤必出 UR，等级限定包保底 SSR。
- 初始资源：1200 金币、基础包×5、LPL 赛区包×2。
- 每日补给：300 金币（本地日期每日一次）。
- 市场免费补给：每 6 小时可领基础包×5。
- 升级宝箱：每升 1 级获得基础包×2 + 400 金币，可累积。
- 十连：任意卡包库存 ≥10 时，可一次开 10 包（按卡包张数展示全部结果）。

### 选手稀有度怎么判定

稀有度不再按 OVR 分位线硬切，而是先看正赛国际荣誉，再按 OVR 分档（`src/data/rarity.ts`）：

1. **UR**：拥有 S 赛 / 全球总决赛正赛冠军；
2. **SSR**：没有 S 冠，但拥有 MSI 正赛冠军；
3. **SR / R / N**：既无 S 冠也无 MSI 冠，按 OVR `≥60 / ≥57 / 其余` 划分。

入围赛、预选赛、Play-In、Qualifier、亚军、四强、舞台/参赛等字样都会被排除，不会被误判成冠军。因此普通选手即使 OVR 很高，也不会进入 SSR/UR；当前 2372 位选手中 UR 51、SSR 22、SR 297、R 794、N 1208。

抽卡经验：N 10 / R 16 / SR 30 / SSR 60 / UR 120；升级所需经验为 `100 + 等级 × 60`。成就奖励额外经验（铜 40 / 银 80 / 金 150）；阵容羁绊按规模奖励 200–500 经验，S 赛冠军五人组为 400，主题殿堂为 500。

所有数值集中在 `src/data/packs.ts`、`src/data/meta.ts` 与 `src/core/engine.ts`，欢迎讨论平衡性。

## 数据说明

根目录 `players.json` 是原始公开名单；`scripts/import-roster.mjs` 会把它清洗为 `src/data/roster.generated.ts`：

- 国家全名 → ISO 代码，`现役/退役` → `active/retired`；
- 稳定 id：`g-<slug>`，同名胜追加序号；
- 原始数据没有年份/转会字段，因此卡面年份用「最近荣誉年份」展示，现役无荣誉记为 2026，退役无荣誉记为 2024；
- `src/data/players.ts` 合并手工 115 位传奇与导入名单，按姓名去重（手工卡优先），并按 OVR 排序；
- `src/data/versions.ts` 保留 `PlayerVersion` 适配层：当前一位选手只生成一张卡（`id = playerId`），抽卡/图鉴/收藏/详情仍按 `versionId` 工作；
- `src/data/rarity.ts` 统一按荣誉重算稀有度，`src/data/s16.ts` 只给已知 2026 阵容补 S16 名次；`scripts/rarity.mjs` 是同一规则的数据脚本版本；
- `scripts/normalize-rarity.mjs` 会重算并写回根目录 `players.json`；`scripts/fetch-lol-players.py` 重新抓取时也会用同一套正赛冠军正则。当前五档：UR 51 / SSR 22 / SR 297 / R 794 / N 1208。抽样：Faker、Knight、Canyon = UR；Uzi、Chovy、Caps = SSR；Bjergsen = SR；
- `data/player_comments.json` 是独立评语配置（按选手 name 索引，62 条，覆盖 100% 的 UR 与 LPL SSR）；`scripts/apply-comments.mjs` 把评语注入 `players.json`，`import-roster.mjs` 与 `fetch-lol-players.py` 重新生成数据时也会自动回填，不会被抓取覆盖。

手工选手单条结构：

```ts
{
  id: 'faker',
  name: 'Faker',
  realName: '李相赫',
  country: 'KR',
  region: 'LCK',
  role: 'MID',
  team: 'T1',
  era: 'LEGEND',
  rarity: 'UR',
  ovr: 99,
  status: 'active',
  champs: ['阿兹尔', '乐芙兰', '瑞兹'],
  titles: ['S3 / S5 / S6 / S13 / S14 世界冠军', 'MSI 2016 / 2017 冠军'],
  tags: ['五冠王', '大魔王'],
  bio: '五冠加身的中路图腾，定义了中单这个位置的上限。',
  mods: { honor: 99, major: 99 }
}
```

- 数据截至 **S16 总决赛（2026）**：BLG 3-1 GEN 夺冠，Knight 获决赛 FMVP。
- `players.json` 不含 Faker、T1、Zeus、Rookie、Uzi 等传奇选手，因此保留了手工表；同名选手以手工表为准。原 JSON 中另有 94 个重名条目，按 `-2/-3` 后缀保留为独立卡。
- 战队字段为公开名单中的当前/代表战队；对不常见队名，卡面使用自动缩写（如 `Fukuoka SoftBank HAWKS gaming` → `FSHG`），完整队名可在数据源查看。
- `ovr`、稀有度与六维均为社区向的娱乐性设计，不代表官方评价，也不构成对选手的客观评价。
- 卡面由 CSS / SVG 程序化生成，不包含战队 Logo、选手肖像或任何官方美术素材。

## 项目结构

```text
players.json                    # 原始名单（2272 条）
scripts/fetch-lol-players.py    # 可选的 Leaguepedia 抓取脚本（需 requests）
scripts/import-roster.mjs       # JSON -> src/data/roster.generated.ts
src/
├── core/
│   ├── engine.ts            # 库存、抽卡、共享保底、工坊、成就/羁绊、市场
│   ├── persistence.ts       # v3 存档、旧 id 迁移、gzip 分享码、JSON 导入导出
│   └── sounds.ts            # WebAudio 合成音效
├── data/
│   ├── players.ts           # 手工传奇 + 导入名单合并
│   ├── roster.generated.ts  # 自动生成，勿手改
│   ├── versions.ts          # PlayerVersion 适配层、编号、排序
│   ├── packs.ts             # 19 种卡包与工坊配方
│   ├── lineups.ts           # 40 套历史阵容与羁绊分类
│   ├── achievements.ts      # 22 项成就与分类
│   ├── meta.ts              # 稀有度/位置/赛区/战队与数值计算
│   └── types.ts
├── ui/
│   ├── card.ts              # 选手卡、SCOUT DRAFT 卡背、雷达图、详情
│   ├── icons.ts             # 内联 SVG 图标
│   ├── panels.ts            # 设置 / 公告 / 掉率浮层
│   ├── reveal.ts            # 撕包、翻牌与结算
│   └── shell.ts             # 手机外框、顶栏、Dock、Toast
├── views/                   # 首页 / 图鉴 / 奖杯 / 市场
├── main.ts                  # hash 路由与全局事件
└── styles.css               # 480px 纸感设计系统
```

## 存档与隐私

- 存档键：`riftgacha:save:v3`，只保存在当前浏览器；旧 v2/v1 存档会在首次启动时自动迁移，旧 `playerId-year` 收藏会映射到该选手当前卡。
- 设置中可以生成 `gz.` 前缀的压缩分享码；导入时会校验结构并迁移旧版 `pity` 字段。
- 导出 JSON 可用于备份；清空存档不可撤销。
- 本项目不收集任何遥测、账号或支付信息。

## 贡献

欢迎补充选手、修正数据、增加阵容或改进卡面。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

更新名单流程：

```bash
# 编辑 players.json 后
node scripts/import-roster.mjs
pnpm typecheck
pnpm build
```

## 免责声明

RiftGacha 是非商业粉丝项目，与 Riot Games 及任何战队、俱乐部无隶属或合作关系。英雄联盟（League of Legends）及相关名称、战队名称与标识归 Riot Games 与各俱乐部所有。本项目不包含官方图片、Logo 或选手肖像；选手姓名与公开赛事成绩仅用于事实性记录。若权利方认为内容不妥，请开 issue 联系，我们会及时调整或移除。

## License

[MIT](LICENSE) © 2026 RiftGacha contributors
