---
name: daily-briefing
description: Use when the user wants a weekly AI news brief, important AI news, hot AI papers, or asks about recent papers/news from HuggingFace, smol.ai, or Latent.Space
---

# Weekly AI Briefing

Produce a weekly AI news brief as a polished single-column HTML page in a
**light "newspaper" style** with two switchable tabs (热门新闻 / 热门 Paper·Blog).
Data collection is done by Python scripts; the LLM reads the collected JSON,
writes detailed Chinese summaries, and generates the complete HTML.

> **Date window:** 7-day inclusive window ending on the specified date (defaults
> to today). Output is `briefs/YYYY-MM-DD-weekly-brief.html`.

## Default Topics

Always include these topics:

- LLM RL
- Agent
- Foundation Model

Also read `topic-of-interest.md` from the project root when present, and use it
to up-rank and flag matching items (mark them with a `.hot` topic chip and a ★
in the title).
Topic-of-interest items are additive: keep a balanced report across the default
topics above, and do not let user topics replace LLM RL, Agent, or Foundation
Model coverage.

## Workflow

### Phase 1: Collect data (Python)

```bash
python3 scripts/generate_weekly_brief.py --json-only --end-date YYYY-MM-DD
```

This writes `briefs/YYYY-MM-DD-raw.json` containing:
- `meta`-level fields: `start_date`, `end_date`, `topics`, `total_items`,
  `kept_items`, `generated_at`
- `news`: up to 24 scored news items (title, body, date, urls, source_name,
  score, matched_topics, reason, takeaway_zh, summary_zh)
- `papers`: up to 24 scored paper items (same shape)

### Phase 2: Analyze and generate HTML (LLM)

Read the JSON file. You are generating a **complete, self-contained HTML file**
that follows the exact structure and CSS defined below. The report has a flat
two-list structure — **NOT** thematic threads:

1. **每周速览 (Weekly Glance):** 5 numbered points. Each starts with a **bold
   takeaway** then a sentence carrying a **concrete data point** (a number, model
   name, or comparison) pulled from the items. This replaces the old "核心结论".
2. **热门新闻 tab:** select the top ~8 news items by score. Drop pure
   advertising/ticket noise where a substantive item is available.
3. **热门 Paper·Blog tab:** select the top ~10 paper/blog items by score.
4. For **every card**, write a **detailed summary as a bullet list** — a
   `<div class="summary"><ul>` with **3-5 `<li>` bullets**, each a single point
   pulled from the item `body` (numbers, model names, benchmark scores,
   mechanisms). Never a single line, and never a long paragraph — break the
   summary into discrete bullets. Then add a separate **为什么重要** box (one or
   two sentences on why it matters to the field).
5. **针对你的关注点:** a closing note that connects items to the user's
   `topic-of-interest.md` topics. Omit if no topic file is present.

The two tabs are toggled by the inline `switchTab()` JS at the bottom — news is
shown by default. Do not add external libraries.

### Phase 3: Write output

Save the generated HTML to `briefs/YYYY-MM-DD-weekly-brief.html`. Present the
file path and a brief summary (top news + top paper) to the user.

A full worked example lives at `examples/2026-06-26-weekly-brief.html` — read it
when you need a concrete reference for tone and card density.

---

## CSS Template

The HTML must use this exact CSS. Copy it verbatim into a `<style>` tag in
`<head>`. Do not modify the CSS variables or class names.

```css
:root{
  --bg:#f5f2ea; --card:#ffffff; --card2:#faf8f2; --ink:#1c1b18; --muted:#6b6458;
  --line:#e0d9cb; --accent:#1a5fb4; --accent2:#1a7f5a; --warn:#9a6a00;
  --paper:#7a3fa0; --news:#1a5fb4;
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  line-height:1.75;font-size:15px}
.wrap{max-width:880px;margin:0 auto;padding:40px 22px 80px}
header{border-bottom:3px double var(--line);padding-bottom:22px;margin-bottom:30px}
h1{font-size:32px;margin:0 0 8px;letter-spacing:.5px;font-weight:800}
.sub{color:var(--muted);font-size:14px}
.topics{margin-top:14px;display:flex;flex-wrap:wrap;gap:8px}
.tag{background:var(--card2);border:1px solid var(--line);color:var(--accent);
  padding:3px 11px;border-radius:999px;font-size:12.5px}
.tag.hot{color:var(--warn);border-color:#e8d9b0;background:#fbf3df}
h2{font-size:21px;margin:38px 0 16px;padding-left:12px;border-left:4px solid var(--accent);font-weight:700}
h2.glance{border-left-color:var(--warn)}

/* 每周速览 */
.glance-box{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:6px 24px}
.glance-box ol{margin:16px 0;padding-left:20px}
.glance-box li{margin:11px 0}

/* 切换标签 */
.tabs{display:flex;gap:10px;margin:30px 0 8px;border-bottom:1px solid var(--line);padding-bottom:0}
.tab-btn{appearance:none;cursor:pointer;font:inherit;font-size:15.5px;font-weight:600;
  background:transparent;border:none;color:var(--muted);padding:12px 18px;
  border-bottom:3px solid transparent;margin-bottom:-1px;transition:all .18s;border-radius:8px 8px 0 0}
.tab-btn:hover{color:var(--ink);background:var(--card2)}
.tab-btn .count{font-size:12px;opacity:.7;margin-left:5px}
.tab-btn[data-active="true"]{color:var(--news);border-bottom-color:var(--news)}
.tab-btn[data-tab="papers"][data-active="true"]{color:var(--paper);border-bottom-color:var(--paper)}

.panel{display:none}
.panel[data-active="true"]{display:block;animation:fade .25s ease}
@keyframes fade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}

.card{background:var(--card);border:1px solid var(--line);border-radius:14px;
  padding:20px 22px;margin:16px 0;transition:border-color .2s,box-shadow .2s}
.card:hover{border-color:var(--accent);box-shadow:0 4px 18px rgba(26,95,180,.08)}
.card.paper:hover{border-color:var(--paper);box-shadow:0 4px 18px rgba(122,63,160,.08)}
.card h3{margin:0 0 9px;font-size:17.5px;line-height:1.5;font-weight:700}
.meta{font-size:12.5px;color:var(--muted);margin-bottom:11px}
.dot{margin:0 7px;opacity:.5}
.mt{display:inline-flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.mt span{font-size:11.5px;background:var(--card2);border:1px solid var(--line);
  padding:2px 9px;border-radius:6px;color:var(--accent2)}
.mt span.hot{color:var(--warn);background:#fbf3df;border-color:#e8d9b0}
.summary{margin:10px 0;color:#332f28}
.summary ul{margin:8px 0;padding-left:20px}
.summary li{margin:6px 0;padding-left:2px}
.summary li::marker{color:var(--muted)}
.summary b{color:var(--ink)}
.why{margin:12px 0 4px;padding:11px 14px;background:var(--card2);border-left:3px solid var(--accent2);border-radius:0 8px 8px 0}
.card.paper .why{border-left-color:var(--paper)}
.why b{color:var(--accent2)}
.card.paper .why b{color:var(--paper)}
.links{margin-top:12px;font-size:13px}
.links a{color:var(--accent);text-decoration:none;margin-right:6px}
.links a:hover{text-decoration:underline}
.star{color:var(--warn)}
.note{background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:6px 24px;margin-top:30px}
footer{margin-top:40px;padding-top:18px;border-top:1px solid var(--line);color:var(--muted);font-size:12.5px}
.score{font-variant-numeric:tabular-nums;color:var(--warn);font-weight:600}
```

---

## HTML Structure Template

Generate the HTML following this exact structure. Replace the `{{...}}`
placeholders and repeat the `.card` block per selected item.

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AI 周报 — {{START_DATE}} 至 {{END_DATE}}</title>
<style>/* Inline the CSS template above */</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>📰 AI 周报</h1>
    <div class="sub">{{START_DATE}} 至 {{END_DATE}}　·　扫描 {{TOTAL}} 条 / 精选 {{KEPT}} 条　·　生成于 {{END_DATE}}</div>
    <div class="topics">
      <span class="tag">LLM RL</span>
      <span class="tag">Agent</span>
      <span class="tag">Foundation Model</span>
      <!-- topic-of-interest 条目用 .tag.hot -->
      <span class="tag hot">{{USER_TOPIC}}</span>
    </div>
  </header>

  <h2 class="glance">📌 每周速览</h2>
  <div class="glance-box">
    <ol>
      <li><b>{{加粗要点}}。</b>{{含具体数据点的一句话}}</li>
      <!-- 共 5 条 -->
    </ol>
  </div>

  <div class="tabs" role="tablist">
    <button class="tab-btn" data-tab="news"   data-active="true">🔥 热门新闻<span class="count">{{N_NEWS}}</span></button>
    <button class="tab-btn" data-tab="papers" data-active="false">📄 热门 Paper · Blog<span class="count">{{N_PAPERS}}</span></button>
  </div>

  <!-- ========== 热门新闻 ========== -->
  <section class="panel" data-panel="news" data-active="true">

    <div class="card">
      <h3>1. {{标题}}</h3>
      <div class="meta">{{来源}}<span class="dot">·</span>{{YYYY-MM-DD}}<span class="dot">·</span>评分 <span class="score">{{SCORE}}</span></div>
      <div class="mt"><span>{{主题}}</span><span class="hot">{{用户关注主题}}</span></div>
      <div class="summary"><ul>
        <li>{{要点 1，含数字/模型名/对比，关键处用 <b>...</b> 强调}}</li>
        <li>{{要点 2}}</li>
        <li>{{要点 3}}</li>
        <li>{{要点 4}}</li>
      </ul></div>
      <div class="why"><b>为什么重要：</b>{{一到两句}}</div>
      <div class="links">🔗 <a href="{{URL}}">{{domain}}</a></div>
    </div>
    <!-- 重复 card，约 8 条 -->

  </section>

  <!-- ========== 热门 Paper · Blog ========== -->
  <section class="panel" data-panel="papers" data-active="false">

    <div class="card paper">
      <h3>1. {{标题}}</h3>
      <div class="meta">{{来源}}<span class="dot">·</span>{{YYYY-MM-DD}}<span class="dot">·</span>评分 <span class="score">{{SCORE}}</span></div>
      <div class="mt"><span>{{主题}}</span><span class="hot">{{用户关注主题}}</span></div>
      <div class="summary"><ul>
        <li>{{要点 1}}</li>
        <li>{{要点 2}}</li>
        <li>{{要点 3}}</li>
        <li>{{要点 4}}</li>
      </ul></div>
      <div class="why"><b>为什么重要：</b>{{一到两句}}</div>
      <div class="links">🔗 <a href="{{URL}}">{{url 全文}}</a></div>
    </div>
    <!-- 重复 card.paper，约 10 条 -->

  </section>

  <!-- 仅当存在 topic-of-interest.md 时输出 -->
  <div class="note">
    <h2 style="border-left-color:var(--accent2);margin-top:18px">🧭 针对你的关注点</h2>
    <p><b>{{用户主题1}}：</b>{{推荐读物与理由}}</p>
    <p><b>{{用户主题2}}：</b>{{串读建议}}</p>
  </div>

  <footer>
    数据来源：HuggingFace Daily Papers · smol.ai AI News · Latent.Space　|　原始数据：briefs/{{END_DATE}}-raw.json　|　生成于 {{END_DATE}}
  </footer>
</div>

<script>
  function switchTab(name){
    document.querySelectorAll('.tab-btn').forEach(function(b){
      b.setAttribute('data-active', b.getAttribute('data-tab') === name ? 'true' : 'false');
    });
    document.querySelectorAll('.panel').forEach(function(p){
      p.setAttribute('data-active', p.getAttribute('data-panel') === name ? 'true' : 'false');
    });
  }
  document.querySelectorAll('.tab-btn').forEach(function(button){
    button.addEventListener('click', function(){
      switchTab(button.getAttribute('data-tab'));
    });
  });
</script>
</body>
</html>
```

---

## HTML Generation Constraints

Follow these rules strictly when generating the HTML:

1. **max-width 880px**, single-column light "newspaper" layout.
2. **每周速览**: exactly 5 numbered points; each begins with a **bold takeaway**
   and includes at least one **concrete data point** (`<b>56×</b>`, `<b>1595</b>`,
   etc.). This is the renamed "核心结论".
3. **Two tabs**: `热门新闻` (≈8 cards) and `热门 Paper·Blog` (≈10 cards), toggled
   by the inline `switchTab()` JS. News is the default (`data-active="true"`).
4. **Every card has two distinct blocks**:
   - `.summary` — a **bullet list** (`<ul>` with **3-5 `<li>`**) built from the
     item `body`, surfacing numbers, model names, benchmark scores, and
     mechanisms. One point per bullet; never a single line or one long
     paragraph. Bold the key figures with `<b>`.
   - `.why` — a separate **为什么重要** box, one or two sentences.
5. **Card numbering**: prefix each `<h3>` with its rank (`1.`, `2.`, …) per tab.
6. **topic-of-interest items**: render the matching topic chip with `.hot`, and
   prefix the title with `<span class="star">★</span>` for the single most
   relevant item.
7. **Paper cards** use `class="card paper"`; news cards use `class="card"`.
8. **针对你的关注点** note: include only when `topic-of-interest.md` exists; give
   one concrete reading recommendation per user topic.
9. **Chinese-first**: write in Chinese; preserve English proper nouns (model
   names, benchmarks, company names).
10. **Self-contained**: no external font/icon/CDN imports; the only script is the
    inline `switchTab()` function.
11. **Source links**: news cards use domain shorthand (`latent.space`); paper
    cards may show the full HuggingFace URL. Multiple links separated by ` · `.
12. **Date format** in `.meta`: `YYYY-MM-DD`.

## Reference: How to extract domain from URL

For news source links, use this logic:

```python
from urllib.parse import urlparse
def extract_domain(url):
    parsed = urlparse(url)
    domain = parsed.netloc or parsed.path.split("/")[0]
    if domain.startswith("www."):
        domain = domain[4:]
    return domain
```

Example outputs: `huggingface.co`, `latent.space`, `theainews.xyz`, `github.com`.
