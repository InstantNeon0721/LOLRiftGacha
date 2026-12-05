# RiftGacha

> 撕开卡包，收集整个峡谷。一个开源的英雄联盟职业选手抽卡收藏游戏。

[![License: MIT](https://img.shields.io/badge/license-MIT-black.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646cff.svg)](https://vite.dev/)
[![No Backend](https://img.shields.io/badge/backend-none-1f6f43.svg)](#)

RiftGacha 是一个**手机优先、纯前端、无后端、无账号、无内购**的粉丝向收集游戏。115 位来自 LCK、LPL、LEC、LCS、PCS、VCS 的职业选手，按生涯年份拆成 **939 张赛季卡**（每一年单独一张，按当年成就划分稀有度，数据截至 S16 总决赛），19 种卡包，12 套历史阵容，22 项成就；卡面、雷达图、卡包与音效全部由代码生成，不使用任何官方图片或音频素材。

存档保存在浏览器 `localStorage`，支持 gzip 压缩分享码与 JSON 文件导入导出；所有数值公开，没有概率付费墙。

## 截图

<p align="center">
  <img src="docs/preview-home.png" width="220" alt="RiftGacha 首页：卡包与撕包入口">
  &nbsp;
  <img src="docs/preview-dex.png" width="220" alt="RiftGacha 图鉴：三列全息选手卡与重复卡工坊">
  &nbsp;
  <img src="docs/preview-detail.png" width="220" alt="RiftGacha UR 选手全息卡与赛事战绩">
  <br>
  <img src="docs/preview-card.png" width="220" alt="RiftGacha 单张翻牌：卡面数据与六维雷达">
  &nbsp;
  <img src="docs/preview-levelup.png" width="220" alt="RiftGacha 升级弹层：等级与掉率变化">
  &nbsp;
  <img src="docs/preview-trophies.png" width="220" alt="RiftGacha 奖杯列表：成就与经验奖励">
</p>

## 特性

- **单列手机界面**：480px 纸感方格画布、2px 描边、硬阴影；桌面端居中展示，移动端全宽适配。
- **顶部状态栏**：邮件/更新日志（红点）、等级与 10 段经验、掉率详情、升级宝箱、金币/重复卡/收藏数、音效与设置。
- **双层 Dock**：上层为仅首页显示的卡包库存条，下层为常驻的主页 / 图鉴 / 奖杯 / 市场导航。
- **完整开包体验**：3D 卡包翻转看卡池掉率、按住右滑撕包（或直接撕开）、单张大卡逐张翻开、“下一张 / 收下全部”流程、NEW 标记、稀有度音效与结算面板；升级时弹出 **LEVEL UP** 面板，对照升级前后的五档掉率。
- **库存与十连**：卡包按库存管理，同种卡包 ≥10 时可十连开 ×10；库存耗尽时引导到市场补给。
- **五档稀有度**：N / R / SR / SSR / UR，基础概率公开；等级每级提升高稀有度权重，跨卡包共享 R/SR/SSR/UR 保底。
- **19 种卡包**：入门、稀有、等级限定、全球总决赛、五大赛区、五个位置、上古卷轴、全明星、神话召唤，以及工坊合成的精炼/紫晶/黄金包。
- **逐年版本卡**：同一位选手每年一张独立卡，按当年世界赛/MSI/联赛成绩与选手档次划分 N/R/SR/SSR/UR；详情页可用年份胶囊切换已拥有的赛季，未拥有的年份灰显。
- **选手卡**：全库编号、赛季年份、NEW、Wiki 外链、分享、收藏、OVR、星级、战队/赛区/位置/状态、六维雷达、球探标签、招牌英雄、全池排名与荣誉。
- **图鉴三视图**：已收录 / 已收藏 / 全库图鉴；三列全息小卡（UR 彩虹渐变）、搜索 + 赛区/位置/稀有度/系列/排序组合筛选；未拥有卡以 SCOUT DRAFT 卡背显示。
- **全息详情页**：大卡展示 OVR、星级、生涯三格数据、六维雷达（每项带稀有度徽章）、球探标签；“主要赛事前三战绩”浮层展示荣誉、简介与相关阵容。
- **重复卡工坊**：N×10 → 精炼补给包、R×10 → 稀有全明星包（保底 R）、SR×10 → 紫晶明星包（保底 SR）、SSR×5 → 黄金传奇包（保底 SSR）。
- **奖杯**：全部、快达成、收藏、阵容羁绊、选手全集、里程碑、欧非运气、彩蛋八类；成就与羁绊均奖励经验与金币。
- **市场**：周期补给倒计时、每 6 小时免费基础包×5、Lv.10 等级限定包、15 种卡包直购。
- **本地优先**：localStorage 自动存档、gzip + base64url 压缩分享码、JSON 导出/导入、一键清档；没有任何网络请求。
- **零运行时依赖**：TypeScript + 原生 DOM + WebAudio，构建后 JS 约 139 KB（gzip 约 45 KB），CSS 约 62 KB（gzip 约 13 KB）。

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
| SSR | 0.375% | 40 | 世界冠军 |
| UR | 0.025% | 120 | 峡谷神话 |

- 收藏家每升 1 级，高稀有度权重 +2%，最高 30 级（累计 +60%）。
- **跨卡包共享保底**：R 每 10 抽、SR 每 30 抽、SSR 每 100 抽、UR 每 300 抽；计数在全部卡包之间累计，出对应稀有度后清零。
- 卡包自带的保底优先于共享保底：稀有包保底 R，紫晶包 / 全球总决赛保底 SR，黄金包保底 SSR，神话召唤必出 UR，等级限定包保底 SSR。
- 初始资源：1200 金币、基础包×5、LPL 赛区包×2。
- 每日补给：300 金币（本地日期每日一次）。
- 市场免费补给：每 6 小时可领基础包×5。
- 升级宝箱：每升 1 级获得基础包×2 + 400 金币，可累积。
- 十连：任意卡包库存 ≥10 时，可一次开 10 包（按卡包张数展示全部结果）。

抽卡经验：N 10 / R 16 / SR 30 / SSR 60 / UR 120；升级所需经验为 `100 + 等级 × 60`。成就奖励额外经验（铜 40 / 银 80 / 金 150），阵容羁绊奖励 200 经验。

所有数值集中在 `src/data/packs.ts`、`src/data/meta.ts` 与 `src/core/engine.ts`，欢迎讨论平衡性。

## 数据说明

选手数据位于 `src/data/players.ts`，单条结构如下：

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
  ovr: 98,
  status: 'active',
  champs: ['阿兹尔', '乐芙兰', '瑞兹'],
  titles: ['S3 / S5 / S6 / S13 / S14 世界冠军', 'MSI 2016 / 2017 冠军'],
  tags: ['五冠王', '大魔王'],
  bio: '五冠加身的中路图腾，定义了中单这个位置的上限。',
  mods: { honor: 99, major: 99 }
}
```

- 数据整理自公开赛事资料，时间截至 **S16 总决赛（2026）**：BLG 3-1 GEN 夺冠，Knight 获决赛 FMVP。
- `src/data/versions.ts` 会为每位选手生成逐年赛季卡：现役到 2026，退役按生涯跨度收尾；稀有度优先看当年世界冠军/亚军、MSI 与联赛荣誉，无当年冠军时按选手档次给出 R/SR 下限。
- **已知限制**：早年战队字段暂用选手的生涯代表战队，尚未逐年补全转会；2026 阵容按 BLG 冠军、GEN 亚军、T1 四强处理，社区可继续修正。
- `ovr`、稀有度与六维均为社区向的娱乐性设计，不代表官方评价，也不构成对选手的客观评价。
- 卡面由 CSS / SVG 程序化生成，不包含战队 Logo、选手肖像或任何官方美术素材。

## 项目结构

```text
src/
├── core/
│   ├── engine.ts        # 库存、抽卡、共享保底、工坊、成就/羁绊、市场
│   ├── persistence.ts   # v3 存档、v2 迁移、gzip 分享码、JSON 导入导出
│   └── sounds.ts        # WebAudio 合成音效
├── data/
│   ├── players.ts       # 115 位选手
│   ├── versions.ts      # 逐年赛季卡生成、版本编号、S16 结果
│   ├── packs.ts         # 19 种卡包与工坊配方
│   ├── lineups.ts       # 12 套历史阵容
│   ├── achievements.ts  # 22 项成就与分类
│   ├── meta.ts          # 稀有度/位置/赛区/战队与数值计算
│   └── types.ts
├── ui/
│   ├── card.ts          # 选手卡、SCOUT DRAFT 卡背、雷达图、详情
│   ├── icons.ts         # 内联 SVG 图标
│   ├── panels.ts        # 设置 / 公告 / 掉率浮层
│   ├── reveal.ts        # 撕包、翻牌与结算
│   └── shell.ts         # 手机外框、顶栏、Dock、Toast
├── views/               # 首页 / 图鉴 / 奖杯 / 市场
├── main.ts              # hash 路由与全局事件
└── styles.css           # 480px 纸感设计系统
```

## 存档与隐私

- 存档键：`riftgacha:save:v3`，只保存在当前浏览器；旧 v2/v1 存档会在首次启动时自动迁移，原收藏按选手最新赛季版本保留。
- 设置中可以生成 `gz.` 前缀的压缩分享码；导入时会校验结构并迁移旧版 `pity` 字段。
- 导出 JSON 可用于备份；清空存档不可撤销。
- 本项目不收集任何遥测、账号或支付信息。

## 贡献

欢迎补充选手、修正数据、增加阵容或改进卡面。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

```bash
pnpm install
pnpm typecheck
pnpm build
```

## 免责声明

RiftGacha 是非商业粉丝项目，与 Riot Games 及任何战队、俱乐部无隶属或合作关系。英雄联盟（League of Legends）及相关名称、战队名称与标识归 Riot Games 与各俱乐部所有。本项目不包含官方图片、Logo 或选手肖像；选手姓名与公开赛事成绩仅用于事实性记录。若权利方认为内容不妥，请开 issue 联系，我们会及时调整或移除。

## License

[MIT](LICENSE) © 2026 RiftGacha contributors
