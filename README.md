# newspaper

A Claude Code / OpenClaw plugin for weekly AI news briefing and paper reading.

## Skills

**`daily-briefing`** — Fetches the past week of AI papers and news from HuggingFace Daily Papers, smol.ai, and Latent.Space, then outputs Markdown and static HTML reports focused on LLM RL, agents, foundation models, and your `topic-of-interest.md`.

**`paper-reading`** — Downloads a paper from a URL (arXiv, OpenReview, HuggingFace, Semantic Scholar), then summarizes it or answers your questions about it.

## Install

```bash
pip install -e .
```

**Claude Code:**
```bash
claude plugins add /path/to/newspaper
```

**OpenClaw:**
```bash
opencode plugins add /path/to/newspaper
```

## Usage

Create `topic-of-interest.md` in your project root, then ask Claude for a weekly AI brief or to read a paper.

You can also run the weekly report generator directly:

```bash
python scripts/generate_weekly_brief.py
```

Outputs are written to:

- `briefs/YYYY-MM-DD-weekly-brief.md`
- `briefs/YYYY-MM-DD-weekly-brief.html`

## Adding Sources

Drop a `.py` script in `scripts/sources/` that outputs JSON to stdout. See `scripts/sources/README.md` for the interface.
