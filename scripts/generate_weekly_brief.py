#!/usr/bin/env python3
"""Generate a weekly AI brief JSON for LLM-driven HTML generation.

The generator keeps source scripts independent: it discovers scripts under
scripts/sources, calls each script for every day in the 7-day window, then
normalizes and ranks the returned items.

Two modes:
  --json-only   Collect data, score items, write a JSON file for the LLM to consume.
  (default)     Full pipeline: collect data then generate HTML via LLM interaction.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from pathlib import Path


DEFAULT_TOPICS = ["LLM RL", "Agent", "Foundation Model"]
TOPIC_KEYWORDS = {
    "LLM RL": [
        "llm rl",
        "rlvr",
        "reinforcement learning",
        "verifiable reward",
        "reasoning",
        "policy optimization",
    ],
    "Agent": [
        "agent",
        "agents",
        "multi-agent",
        "tool use",
        "mcp",
        "planning",
        "software engineering",
        "computer use",
    ],
    "Foundation Model": [
        "foundation model",
        "frontier model",
        "large language model",
        "llm",
        "model release",
        "benchmark",
        "multimodal",
    ],
    "Coding Agent": [
        "coding agent",
        "coding agents",
        "code agent",
        "code agents",
        "agentic coding",
        "software engineering agent",
        "software engineering agents",
        "coding assistant",
        "programming assistant",
        "autonomous coding",
        "repository-level",
        "repo-level",
        "coding benchmark",
        "software engineering benchmark",
        "swe-bench",
        "swe bench",
        "swe-bench verified",
        "swe-bench pro",
        "swe-eci",
        "frontiercode",
        "livecodebench",
        "terminal-bench",
        "repoqa",
        "aider polyglot",
        "code dataset",
        "code corpus",
        "the stack",
        "code repair",
        "code generation",
        "debugging",
        "code review",
        "pull request",
        "program synthesis",
        "self-repair",
        "test generation",
        "unit test",
        "verifier",
        "critic",
        "pass@1",
        "coding model",
        "code model",
        "llm for code",
        "coder model",
        "open coder",
        "deepseek coder",
        "qwen coder",
        "starcoder",
        "codellama",
        "codestral",
        "devstral",
        "claude code",
        "codex",
    ],
}

HOT_KEYWORDS = [
    "sota",
    "state-of-the-art",
    "benchmark",
    "release",
    "launched",
    "open model",
    "frontier",
    "reasoning",
    "agent",
    "rlvr",
]


@dataclass(frozen=True)
class SourceResult:
    source_key: str
    items: list[dict]
    error: str | None = None


def week_dates(end: date) -> list[str]:
    """Return the inclusive 7-day window ending at end."""
    start = end - timedelta(days=6)
    return [(start + timedelta(days=i)).isoformat() for i in range(7)]


def read_topics(path: str = "topic-of-interest.md") -> list[str]:
    """Read user topics and append defaults used by the weekly brief."""
    topics = list(DEFAULT_TOPICS)
    if os.path.exists(path):
        with open(path) as f:
            for line in f:
                cleaned = line.strip().lstrip("-").strip()
                if cleaned and not cleaned.startswith("#"):
                    topics.append(cleaned.split(":", 1)[0].strip())
    return dedupe([t for t in topics if t])


def dedupe(values: list[str]) -> list[str]:
    """Keep first occurrence of each non-empty value."""
    seen = set()
    result = []
    for value in values:
        key = value.lower()
        if key not in seen:
            seen.add(key)
            result.append(value)
    return result


def discover_sources(source_dir: str = "scripts/sources") -> list[Path]:
    """Find executable source scripts, excluding package markers."""
    root = Path(source_dir)
    return sorted(p for p in root.glob("*.py") if p.name != "__init__.py")


def run_source(script: Path, target_date: str) -> SourceResult:
    """Run one source script for one date and parse its JSON output."""
    command = [sys.executable, str(script), "--date", target_date]
    proc = subprocess.run(
        command,
        capture_output=True,
        text=True,
        check=False,
    )
    source_key = script.stem
    if proc.returncode != 0:
        return SourceResult(source_key=source_key, items=[], error=proc.stderr.strip())
    try:
        raw_items = json.loads(proc.stdout)
    except json.JSONDecodeError as exc:
        return SourceResult(source_key=source_key, items=[], error=str(exc))
    return SourceResult(source_key=source_key, items=raw_items)


def collect_weekly_items(
    dates: list[str],
    source_dir: str = "scripts/sources",
) -> tuple[list[dict], list[SourceResult]]:
    """Collect and normalize items from every source over the date window."""
    items = []
    results = []
    for script in discover_sources(source_dir):
        for target_date in dates:
            result = run_source(script, target_date)
            results.append(result)
            for item in result.items:
                items.append(normalize_item(item, result.source_key))
    return items, results


def normalize_item(item: dict, source_key: str) -> dict:
    """Normalize source output to a common shape with canonical urls."""
    urls = item.get("urls")
    if urls is None:
        url = item.get("url", "")
        urls = [url] if url else []
    if isinstance(urls, str):
        urls = [urls]
    urls = dedupe([u for u in urls if u])
    normalized = {
        "title": str(item.get("title", "Untitled")),
        "body": str(item.get("body", "")),
        "urls": urls,
        "source_name": str(item.get("source_name", source_key)),
        "source_key": source_key,
        "date": str(item.get("date", "")),
        "item_type": item.get("item_type", "news"),
    }
    if item.get("url"):
        normalized["url"] = item["url"]
    if item.get("takeaway_zh"):
        normalized["takeaway_zh"] = item["takeaway_zh"]
    if item.get("summary_zh"):
        normalized["summary_zh"] = item["summary_zh"]
    return normalized


def score_item(item: dict, topics: list[str]) -> tuple[int, list[str], str]:
    """Score relevance and heat using transparent local signals."""
    text = f"{item['title']} {item['body']}".lower()
    matched = []
    score = 0

    for topic in topics:
        topic_terms = [topic.lower()]
        topic_terms.extend(TOPIC_KEYWORDS.get(topic, []))
        if any(term in text for term in topic_terms):
            matched.append(topic)
            score += 5

    score += min(len(item.get("urls", [])), 4)
    if item.get("item_type") == "paper" and "huggingface" in item.get("source_name", "").lower():
        score += 2
    for keyword in HOT_KEYWORDS:
        if keyword in text:
            score += 1

    if matched:
        reason = "匹配主题：" + "、".join(matched)
    else:
        reason = "未明显匹配配置主题"
    if len(item.get("urls", [])) > 1:
        reason += f"；{len(item['urls'])} 个相关链接"
    return score, dedupe(matched), reason


def make_summary(item: dict) -> str:
    """Create a compact report summary from source text."""
    body = " ".join(item.get("body", "").split())
    if not body:
        return "来源未提供摘要。"
    return body[:260].rstrip() + ("..." if len(body) > 260 else "")


def build_report(
    items: list[dict],
    start_date: str,
    end_date: str,
    topics: list[str],
) -> dict:
    """Build the report model used by Markdown and HTML renderers."""
    normalized_items = [
        normalize_item(item, item.get("source_key", item.get("source_name", "source")))
        for item in items
    ]
    scored = []
    for item in normalized_items:
        score, matched_topics, reason = score_item(item, topics)
        enriched = {
            **item,
            "score": score,
            "matched_topics": matched_topics,
            "reason": reason,
            "summary": make_summary(item),
            "takeaway_zh": item.get("takeaway_zh", ""),
            "summary_zh": item.get("summary_zh", ""),
        }
        if score > 0 and matched_topics:
            scored.append(enriched)

    scored.sort(key=lambda x: (x["score"], x["date"]), reverse=True)
    news = [i for i in scored if i["item_type"] == "news"][:24]
    papers = [i for i in scored if i["item_type"] == "paper"][:24]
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


def write_json_report(report: dict, output_dir: str = "briefs") -> str:
    """Write the report model as a JSON file and return its path."""
    Path(output_dir).mkdir(parents=True, exist_ok=True)
    basename = f"{report['end_date']}-raw"
    json_path = Path(output_dir) / f"{basename}.json"
    json_path.write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return str(json_path)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Generate a weekly AI brief")
    parser.add_argument(
        "--end-date",
        default=date.today().isoformat(),
        help="End date in YYYY-MM-DD format. Defaults to today.",
    )
    parser.add_argument(
        "--source-dir",
        default="scripts/sources",
        help="Directory containing source scripts.",
    )
    parser.add_argument(
        "--output-dir",
        default="briefs",
        help="Directory for generated reports.",
    )
    parser.add_argument(
        "--json-only",
        action="store_true",
        default=False,
        help="Only collect data and write JSON (for LLM-driven HTML generation).",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    end = date.fromisoformat(args.end_date)
    dates = week_dates(end)
    topics = read_topics()
    items, source_results = collect_weekly_items(dates, source_dir=args.source_dir)
    report = build_report(items, dates[0], dates[-1], topics)

    if args.json_only:
        json_path = write_json_report(report, output_dir=args.output_dir)
        print(f"Wrote {json_path}")
    else:
        # Full pipeline: write JSON then instruct the user to run the skill
        json_path = write_json_report(report, output_dir=args.output_dir)
        print(f"Wrote {json_path}")
        print("Run the daily-briefing skill to generate LLM-driven HTML from this JSON.")

    failed = [r for r in source_results if r.error]
    print(f"Scanned {report['total_items']} items; selected {report['kept_items']}.")
    if failed:
        print(f"Warning: {len(failed)} source calls failed.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
