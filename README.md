# RiftGacha

> 撕开卡包，收集整个峡谷。一个开源的英雄联盟职业选手抽卡收藏游戏。

[![License: MIT](https://img.shields.io/badge/license-MIT-black.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646cff.svg)](https://vite.dev/)
[![No Backend](https://img.shields.io/badge/backend-none-1f6f43.svg)](#)

RiftGacha 是一个纯前端、无后端、无账号、无内购的粉丝向收集游戏。114 位来自 LCK、LPL、LEC、LCS、PCS、VCS 的职业选手，13 种卡包，12 套历史阵容羁绊，22 项成就；所有卡面均由程序生成，不使用任何官方图片素材。存档保存在浏览器 `localStorage`，也可以导出为 JSON 或分享码。

## 截图

<p align="center">
  <img src="docs/preview-desktop.png" width="720" alt="RiftGacha 桌面端首页">
</p>

<p align="center">
  <img src="docs/preview-mobile.png" width="260" alt="RiftGacha 移动端首页">
  &nbsp;&nbsp;
  <img src="docs/preview-reveal.png" width="420" alt="开包翻牌与结算界面">
</p>

## 特性

- **114 位选手**：N / R / SR / SSR / UR 五档稀有度，覆盖六个主要赛区与三个时代（LEGEND / GOLDEN / MODERN）。
- **13 种卡包**：赛区包、位置包、传奇包、全明星包与神话包；概率与保底公开。
- **12 套历史阵容**：ZOFGK、SKT 兄弟、仁川登峰、巴黎奇迹、雷克雅未克之夜、T1 血脉等，集齐自动发放金币与精粹。
- **22 项成就**：开包、收集、羁绊、等级、分享、音效等维度，解锁即发奖。
- **完整收集循环**：图鉴搜索/筛选/排序、重复卡分解、精粹定向合成、金币兑换精粹、每日补给。
- **开包体验**：3D 卡包、拖拽撕包、逐张翻牌、NEW 标记、稀有度光效、结算汇总。
- **本地优先**：localStorage 自动存档、存档码分享、JSON 导入导出、一键清档；没有任何网络请求。
- **响应式**：桌面三栏、平板与手机单栏布局，支持减少动态效果。
- **零运行时依赖**：TypeScript + 原生 DOM + WebAudio，构建后 JS 约 127 KB（gzip 约 40 KB）。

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

仓库内的 `pnpm-workspace.yaml` 与 `.npmrc` 固定了 `nodeLinker: hoisted`，用于规避 Windows 下 pnpm 符号链接导致的 Rollup 解析问题。若改用 npm / yarn，可删除这两个文件后重新安装。

## 构建与部署

```bash
pnpm build
```

将 `dist/` 部署到任意静态托管即可（GitHub Pages、Netlify、Vercel、Cloudflare Pages、Nginx）。Vite 的 `base` 已设为 `./`，因此可以部署在子路径下；路由使用 hash（`#/dex`），无需服务器重写规则。

## 玩法与概率

每次开包先按当前等级计算稀有度权重，再在对应池中抽取选手；重复卡会自动折算为精粹。

| 稀有度 | 基础权重 | 重复返还精粹 | 说明 |
| --- | ---: | ---: | --- |
| N | 35% | 2 | 初代选手 |
| R | 33% | 5 | 联赛主力 |
| SR | 15% | 15 | 明星选手 |
| SSR | 5% | 40 | 世界冠军 |
| UR | 1.5% | 120 | 峡谷神话 |

- 收藏家每升 1 级，高稀有度概率 +2%，最高 30 级（累计 +60%）。
- 40 抽内必出 UR（仅限 UR 概率大于 0 的卡池），出 UR 后计数清零。
- 价格 ≥ 700 金币的卡包保底至少 1 张 SR；神话召唤（5000 金币）必出 1 张 UR。
- 每日补给：300 金币 + 40 精粹，按本地日期每日一次。
- 金币 → 精粹：1000 → 120（5 连兑换 5000 → 600）。
- 定向合成：R 60 / SR 180 / SSR 600 / UR 2500 精粹。

所有数值都在 `src/data/meta.ts`、`src/data/packs.ts` 与 `src/core/engine.ts` 中，欢迎讨论平衡性。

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

- 数据整理自公开赛事资料，时间截至 **2024 赛季**。
- `ovr`、稀有度与六维均为社区向的娱乐性设计，不代表官方评价，也不构成对选手的客观评价。
- 卡面由 CSS 程序化生成，不包含战队 Logo、选手肖像或任何官方美术素材。

## 项目结构

```text
src/
├── core/
│   ├── engine.ts        # 抽卡、保底、合成、每日、成就/羁绊结算
│   ├── persistence.ts   # 存档、导入导出、分享码
│   └── sounds.ts        # WebAudio 合成音效
├── data/
│   ├── players.ts       # 114 位选手
│   ├── packs.ts         # 13 种卡包
│   ├── lineups.ts       # 12 套历史阵容
│   ├── achievements.ts  # 22 项成就
│   ├── meta.ts          # 稀有度/位置/赛区/战队与数值计算
│   └── types.ts
├── ui/
│   ├── card.ts          # 卡面与选手详情
│   ├── icons.ts         # 内联 SVG 图标
│   ├── reveal.ts        # 撕包与翻牌流程
│   └── shell.ts         # 侧栏、顶栏、弹层、Toast
├── views/               # 首页 / 图鉴 / 阵容 / 商店 / 战绩 / 设置
├── main.ts              # 路由与全局事件
└── styles.css           # 设计系统与响应式
```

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
