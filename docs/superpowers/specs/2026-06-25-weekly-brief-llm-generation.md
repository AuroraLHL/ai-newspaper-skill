# AI 周报全自动生成重构设计

## 概述

将 AI 周报生成从「Python 自动化聚合 + 模板渲染」重构为「Python 数据收集 + LLM 深度编辑生成 HTML」。目标效果参考 `newspaper_issue11_20260614_GUI-Agent周报.html`：单列阅读布局、紫色 Hero 头部、TL;DR 速览、按主题分节、中文深度编辑、影响分析框。

## 架构

```
sources/*.py → collect_weekly_items() → JSON
                                            ↓
                              Claude (in skill session)
                              → 读取 JSON
                              → 分析主题线索
                              → 生成 TL;DR + 分节内容 + 影响分析
                              → 直接输出完整 HTML
```

## 数据流

### Phase 1：数据收集（Python 脚本）

```bash
python3 scripts/generate_weekly_brief.py --json-only --end-date YYYY-MM-DD
```

输出 `briefs/YYYY-MM-DD-raw.json`：

```json
{
  "meta": {
    "start_date": "2026-06-19",
    "end_date": "2026-06-25",
    "topics": ["LLM RL", "Agent", "Foundation Model"],
    "scanned": 267,
    "kept": 105,
    "generated_at": "2026-06-25T19:30:15"
  },
  "news": [
    {
      "title": "...",
      "body": "...(完整原文)...",
      "date": "2026-06-19",
      "urls": ["..."],
      "source_name": "Latent.Space",
      "score": 26,
      "matched_topics": ["LLM RL", "Agent"],
      "reason": "匹配主题：..."
    }
  ],
  "papers": [...]
}
```

新闻和论文各 top 24（共 48 条），给 LLM 足够素材分析主题线索。

### Phase 2：LLM 分析与撰写（技能会话）

Claude 在 daily-briefing 技能会话中：

1. 读取 JSON 文件
2. 扫描所有条目标题和正文，识别 4-8 条「主题主线」
3. 按三步生成 HTML：
   - TL;DR 要点速览（6-10 条，编号列表）
   - 按主题分节，每节含引导语、深度展开条目、影响分析框
   - 附录简要列出不归属主题但有价值的条目

### Phase 3：输出

写入 `briefs/YYYY-MM-DD-weekly-brief.html`。

## 文件变更

### `scripts/generate_weekly_brief.py`

**保留：**
- 所有数据收集函数：`week_dates`, `read_topics`, `discover_sources`, `run_source`, `collect_weekly_items`, `normalize_item`, `score_item`, `make_summary`, `build_report`
- `write_report()` 简化为只写 JSON
- CLI 入口

**删除：**
- `render_html()` 及内联 CSS（~300 行）
- `render_html_card()`
- `render_markdown()`
- `render_markdown_item()`
- `render_links()`
- `_extract_domain()`
- `make_takeaways()`

**新增：**
- `--json-only` 模式：收集数据 → 评分排序 → 输出 JSON 文件

### `skills/daily-briefing/SKILL.md`

重写为三阶段工作流：收集 JSON → LLM 分析生成 HTML。

**内联完整 CSS 模板**（从参考 HTML 提取精简版）：

核心 CSS 变量：
- `--bg: #f5f6f8`, `--card: #ffffff`, `--ink: #1f2430`, `--muted: #6b7280`
- `--accent: #4f46e5`, `--accent-soft: #eef0ff`
- `--green: #0e9f6e`, `--green-soft: #e6f6ef`
- `--amber: #b45309`, `--amber-soft: #fdf2e0`
- `--maxw: 880px`

核心组件 CSS：
- `.hero`：紫色渐变头部（`#4f46e5 → #7c3aed → #9333ea`）
- `.tldr`：TL;DR 区域，编号圆点，虚线分隔
- `section`：白卡片，编号徽章标题
- `.item`：条目，`border-top` 分隔
- `.badge`：日期/标签药丸
- `.note`：绿色影响分析框 / `.note.warn`：琥珀色均衡视角框
- `.src-line`：来源链接行
- `footer .box`：备注与方法

**不包含：** `figure`/`img`（全自动不获取配图）。

### `tests/test_generate_weekly_brief.py`

**保留：** 数据收集和评分相关测试：
- `test_week_dates`
- `test_normalize_item`
- `test_build_report`

**删除：** HTML/Markdown 渲染相关测试：
- `test_render_markdown_and_html_include_links_and_sections`
- `test_render_links_shows_domain_names_and_truncates`
- `test_render_links_limits_visible_links`
- `test_extract_domain`
- `test_render_html_card_falls_back`
- `test_render_html_card_uses_chinese_fields`

## HTML 生成约束（写入技能提示）

1. max-width 880px，单列布局
2. Hero 头部：kicker 行 + h1 + 日期/来源药丸
3. TL;DR：5-8 条编号要点，每条含加粗关键词
4. 每 Section：编号徽章 + 标题 + 引导语 + items
5. 重要 item 展开 bullet points（2-5条）+ 影响分析框
6. 影响分析框用绿色（`.note`），均衡视角/风险用琥珀色（`.note.warn`）
7. 来源链接用域名简写，`·` 分隔
8. 不包含 `<img>` 或 `<figure>`
9. 中文为主，英文专有名词保留
10. 总计控制在 15K-30K 字符

## 不做的事

- 不引入外部字体/图标库/JS 框架
- 不修改数据源脚本
- 不修改评分算法
- 不修改缓存逻辑
- 不添加 API 调用（LLM 调用在技能会话中完成）
