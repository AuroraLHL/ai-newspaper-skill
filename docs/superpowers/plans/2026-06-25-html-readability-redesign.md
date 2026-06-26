# HTML Readability Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor `render_html()` and related functions in `generate_weekly_brief.py` to produce warm-paper-style, Chinese-friendly, collapsible-card layouts.

**Architecture:** Single-file CSS-in-Python approach unchanged. All HTML/CSS lives in `render_html()`. New card structure uses `<details>/<summary>` for collapse/expand. `render_links()` enhanced to show domain names. Data model extended with optional `takeaway_zh`/`summary_zh` fields with English fallback.

**Tech Stack:** Python 3.10+, zero external dependencies, pure CSS (no JS frameworks)

---

## File Map

| File | Role | Change |
|------|------|--------|
| `scripts/generate_weekly_brief.py` | Core rendering, all CSS + HTML | Major refactor of `render_html()`, `render_html_card()`, `render_links()` |
| `tests/test_generate_weekly_brief.py` | Unit tests | Update assertions for new HTML output |
| `skills/daily-briefing/SKILL.md` | LLM instruction for Chinese summaries | Add summary generation step |

---

### Task 1: Update CSS (color system, typography, spacing)

**Files:**
- Modify: `scripts/generate_weekly_brief.py` — the `render_html()` function, specifically the `<style>` block (lines 337-583)

- [ ] **Step 1: Replace all CSS variables with warm paper palette**

In `render_html()`, replace the `:root` block (lines 337-349):

```css
:root {{
  --bg: #f5f0e8;
  --panel: #fefcf9;
  --panel-soft: #f8f3ea;
  --ink: #2c2416;
  --muted: #8b7355;
  --line: #d4c9b8;
  --strong-line: #b8a890;
  --accent: #8b4513;
  --paper: #5a4a2f;
  --news: #c4552a;
  --shadow: 0 18px 42px rgba(44, 36, 22, 0.06);
}}
```

- [ ] **Step 2: Update body and base typography**

Replace body style (lines 351-357):

```css
body {{
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  line-height: 1.7;
  -webkit-font-smoothing: antialiased;
}}
main {{
  max-width: 1180px;
  margin: 0 auto;
  padding: 40px 24px 72px;
}}
```

- [ ] **Step 3: Update h1, h2, h3 with new sizes and decoration**

Replace h1 (lines 377-381):

```css
h1 {{
  margin: 0;
  font-size: 42px;
  line-height: 1.15;
  font-weight: 700;
  letter-spacing: 0;
}}
```

Replace h2 and .section-head (lines 441-459):

```css
h2 {{
  font-size: 22px;
  line-height: 1.3;
  margin: 0;
  padding-left: 14px;
  border-left: 4px solid var(--accent);
  letter-spacing: 0;
}}
.section-head {{
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid var(--line);
  padding-bottom: 14px;
  margin-bottom: 20px;
}}
```

Replace article h3 (lines 511-515):

```css
article h3 {{
  font-size: 17px;
  line-height: 1.5;
  font-weight: 600;
  margin: 10px 0 8px;
  letter-spacing: 0;
}}
```

- [ ] **Step 4: Update card and spacing styles**

Replace article padding (line 508):

```css
article {{
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 24px;
  box-shadow: var(--shadow);
}}
```

Replace `.grid` gap (lines 496-503):

```css
.grid {{
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}}
.grid article:first-child {{
  grid-column: span 2;
}}
```

Replace section margin (line 438):

```css
section {{
  margin-top: 48px;
}}
```

- [ ] **Step 5: Update masthead colors**

Replace `.masthead` (lines 363-370):

```css
.masthead {{
  background: var(--panel);
  border: 1px solid var(--line);
  border-top: 5px solid var(--accent);
  border-radius: 8px;
  box-shadow: var(--shadow);
  padding: 30px;
}}
```

Replace `.masthead .topics span` (lines 433-437):

```css
.masthead .topics span {{
  background: #fdf2e9;
  border-color: #e8c9a0;
  color: #6b3410;
}}
```

- [ ] **Step 6: Update tag, summary, reason, meta colors**

Replace `.topics span, .tag` (lines 425-432):

```css
.topics span, .tag {{
  border: 1px solid var(--line);
  border-radius: 999px;
  background: #fdf9f4;
  color: #5a4a2f;
  font-size: 12px;
  padding: 4px 10px;
}}
```

Replace `.summary` (lines 536-538):

```css
.summary {{
  margin: 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.75;
}}
```

Replace `.reason` (lines 540-551):

```css
.reason {{
  margin: 14px 0 0;
  padding: 10px 14px;
  background: #fef9f2;
  border: 1px solid #e8d5b0;
  border-radius: 8px;
  color: #6b4a1e;
  font-size: 13px;
}}
.reason.paper {{
  background: #f6f4ef;
  border-color: #d4c9b8;
  color: #3d3423;
}}
```

Replace `.card-top` rank and type (lines 517-534):

```css
.card-top {{
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  color: var(--muted);
}}
.rank {{
  color: var(--accent);
  font-weight: 700;
  font-size: 13px;
}}
.type {{
  color: var(--news);
  font-size: 12px;
  font-weight: 600;
}}
.type.paper {{
  color: var(--paper);
}}
```

- [ ] **Step 7: Update link styles**

Replace `a` (lines 559-566):

```css
a {{
  color: var(--accent);
  font-weight: 500;
  font-size: 13px;
  text-decoration: underline;
  text-underline-offset: 2px;
}}
a:hover {{
  text-decoration: none;
}}
```

- [ ] **Step 8: Update footer**

Replace `.footer` (lines 567-572):

```css
.footer {{
  margin-top: 48px;
  border-top: 1px solid var(--line);
  padding-top: 20px;
  color: var(--muted);
  font-size: 13px;
}}
```

- [ ] **Step 9: Update responsive breakpoint**

Replace the `@media` block (lines 574-583):

```css
@media (max-width: 820px) {{
  main {{ padding: 18px 14px 48px; }}
  .masthead {{ padding: 22px; }}
  .masthead-grid, .grid {{ grid-template-columns: 1fr; }}
  .grid article:first-child {{ grid-column: auto; }}
  h1 {{ font-size: 34px; }}
  .stats {{ min-width: 0; }}
  .section-head {{ align-items: start; flex-direction: column; }}
  .takeaways {{ grid-template-columns: 1fr; }}
}}
```

- [ ] **Step 10: Run tests to verify no regressions**

```bash
python3 -m pytest tests/test_generate_weekly_brief.py -v
```

Expected: Some tests may fail due to changed HTML structure — this is expected and will be fixed in Task 6.

---

### Task 2: Update `render_links()` to show domain names

**Files:**
- Modify: `scripts/generate_weekly_brief.py` — `render_links()` function (lines 266-281)

- [ ] **Step 1: Add domain extraction helper**

Add a new function right before `render_links()`:

```python
def _extract_domain(url: str) -> str:
    """Extract a short display domain from a URL."""
    from urllib.parse import urlparse
    parsed = urlparse(url)
    domain = parsed.netloc or parsed.path.split("/")[0]
    # Remove www. prefix
    if domain.startswith("www."):
        domain = domain[4:]
    # Truncate long domains
    if len(domain) > 28:
        domain = domain[:25] + "..."
    return domain
```

- [ ] **Step 2: Rewrite `render_links()` with domain display**

Replace the existing `render_links()` function:

```python
def render_links(urls: list[str], html_mode: bool = False, limit: int = 5) -> str:
    """Render source links with domain names."""
    visible = urls[:limit]
    remaining = len(urls) - len(visible)
    if html_mode:
        parts = []
        for idx, url in enumerate(visible):
            domain = _extract_domain(url)
            parts.append(
                f'<a href="{html.escape(url)}" target="_blank" rel="noreferrer">{html.escape(domain)}</a>'
            )
        if remaining > 0:
            parts.append(
                f'<span class="meta">+ 查看全部 {len(urls)} 个链接</span>'
            )
        return ' <span class="link-sep">·</span> '.join(parts)
    # Markdown mode
    parts = []
    for idx, url in enumerate(visible):
        domain = _extract_domain(url)
        parts.append(f"[{domain}]({url})")
    if remaining > 0:
        parts.append(f"+ 查看全部 {len(urls)} 个链接")
    return " · ".join(parts)
```

- [ ] **Step 3: Add link separator CSS**

In the `<style>` block, add:

```css
.link-sep {{
  color: var(--line);
  margin: 0 4px;
}}
```

- [ ] **Step 4: Run tests to verify**

```bash
python3 -m pytest tests/test_generate_weekly_brief.py -v
```

Expected: Tests checking link output will fail — will be updated in Task 6.

---

### Task 3: Update `build_report()` to pass through Chinese fields

**Files:**
- Modify: `scripts/generate_weekly_brief.py` — `build_report()` function (lines 204-243)

- [ ] **Step 1: Update `build_report()` to carry optional Chinese fields**

In `build_report()`, update the `enriched` dict to pass through optional Chinese fields:

```python
enriched = {
    **item,
    "score": score,
    "matched_topics": matched_topics,
    "reason": reason,
    "summary": make_summary(item),
    # Pass through Chinese summaries if provided by LLM layer
    "takeaway_zh": item.get("takeaway_zh", ""),
    "summary_zh": item.get("summary_zh", ""),
}
```

- [ ] **Step 2: No other changes needed in this task**

The existing `normalize_item()` call in `build_report` already passes through fields from the items dict. The Chinese fields simply flow through.

---

### Task 4: Update `render_html_card()` with details/summary

**Files:**
- Modify: `scripts/generate_weekly_brief.py` — `render_html_card()` function (lines 630-648)

- [ ] **Step 1: Add collapsed summary CSS**

In the `<style>` block, add:

```css
.takeaway-zh {{
  font-size: 15px;
  line-height: 1.6;
  color: var(--muted);
  font-style: italic;
  margin: 6px 0 0;
}}
.card-details {{
  margin-top: 14px;
  border-top: 1px solid var(--line);
  padding-top: 14px;
}}
.card-details summary {{
  cursor: pointer;
  list-style: none;
  color: var(--accent);
  font-size: 13px;
  font-weight: 600;
  padding: 0;
  user-select: none;
}}
.card-details summary::-webkit-details-marker {{
  display: none;
}}
.card-details summary::before {{
  content: "▶ ";
  font-size: 10px;
}}
.card-details[open] summary::before {{
  content: "▼ ";
}}
.card-details[open] summary {{
  margin-bottom: 14px;
}}
.expanded-summary {{
  font-size: 15px;
  line-height: 1.75;
  color: var(--muted);
  margin: 0 0 14px;
}}
```

- [ ] **Step 2: Rewrite `render_html_card()`**

Replace the function:

```python
def render_html_card(item: dict, index: int) -> str:
    """Render one report item as a collapsible HTML card."""
    item_type = html.escape(item["item_type"])
    type_label = "论文" if item["item_type"] == "paper" else "新闻"
    reason_class = "reason paper" if item["item_type"] == "paper" else "reason"
    tags = " ".join(
        f'<span class="tag">{html.escape(topic)}</span>' for topic in item["matched_topics"]
    )

    # Chinese takeaway (preferred) or fall back to English reason snippet
    takeaway_zh = item.get("takeaway_zh", "")
    if not takeaway_zh:
        # Fallback: use first sentence of reason
        takeaway_zh = item.get("reason", "").split("；")[0]

    # Chinese summary (preferred) or fall back to English summary
    summary_zh = item.get("summary_zh", "")
    if not summary_zh:
        summary_zh = html.escape(item.get("summary", ""))

    links_html = render_links(item["urls"], html_mode=True)

    return f"""<article>
  <div class="card-top">
    <span class="type {item_type}">{type_label} · {html.escape(item['date'])}</span>
    <span class="rank">#{index:02d}</span>
  </div>
  <h3>{html.escape(item['title'])}</h3>
  <p class="takeaway-zh">{html.escape(takeaway_zh)}</p>
  <details class="card-details">
    <summary>展开详情</summary>
    <p class="expanded-summary">{summary_zh}</p>
    <p class="{reason_class}"><strong>为什么值得关注：</strong>{html.escape(item['reason'])}</p>
    <div class="topics">{tags}</div>
    <div class="links">{links_html}</div>
  </details>
</article>"""
```

- [ ] **Step 3: Remove score display from card top**

Score is now internal; the rank `#01` already conveys ordering. If users want scores, they're in the expanded reason section.

---

### Task 5: Update `render_html()` for new layout

**Files:**
- Modify: `scripts/generate_weekly_brief.py` — `render_html()` function (lines 314-627)

- [ ] **Step 1: Update takeaways rendering to 3-column grid**

Replace the takeaways rendering (lines 322-325):

```python
takeaways = "\n".join(
    f'<li><span class="t-num">{idx:02d}</span><div><p>{html.escape(takeaway)}</p></div></li>'
    for idx, takeaway in enumerate(report["takeaways"], start=1)
)
```

- [ ] **Step 2: Add 3-column takeaways CSS**

In the `<style>` block, replace the existing `.takeaways` styles (lines 460-495):

```css
.takeaways {{
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}}
.takeaways li {{
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 8px;
  box-shadow: var(--shadow);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}}
.t-num {{
  display: inline-flex;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  background: var(--accent);
  color: #fff;
  border-radius: 8px;
  font-weight: 800;
  font-size: 13px;
  flex-shrink: 0;
}}
.takeaways p {{
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--muted);
}}
```

- [ ] **Step 3: Update section-note styling**

```css
.section-note {{
  color: var(--muted);
  font-size: 13px;
}}
```

- [ ] **Step 4: Update the lead paragraph style**

```css
.lead {{
  max-width: 760px;
  margin: 18px 0 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.6;
}}
```

- [ ] **Step 5: Update empty state HTML**

In the empty state fallbacks in `render_html()`, change meta class to match:

```python
news_cards or '<p class="meta" style="color:var(--muted);font-size:14px">未发现相关热门新闻。</p>'
paper_cards or '<p class="meta" style="color:var(--muted);font-size:14px">未发现相关高热论文。</p>'
```

---

### Task 6: Update tests

**Files:**
- Modify: `tests/test_generate_weekly_brief.py`

- [ ] **Step 1: Update `test_render_links_limits_visible_links`**

Replace with new assertions matching domain-based output:

```python
def test_render_links_shows_domain_names_and_truncates():
    from scripts.generate_weekly_brief import render_links

    urls = ["https://example.com/page1", "https://news.example.com/page2"]

    markdown = render_links(urls)
    html = render_links(urls, html_mode=True)

    assert "example.com" in markdown
    assert "news.example.com" in markdown
    assert "example.com" in html
    assert "news.example.com" in html


def test_render_links_limits_visible_links():
    from scripts.generate_weekly_brief import render_links

    urls = [f"https://example.com/{i}" for i in range(8)]

    markdown = render_links(urls)
    html = render_links(urls, html_mode=True)

    # Only 5 visible, rest in "+ 查看全部 N 个链接"
    assert "查看全部" not in markdown  # Markdown uses Chinese too
    assert "+ 查看全部 8 个链接" in markdown
    assert "+ 查看全部 8 个链接" in html
```

- [ ] **Step 2: Update `test_render_markdown_and_html_include_links_and_sections`**

Update assertions to match new HTML structure:

```python
def test_render_markdown_and_html_include_links_and_sections():
    from scripts.generate_weekly_brief import build_report, render_html, render_markdown

    report = build_report(
        sample_items(),
        start_date="2026-06-18",
        end_date="2026-06-24",
        topics=["LLM RL", "Agent", "Foundation Model"],
    )

    markdown = render_markdown(report)
    html = render_html(report)

    assert "# AI 周报" in markdown
    assert "## 热门新闻" in markdown
    assert "[huggingface.co](https://huggingface.co/papers/2603.22117)" in markdown
    assert "<!doctype html>" in html.lower()
    assert "核心结论" in html
    assert "高热论文" in html
    assert "扫描" in html
    assert "精选" in html
    assert "展开详情" in html  # New: details/summary
    assert "card-details" in html  # New: CSS class
    assert 'href="https://huggingface.co/papers/2603.22117"' in html
```

- [ ] **Step 3: Add test for Chinese field fallback**

```python
def test_render_html_card_falls_back_when_chinese_fields_missing():
    from scripts.generate_weekly_brief import build_report, render_html

    report = build_report(
        sample_items(),
        start_date="2026-06-18",
        end_date="2026-06-24",
        topics=["LLM RL", "Agent", "Foundation Model"],
    )

    html = render_html(report)

    # Should render without errors even without takeaway_zh/summary_zh
    assert "<!doctype html>" in html.lower()
    assert "takeaway-zh" in html  # CSS class should be present


def test_render_html_card_uses_chinese_fields_when_present():
    from scripts.generate_weekly_brief import build_report, render_html

    items = [
        {
            "title": "RLVR improves LLM reasoning agents",
            "body": "Reinforcement learning with verifiable rewards improves agent planning.",
            "url": "https://huggingface.co/papers/2603.22117",
            "source_name": "HuggingFace Daily Papers",
            "date": "2026-06-22",
            "item_type": "paper",
            "takeaway_zh": "RLVR方法显著提升了LLM推理智能体的规划能力",
            "summary_zh": "该论文提出了一种使用可验证奖励的强化学习方法，在大规模推理任务上取得了新SOTA。",
        }
    ]

    report = build_report(
        items,
        start_date="2026-06-18",
        end_date="2026-06-24",
        topics=["LLM RL", "Agent", "Foundation Model"],
    )

    html = render_html(report)

    assert "RLVR方法显著提升了LLM推理智能体的规划能力" in html
    assert "在大规模推理任务上取得了新SOTA" in html
```

- [ ] **Step 4: Add test for `_extract_domain`**

```python
def test_extract_domain():
    from scripts.generate_weekly_brief import _extract_domain

    assert _extract_domain("https://www.example.com/page") == "example.com"
    assert _extract_domain("https://huggingface.co/papers/123") == "huggingface.co"
    assert _extract_domain("https://news.smol.ai/issues/123") == "news.smol.ai"
    assert _extract_domain("https://x.com/user/status/123") == "x.com"
    assert _extract_domain("https://substackcdn.com/very/long/path") == "substackcdn.com"
```

- [ ] **Step 5: Run all tests**

```bash
python3 -m pytest tests/test_generate_weekly_brief.py -v
```

Expected: All tests PASS.

---

### Task 7: Update daily-briefing skill with Chinese summary generation

**Files:**
- Modify: `skills/daily-briefing/SKILL.md`

- [ ] **Step 1: Add Chinese summary generation step**

Replace the entire content after the YAML frontmatter:

```markdown
---
name: daily-briefing
description: Use when the user wants a weekly AI news brief, important AI news, hot AI papers, or asks about recent papers/news from HuggingFace, smol.ai, or Latent.Space
---

# Weekly AI Briefing

Produce a weekly brief of important AI papers and news for the **past 7 days**,
focused on LLM RL, agents, foundation models, and the user's interests.

> **Date window:** If the user specifies an end date, use the inclusive 7-day
> window ending on that date. Otherwise default to today. The implementation
> writes `briefs/YYYY-MM-DD-weekly-brief.md` and
> `briefs/YYYY-MM-DD-weekly-brief.html`, where `YYYY-MM-DD` is the end date.

## Default Topics

Always include these topics:

- LLM RL
- Agent
- Foundation Model

Also read `topic-of-interest.md` from the current project root when present and
use it as additional ranking context.

## Workflow

### Phase 1: Collect and score items

Run the weekly generator from the plugin root:

```bash
python3 scripts/generate_weekly_brief.py --end-date YYYY-MM-DD
```

The script:
1. Discovers source scripts under `scripts/sources/`.
2. Calls each source once per date in the 7-day window.
3. Normalizes `url` and `urls` into canonical `urls`.
4. Scores items by topic matches, local hot-keyword signals, source type, and
   number of links.
5. Writes Markdown and HTML reports.

### Phase 2: Generate Chinese summaries for top items

After Phase 1 produces the initial report, enhance the top 12 news and top 12
paper items with Chinese summaries. For each item, generate:

1. **`takeaway_zh`** (一句话中文要点): 1-2 sentences in Chinese summarizing the
   core finding or event. Be specific — include model names, numbers, key claims.
   Avoid generic phrases like "值得关注".

2. **`summary_zh`** (中文完整摘要): 3-5 sentences in Chinese covering:
   - What was done or announced
   - Key technical details or claims
   - Why it matters in the context of LLM RL, Agent, or Foundation Model

**Format:** Write the summaries into a JSON file at
`briefs/YYYY-MM-DD-summaries.json` with this structure:

```json
[
  {"title": "exact item title", "takeaway_zh": "...", "summary_zh": "..."},
  ...
]
```

Match items by title exactly so the renderer can merge them.

### Phase 3: Re-generate with summaries

Modify `scripts/generate_weekly_brief.py` temporarily or use a wrapper script
to load the summaries JSON and inject `takeaway_zh`/`summary_zh` into items
before `build_report()` is called.

Simplest approach: create a wrapper script `scripts/generate_weekly_brief_zh.py`
that:
1. Reads `briefs/YYYY-MM-DD-summaries.json`
2. Calls `collect_weekly_items()` and `build_report()`
3. Merges Chinese summaries into scored items by title match
4. Calls `render_html()` and `render_markdown()` with enriched items
5. Writes final reports

Or, manually patch the HTML by replacing the English summary sections with
Chinese text using a script.

### Output

The final reports include:
- Key Takeaways (Chinese)
- Hot News (English titles + Chinese summaries)
- Hot Papers (English titles + Chinese summaries)
- Matched topics
- Why each item matters
- Source links (domain names)
```

---

### Task 8: Full test run and visual verification

- [ ] **Step 1: Run full test suite**

```bash
python3 -m pytest tests/test_generate_weekly_brief.py -v
```

Expected: ALL tests PASS.

- [ ] **Step 2: Generate a sample HTML with test data**

```bash
cd /Users/luhongliang/Desktop/newspaper && python3 -c "
from scripts.generate_weekly_brief import build_report, render_html, write_report, read_topics
from datetime import date
import json

# Use sample data
items = [
    {
        'title': 'RLVR improves LLM reasoning agents',
        'body': 'Reinforcement learning with verifiable rewards improves agent planning on complex multi-step tasks.',
        'url': 'https://huggingface.co/papers/2603.22117',
        'source_name': 'HuggingFace Daily Papers',
        'date': '2026-06-22',
        'item_type': 'paper',
        'takeaway_zh': 'RLVR方法显著提升了LLM推理智能体的多步规划能力',
        'summary_zh': '该论文提出了一种基于可验证奖励的强化学习框架，在多个复杂推理基准测试上取得了新的最优结果。实验表明，该方法在数学推理和代码生成等任务上超越了现有方法。',
    },
    {
        'title': 'Foundation model benchmark dominates developer discussion',
        'body': 'A new frontier model benchmark is discussed across agent infrastructure teams.',
        'urls': ['https://news.example.com/fm', 'https://x.example.com/thread', 'https://blog.example.com/analysis'],
        'source_name': 'smol.ai AI News',
        'date': '2026-06-23',
        'item_type': 'news',
        'takeaway_zh': '新基础模型基准测试引发开发者社区广泛讨论',
        'summary_zh': '一个新的基础模型评测基准在AI开发者社区引发热议。该基准专注于智能体基础设施场景，涵盖了工具使用、多步推理和代码生成等关键能力。多家AI基础设施团队参与了讨论。',
    },
]

end = date.today().isoformat()
start = date.today().isoformat()
report = build_report(items, start, end, ['LLM RL', 'Agent', 'Foundation Model'])
html = render_html(report)
with open('briefs/test-sample.html', 'w') as f:
    f.write(html)
print('Wrote briefs/test-sample.html')
"
```

- [ ] **Step 3: Open in browser**

```bash
open /Users/luhongliang/Desktop/newspaper/briefs/test-sample.html
```

Visually verify:
- [ ] Warm paper colors render correctly
- [ ] Cards have collapse/expand interaction
- [ ] Chinese takeaway shown in collapsed state
- [ ] Expanded state shows Chinese summary + reason + tags + links
- [ ] Links show domain names
- [ ] Takeaways section is 3-column layout (or single column if only 2 items)
- [ ] Section headers have left border decoration
- [ ] Responsive at narrow width

---

### Task 9: Commit all changes

- [ ] **Step 1: Stage and commit**

```bash
git add scripts/generate_weekly_brief.py tests/test_generate_weekly_brief.py skills/daily-briefing/SKILL.md docs/superpowers/plans/2026-06-25-html-readability-redesign.md docs/superpowers/specs/2026-06-25-html-readability-redesign.md
git commit -m "feat: redesign HTML report with warm paper style and collapsible cards"
```
