# Weekly AI Brief Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the newspaper plugin to collect one week of important AI news and papers for LLM RL, Agent, and Foundation Model interests, and generate readable Markdown plus static HTML reports.

**Architecture:** Keep source scripts as independent JSON producers, normalize their output at aggregation time, and add one focused weekly report generator. The HTML is generated as a static artifact with embedded CSS so no frontend build system is needed.

**Tech Stack:** Python 3.10+, `requests`, `pytest`, static HTML/CSS.

---

### Task 1: Normalize Source URL Schema

**Files:**
- Modify: `scripts/sources/huggingface_papers.py`
- Modify: `scripts/sources/README.md`
- Modify: `README.md`
- Test: `tests/test_fetch_hf_papers.py`

- [ ] Add `urls` to HuggingFace paper items while keeping `url` for backward compatibility.
- [ ] Update tests to assert both fields.
- [ ] Update source documentation to specify `urls` as canonical and `url` as legacy-compatible.

### Task 2: Add Latent.Space Coverage

**Files:**
- Create: `tests/fixtures/latent_space_rss.xml`
- Create: `tests/test_fetch_latent_space.py`
- Modify: `README.md`

- [ ] Add fixture with one normal post and one filtered promotional post.
- [ ] Assert parser output schema, date handling, URL extraction, and spam filtering.
- [ ] Document Latent.Space as a supported source.

### Task 3: Harden PDF Downloads

**Files:**
- Modify: `scripts/resolve_and_download.py`
- Modify: `tests/test_resolve_and_download.py`

- [ ] Add minimal PDF validation using `%PDF` file header or `application/pdf` content type.
- [ ] Add a failing test for HTML content returned from a PDF URL.
- [ ] Keep the existing public API unchanged.

### Task 4: Add Weekly Brief Generator

**Files:**
- Create: `scripts/generate_weekly_brief.py`
- Create: `tests/test_generate_weekly_brief.py`
- Modify: `skills/daily-briefing/SKILL.md`

- [ ] Implement date range generation for the last 7 days.
- [ ] Discover source scripts under `scripts/sources`.
- [ ] Normalize `url`/`urls` into `urls`.
- [ ] Score relevance against LLM RL, Agent, Foundation Model, and `topic-of-interest.md`.
- [ ] Generate Markdown and static HTML reports in `briefs/`.
- [ ] Add unit tests for normalization, scoring, sectioning, and HTML output.

### Task 5: Verify

**Files:**
- All modified project files.

- [ ] Run `uv run pytest`.
- [ ] Run the weekly generator with sample/offline test path where possible.
- [ ] Inspect generated HTML structure for readable sections and links.
