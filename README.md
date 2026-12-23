# AI 热榜

这是一个面向授权用户的 AI 资讯看板。页面汇总五类内容：X 上的热门 AI 帖子、基础模型公司的官方动态、X 当日热门内容、LLM-RL 与 Web 开发方向的每日论文和博客推荐，以及 GitHub 每日与每周热门项目。

线上应用是私有应用，需要登录后才能访问：[https://ai-hot-posts.apps.grok.bot](https://ai-hot-posts.apps.grok.bot)。未登录时只会看到登录提示，不会展示榜单数据。

本仓库只保存应用源码和数据库迁移脚本，不包含线上数据库内容，也不包含任何密钥。

## 五个看板

首页登录成功后进入同一套仪表盘，通过顶部标签切换五个栏目。时间展示统一使用北京时间（UTC+8）。

### 1. 综合 AI / 大模型热榜

展示近 24 小时内检索到的大模型与泛 AI 热门帖子。X 搜索本身不能按点赞数直接排序，因此榜单只覆盖本次检索返回的候选集合，再经过去噪后按综合互动分排序，并不是 X 全站全量统计。

综合互动分公式为：

```text
综合分 = 点赞×1.0 + (转发 + 引用)×2.5 + 回复×1.5 + log10(浏览量 + 1)×40 + (浏览量 / 1000)×0.4
```

页面支持按综合热度、点赞、转发与引用、浏览量和发布时间排序，也可按官方、研究、泛 AI 分类筛选，并按摘要、原文、作者和话题搜索。综合榜会尽量保留高相关度的非官方研究、论文与方法帖。

去噪规则会过滤广告推广、抽奖引流、加密代币营销、AI 工具合集、零基础入门路线，以及与 AI 无关的内容。

### 2. 大模型厂商官方动态

按厂商汇总近 48 小时的官方账号动态。当前追踪 7 家：

- Claude / Anthropic：`@AnthropicAI`、`@claudeai`
- OpenAI：`@OpenAI`、`@OpenAIDevs`
- Gemini / Google DeepMind：`@GoogleDeepMind`、`@GeminiApp`、`@GoogleAI`
- DeepSeek：`@deepseek_ai`
- Moonshot / Kimi：`@Kimi_Moonshot`、`@MoonshotAI`
- 通义千问 Qwen：`@Alibaba_Qwen`
- GLM / 智谱：`@Zai_org`、`@Zhipu_AI`、`@ChatGLM`

统计窗口内没有新帖的厂商会自动跳过。每家厂商展示中文速览和高互动官方帖。

### 3. X 今日热门

展示 X 全站当日焦点事件和实时热搜词，范围不限于 AI。焦点事件包含中文标题、中文摘要、主题标签、更新时间和原文链接；热搜词包含排名、名称、帖子数量和地区。

### 4. 论文与博客

每日独立推送，页面标注为北京时间 11:00 更新。内容聚焦两个方向：

- `llm-rl`：大模型强化学习、奖励模型、推理与 Post-Training 等相关论文和研究博客
- `web-dev`：Web 开发方向的论文与工程博客

每条记录包含类型（论文或博客）、中英文标题、中文摘要、来源、链接和标签。论文还可以附带 Hugging Face Papers 的投票数和论文页链接。

### 5. GitHub 热门项目

独立展示 GitHub Trending 的每日榜和每周榜。每条记录包含仓库名、链接、Star 数、周期内新增 Star、主要语言和中文简介。该栏目不依赖 GitHub Token。

## 数据如何写入和保存

应用本身不直接抓取 X 或 GitHub。定时任务把整理好的快照推送到受身份鉴权保护的写入接口，服务端校验后写入 Postgres。三条写入通道彼此独立，互不覆盖：

| 通道 | 写入接口 | 数据表 | 保留策略 |
| --- | --- | --- | --- |
| 每小时 X 热帖、官方动态、X 今日热门 | `POST /api/ingest` | `ranking_snapshots` | 最近 48 期 |
| 每日论文与博客 | `POST /api/ingest/reading` | `reading_snapshots` | 最近 30 期 |
| GitHub 每日 / 每周热门项目 | `POST /api/ingest/github` | `github_snapshots` | 最近 30 期 |

`ranking_snapshots` 只把 `status = 'live'` 的最新一期当作当前榜单。页面读取时会同时带上论文博客和 GitHub 的最新快照。若某条通道还没有收到首次推送，对应栏目显示等待状态，不会填充模拟数据。

写入接口要求请求方是已登录用户，或持有该应用授权的 API Key。请求体上限为 512 KiB。服务端会校验字段、裁剪长度，并只接受允许的链接主机：

- X 相关链接：`x.com`、`twitter.com`
- Hugging Face 论文页：`huggingface.co/papers/...`
- GitHub 仓库链接：`https://github.com/<owner>/<repo>`

数据库结构由 `migrations/` 中的 SQL 维护：

- `001_create_snapshots.sql`：小时榜快照和刷新控制表
- `002_create_reading_snapshots.sql`：论文与博客快照
- `003_create_github_snapshots.sql`：GitHub 热门项目快照

线上环境通过 `DATABASE_URL` 连接 Postgres。该变量由运行环境注入，不要把连接串写进仓库。

## 本地开发

需要 Node.js 和 npm。

```bash
npm install
npm run dev
```

开发服务器默认监听 `http://127.0.0.1:3000`。

本地未设置 `DATABASE_URL` 时，应用使用内嵌的 PGlite，数据目录为 `.pglite/`，并在首次访问时自动执行 `migrations/` 中的脚本。`.pglite/` 已被忽略，不会进入版本库。

本地开发时，如果没有发布环境标记，页面会使用 `cursor/identity.dev.ts` 中的模拟访客，方便直接打开看板。这个模拟身份只用于本机开发；已发布应用始终要求真实登录。

其他常用命令：

```bash
npm run typecheck
npm run build
npm start
```

`npm run build` 会先构建 Next.js 应用；若当前环境提供了 `DATABASE_URL`，随后执行 `scripts/migrate.mjs` 应用尚未运行的迁移。

## API

除健康检查外，接口都要求通过应用身份鉴权。响应默认不缓存。

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| `GET` | `/api/health` | 返回服务存活状态和 60 分钟刷新周期 |
| `GET` | `/api/rankings` | 返回当前小时榜，并附带论文博客与 GitHub 最新快照 |
| `GET` | `/api/reading` | 返回最新一期论文与博客精选 |
| `GET` | `/api/github` | 返回最新一期 GitHub 每日 / 每周热门项目 |
| `POST` | `/api/refresh` | 重新从数据库读取最新持久化结果，不会重新抓取外部数据 |
| `POST` | `/api/ingest` | 写入一期小时榜快照，请求体可包含 `overallPosts`、`officialUpdates`、`xTodayNews`、`xTrendingTopics` |
| `POST` | `/api/ingest/reading` | 写入一期论文与博客快照，`items` 至少 1 条，最多 24 条 |
| `POST` | `/api/ingest/github` | 写入一期 GitHub 快照，`daily` 与 `weekly` 不能同时为空 |

页面会按小时榜的下次刷新时间自动重新拉取 `/api/rankings`。手动刷新按钮调用的是 `/api/refresh`，作用是加载数据库中已经写入的最新快照。

## 技术栈

- Next.js 15、React 19、TypeScript
- Tailwind CSS
- Postgres；本地开发可回退到 PGlite
- 发布配置见 `cursor-app.json`
