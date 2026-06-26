# Weekly Brief LLM Generation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor AI weekly brief from Python template rendering to LLM-driven generation producing reference-quality HTML.

**Architecture:** Python script collects data → outputs JSON → Claude (in skill session) reads JSON, analyzes themes, writes Chinese HTML. All render functions deleted from Python; HTML generation moves entirely to LLM via skill prompt.

**Tech Stack:** Python 3.10+, Claude (skill session), zero external CSS/JS dependencies.

---

## File Map

| File | Role | Change |
|------|------|--------|
| `scripts/generate_weekly_brief.py` | Data collector + JSON writer | Remove all render functions, add `--json-only` |
| `skills/daily-briefing/SKILL.md` | LLM instruction + CSS template | Complete rewrite |
| `tests/test_generate_weekly_brief.py` | Tests | Remove render-related tests |

---

### Task 1: Strip render functions from generate_weekly_brief.py

**Files:**
- Modify: `scripts/generate_weekly_brief.py`

**Goal:** Remove all HTML/Markdown rendering functions, unused imports, `make_takeaways()`, and simplify `write_report()` and `main()` to support `--json-only` mode.

- [ ] **Step 1: Remove unused imports and functions**

Delete the following (note the exact line ranges may shift during editing):
- Line 11: `import html` — no longer needed
- Line 16: `from urllib.parse import urlparse` — no longer needed
- Functions to delete: `make_takeaways()` (lines 253-269), `render_links()` (lines 280-302), `render_markdown()` (lines 305-315), `render_markdown_item()` (lines 318-329), `render_html()` (lines 332-635), `render_html_card()` (lines 700-735)

- [ ] **Step 2: Simplify `write_report()` to JSON-only**

Replace the existing `write_report()` (lines 738-752):

```python
def write_json_report(report: dict, output_dir: str = "briefs") -> str:
    """Write report data as JSON for LLM consumption."""
    Path(output_dir).mkdir(parents=True, exist_ok=True)
    json_path = Path(output_dir) / f"{report['end_date']}-raw.json"
    json_path.write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return str(json_path)
```

- [ ] **Step 3: Add `--json-only` flag to CLI**

In `parse_args()` (line 755), add:

```python
parser.add_argument(
    "--json-only",
    action="store_true",
    help="Output raw JSON for LLM consumption instead of rendering HTML.",
)
```

- [ ] **Step 4: Rewrite `main()` to support both modes**

Replace `main()` (lines 775-797):

```python
def main() -> int:
    args = parse_args()
    end = date.fromisoformat(args.end_date)
    dates = week_dates(end)
    topics = read_topics()
    items, source_results = collect_weekly_items(dates, source_dir=args.source_dir)
    report = build_report(items, dates[0], dates[-1], topics)
    failed = [r for r in source_results if r.error]

    if args.json_only:
        json_path = write_json_report(report, output_dir=args.output_dir)
        print(f"Wrote {json_path}")
    else:
        md_path, html_path = write_report(report, output_dir=args.output_dir)
        print(f"Wrote {md_path}")
        print(f"Wrote {html_path}")

    print(f"Scanned {report['total_items']} items; selected {report['kept_items']}.")
    if failed:
        print(f"Warning: {len(failed)} source calls failed.", file=sys.stderr)
    return 0
```

Note: `write_report()` still exists for backward compatibility. The old `--html` default mode remains as fallback.

- [ ] **Step 5: Increase top items from 12 to 24 in `build_report()`**

Find the line in `build_report()` (around line 235):
```python
    news = [i for i in scored if i["item_type"] == "news"][:12]
    papers = [i for i in scored if i["item_type"] == "paper"][:12]
```
Change `[:12]` → `[:24]` for both:
```python
    news = [i for i in scored if i["item_type"] == "news"][:24]
    papers = [i for i in scored if i["item_type"] == "paper"][:24]
```

- [ ] **Step 6: Remove `takeaways` from report dict** (LLM generates TL;DR instead)

In `build_report()`, find and remove the `takeaways` key from the returned dict (around line 248). Change:
```python
    return {
        "title": "AI 周报",
        "start_date": start_date,
        "end_date": end_date,
        "topics": topics,
        "total_items": len(normalized_items),
        "kept_items": len(scored),
        "news": news,
        "papers": papers,
        "takeaways": takeaways,
        "generated_at": datetime.now().isoformat(timespec="seconds"),
    }
```
To:
```python
    return {
        "title": "AI 周报",
        "start_date": start_date,
        "end_date": end_date,
        "topics": topics,
        "total_items": len(normalized_items),
        "kept_items": len(scored),
        "news": news,
        "papers": papers,
        "generated_at": datetime.now().isoformat(timespec="seconds"),
    }
```

And remove the `takeaways = make_takeaways(news, papers)` line before it.

- [ ] **Step 7: Update module docstring**

Change line 2 from:
```python
"""Generate a weekly AI brief as Markdown and static HTML.
```
To:
```python
"""Generate a weekly AI brief — collects data and outputs JSON for LLM-driven HTML generation, or renders static HTML as fallback.

```

- [ ] **Step 8: Run tests to verify data functions still work**

```bash
python3 -m pytest tests/test_generate_weekly_brief.py -v
```

Expected: Data collection tests pass (test_week_dates, test_normalize_item, test_build_report). Render tests will fail — expected, to be removed in Task 3.

---

### Task 2: Rewrite skills/daily-briefing/SKILL.md

**Files:**
- Modify: `skills/daily-briefing/SKILL.md`

**Goal:** Complete rewrite with Phase 1 (JSON collection), Phase 2 (LLM analysis + HTML generation with full CSS template), Phase 3 (output).

- [ ] **Step 1: Write the new SKILL.md**

Full content:

```markdown
---
name: daily-briefing
description: Use when the user wants a weekly AI news brief, important AI news, hot AI papers, or asks about recent papers/news from HuggingFace, smol.ai, or Latent.Space
---

# Weekly AI Briefing

Produce a weekly brief of important AI papers and news for the **past 7 days**,
focused on LLM RL, agents, foundation models, and the user's interests.

> **Date window:** Default to today. Output writes
> `briefs/YYYY-MM-DD-weekly-brief.html` where YYYY-MM-DD is the end date.

## Default Topics

- LLM RL
- Agent
- Foundation Model

Also read `topic-of-interest.md` for additional ranking context.

## Phase 1: Collect raw data

```bash
python3 scripts/generate_weekly_brief.py --json-only --end-date YYYY-MM-DD
```

This writes `briefs/YYYY-MM-DD-raw.json` containing top 24 news and top 24
papers with full body text, scores, and source URLs.

## Phase 2: Analyze and generate HTML

**Step 1 — Read the JSON file** and scan all item titles and bodies.

**Step 2 — Identify 4-8 thematic threads** that define this week. Look for:
- Recurring model names, companies, or researchers
- Shared technical themes (RL, agent architecture, benchmarks, etc.)
- Narrative arcs spanning multiple days

**Step 3 — Generate the complete HTML.** Follow the template below exactly.

### HTML Template (MUST FOLLOW)

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI 周报 · 日期范围</title>
<style>
  :root{
    --bg:#f5f6f8; --card:#ffffff; --ink:#1f2430; --muted:#6b7280;
    --line:#e6e8ec; --accent:#4f46e5; --accent-soft:#eef0ff;
    --green:#0e9f6e; --green-soft:#e6f6ef; --amber:#b45309; --amber-soft:#fdf2e0;
    --code:#f3f4f6; --maxw:880px;
  }
  *{box-sizing:border-box}
  html{scroll-behavior:smooth}
  body{
    margin:0; background:var(--bg); color:var(--ink);
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
    line-height:1.75; font-size:16px; -webkit-font-smoothing:antialiased;
  }
  a{color:var(--accent); text-decoration:none}
  a:hover{text-decoration:underline}
  .wrap{max-width:var(--maxw); margin:0 auto; padding:0 18px 80px}

  header.hero{
    background:linear-gradient(135deg,#4f46e5 0%,#7c3aed 55%,#9333ea 100%);
    color:#fff; padding:46px 18px 38px; margin-bottom:26px;
  }
  .hero-inner{max-width:var(--maxw); margin:0 auto}
  .hero .kicker{font-size:13px; letter-spacing:.18em; text-transform:uppercase; opacity:.85; margin:0 0 10px}
  .hero h1{margin:0 0 14px; font-size:30px; line-height:1.3; font-weight:800}
  .hero .meta{display:flex; flex-wrap:wrap; gap:8px 14px; font-size:14px; opacity:.95}
  .hero .meta span{display:inline-flex; align-items:center; gap:6px}
  .hero .pill{background:rgba(255,255,255,.16); padding:3px 10px; border-radius:999px; font-size:13px}
  .hero .src{margin-top:14px; font-size:13.5px; opacity:.92}
  .hero .src a{color:#fff; text-decoration:underline}

  .tldr{
    background:var(--card); border:1px solid var(--line); border-left:5px solid var(--accent);
    border-radius:14px; padding:22px 24px; margin:0 0 30px; box-shadow:0 1px 2px rgba(20,20,40,.04);
  }
  .tldr h2{margin:0 0 14px; font-size:19px; display:flex; align-items:center; gap:9px}
  .tldr ol{margin:0; padding-left:6px; list-style:none; counter-reset:t}
  .tldr li{counter-increment:t; position:relative; padding:8px 0 8px 40px; border-top:1px dashed var(--line)}
  .tldr li:first-child{border-top:none}
  .tldr li::before{
    content:counter(t); position:absolute; left:0; top:9px;
    width:26px; height:26px; border-radius:50%; background:var(--accent-soft); color:var(--accent);
    font-weight:700; font-size:14px; display:flex; align-items:center; justify-content:center;
  }

  section{
    background:var(--card); border:1px solid var(--line); border-radius:14px;
    padding:8px 26px 22px; margin:0 0 22px; box-shadow:0 1px 2px rgba(20,20,40,.04);
  }
  section > h2{
    font-size:21px; font-weight:800; margin:22px 0 6px; padding-bottom:12px;
    border-bottom:2px solid var(--line); display:flex; align-items:baseline; gap:12px;
  }
  section > h2 .num{
    flex:0 0 auto; background:var(--accent); color:#fff; font-size:14px; font-weight:700;
    width:30px; height:30px; border-radius:9px; display:inline-flex; align-items:center; justify-content:center;
    transform:translateY(2px);
  }

  .lead{color:var(--muted); font-size:14.5px; margin:14px 0 6px; padding:12px 14px; background:#fafafb; border-radius:10px; border:1px solid var(--line)}
  .lead a{font-weight:600}

  .item{padding:16px 0; border-top:1px solid var(--line)}
  .item:first-of-type{border-top:none}
  .item h3{margin:0 0 6px; font-size:17px; font-weight:700; line-height:1.5}
  .badge{
    display:inline-block; font-size:12px; font-weight:600; color:var(--accent);
    background:var(--accent-soft); padding:1px 9px; border-radius:999px; margin-left:8px; vertical-align:middle;
    white-space:nowrap;
  }
  .item p{margin:6px 0}
  .note{
    margin:10px 0 2px; padding:10px 14px; border-radius:10px; font-size:14.5px;
    background:var(--green-soft); border:1px solid #cdeede; color:#0b5e44;
  }
  .note b{color:var(--green)}
  .note.warn{background:var(--amber-soft); border-color:#f3dcb0; color:#7c4a06}
  .note.warn b{color:var(--amber)}
  code{background:var(--code); padding:1px 6px; border-radius:5px; font-size:13.5px; font-family:"SF Mono",Menlo,Consolas,monospace}
  strong{font-weight:700}
  ul.tight{margin:8px 0; padding-left:22px}
  ul.tight li{margin:7px 0}

  .src-line{font-size:13px; color:var(--muted); margin-top:14px; padding-top:12px; border-top:1px dashed var(--line)}

  footer{font-size:13.5px; color:var(--muted); max-width:var(--maxw); margin:30px auto 0; padding:0 18px}
  footer .box{background:var(--card); border:1px solid var(--line); border-radius:14px; padding:18px 22px}
  footer h2{font-size:16px; color:var(--ink); margin:0 0 10px}
  footer ul{margin:0; padding-left:20px}
  footer li{margin:6px 0}

  @media (max-width:560px){
    .hero h1{font-size:24px}
    section{padding:6px 16px 18px}
    .wrap{padding:0 12px 60px}
  }
</style>
</head>
<body>

<header class="hero">
  <div class="hero-inner">
    <p class="kicker">Weekly AI News</p>
    <h1>AI 周报</h1>
    <div class="meta">
      <span class="pill">📅 START ~ END</span>
      <span class="pill">🗂️ N 条精选，M 条扫描</span>
      <span class="pill">🎯 topics</span>
    </div>
    <p class="src">来源：<a href="https://news.smol.ai/" target="_blank" rel="noopener">AINews / smol.ai</a> +
       <a href="https://www.latent.space/s/ainews" target="_blank" rel="noopener">Latent Space</a> +
       <a href="https://huggingface.co/papers" target="_blank" rel="noopener">HuggingFace Papers</a> ·
       视角：LLM RL · Agent · Foundation Model</p>
  </div>
</header>

<div class="wrap">

  <div class="tldr">
    <h2>📌 本周要点速览</h2>
    <ol>
      <li><strong>第一条要点</strong>：详细描述...</li>
      <!-- 6-10 条 -->
    </ol>
  </div>

  <!-- Section 1 -->
  <section>
    <h2><span class="num">1</span> 主题名称</h2>
    <div class="lead">引导语，1-2 句。</div>

    <div class="item">
      <h3>条目标题 <span class="badge">日期 · 标签</span></h3>
      <p>核心描述，<strong>关键术语加粗</strong>。</p>
      <ul class="tight">
        <li>要点1</li>
        <li>要点2</li>
      </ul>
      <p class="note"><b>影响：</b>分析影响。</p>
      <p class="note warn"><b>均衡视角：</b>需要注意的问题。</p>
      <p class="src-line">来源：domain1 · domain2</p>
    </div>
  </section>

  <!-- More sections... -->

  <!-- 附录 -->
  <section>
    <h2><span class="num">N</span> 附录：其他值得关注</h2>
    <ul class="tight">
      <li><strong>条目标题</strong>：简要描述。<a href="URL" target="_blank" rel="noopener">来源</a></li>
    </ul>
  </section>

</div>

<footer>
  <div class="box">
    <h2>备注与方法</h2>
    <ul>
      <li>本报告由 Claude 自动生成，数据来自 HuggingFace Daily Papers、smol.ai AI News、Latent.Space 三个来源。</li>
      <li>主题分组由 AI 分析本周内容自动识别。评分依据：主题匹配度、链接密度、热点关键词。</li>
      <li>新闻和论文各取 top 24 条进行分析，附录中列出未归属主题但有价值的条目。</li>
    </ul>
  </div>
</footer>

</body>
</html>
```

### Content Generation Rules

1. **TL;DR**: 6-10 numbered items. Each starts with a **bold keyword** followed by a colon and detailed description. Capture the most impactful findings.

2. **Section assignment**: Each item goes into the most relevant thematic section. Items can appear in only one section. Items that don't fit any theme go into the appendix. Every item from the JSON should appear somewhere.

3. **Item depth**: Top 3-5 items per section get full treatment (bullet points + note boxes). Remaining items in the section get a concise paragraph + source line.

4. **Note boxes**:
   - `.note` (green): Impact analysis — why this matters, what it enables
   - `.note.warn` (amber): Balanced perspective — caveats, limitations, counter-arguments

5. **Source links**: Show domain only (e.g., `latent.space`), separated by ` · `. Max 5 visible sources per item.

6. **Language**: Chinese throughout. Preserve English proper nouns (model names, benchmarks, company names). Technical terms in English with Chinese context.

7. **Body text**: Read each item's `body` field carefully. Extract specific numbers, claims, model names, benchmark scores. Don't generalize.

8. **Hero section**: Fill in actual date range, item counts, and matched topics from JSON `meta`.

## Phase 3: Save and report

Write the generated HTML to `briefs/YYYY-MM-DD-weekly-brief.html`.

Tell the user:
- File path
- Number of items scanned / kept
- Key themes identified
- Any data source failures
```

---

### Task 3: Simplify tests

**Files:**
- Modify: `tests/test_generate_weekly_brief.py`

**Goal:** Remove all render-related tests. Keep only data collection and scoring tests.

- [ ] **Step 1: Remove render-related tests**

Delete these functions entirely:
- `test_render_markdown_and_html_include_links_and_sections` (lines 75-99)
- `test_render_links_shows_domain_names_and_truncates` (lines 102-113)
- `test_render_links_limits_visible_links` (lines 116-130)
- `test_extract_domain` (lines 133-140)
- `test_render_html_card_falls_back_when_chinese_fields_missing` (lines 143-165)
- `test_render_html_card_uses_chinese_fields_when_present` (lines 168-193)

- [ ] **Step 2: Update `test_build_report_keeps_relevant_hot_items_first`**

Remove the assertion that checks `takeaways` (line 72):
```python
    assert report["takeaways"]
```
(Delete this line — `takeaways` key is removed from `build_report()`)

- [ ] **Step 3: Run remaining tests**

```bash
python3 -m pytest tests/test_generate_weekly_brief.py -v
```

Expected: 3 tests pass:
```
test_week_dates_returns_last_seven_days_inclusive PASSED
test_normalize_item_accepts_url_or_urls PASSED
test_build_report_keeps_relevant_hot_items_first PASSED
```

---

### Task 4: End-to-end verification

- [ ] **Step 1: Run `--json-only` mode**

```bash
python3 scripts/generate_weekly_brief.py --json-only --end-date 2026-06-25
```

Expected: `briefs/2026-06-25-raw.json` written with `meta`, `news` (≤24), `papers` (≤24).

- [ ] **Step 2: Verify JSON structure**

```bash
python3 -c "
import json
with open('briefs/2026-06-25-raw.json') as f:
    data = json.load(f)
assert 'meta' in data
assert 'news' in data
assert 'papers' in data
assert len(data['news']) <= 24
assert len(data['papers']) <= 24
print(f'OK: {len(data[\"news\"])} news, {len(data[\"papers\"])} papers')
"
```

- [ ] **Step 3: Full test suite**

```bash
python3 -m pytest tests/test_generate_weekly_brief.py -v
```

Expected: 3/3 PASS.

- [ ] **Step 4: Generate a full LLM-driven HTML**

Use the daily-briefing skill to read the JSON and generate HTML:
- Read `briefs/2026-06-25-raw.json`
- Analyze themes, generate HTML per the template
- Save to `briefs/2026-06-25-weekly-brief.html`
- Open in browser to verify

```bash
open briefs/2026-06-25-weekly-brief.html
```

---

### Task 5: Commit

- [ ] **Step 1: Stage and commit**

```bash
git add scripts/generate_weekly_brief.py tests/test_generate_weekly_brief.py skills/daily-briefing/SKILL.md docs/superpowers/specs/2026-06-25-weekly-brief-llm-generation.md docs/superpowers/plans/2026-06-25-weekly-brief-llm-generation.md
git commit -m "refactor: replace Python HTML rendering with LLM-driven generation"
```
