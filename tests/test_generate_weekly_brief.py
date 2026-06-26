from datetime import date


def sample_items():
    return [
        {
            "title": "RLVR improves LLM reasoning agents",
            "body": "Reinforcement learning with verifiable rewards improves agent planning.",
            "url": "https://huggingface.co/papers/2603.22117",
            "source_name": "HuggingFace Daily Papers",
            "date": "2026-06-22",
            "item_type": "paper",
        },
        {
            "title": "Foundation model benchmark dominates developer discussion",
            "body": "A new frontier model benchmark is discussed across agent infrastructure teams.",
            "urls": ["https://news.example.com/fm", "https://x.example.com/thread"],
            "source_name": "smol.ai AI News",
            "date": "2026-06-23",
            "item_type": "news",
        },
        {
            "title": "Unrelated GPU sale",
            "body": "Consumer GPU discount.",
            "urls": ["https://example.com/gpu"],
            "source_name": "Other",
            "date": "2026-06-23",
            "item_type": "news",
        },
    ]


def test_week_dates_returns_last_seven_days_inclusive():
    from scripts.generate_weekly_brief import week_dates

    assert week_dates(date(2026, 6, 24)) == [
        "2026-06-18",
        "2026-06-19",
        "2026-06-20",
        "2026-06-21",
        "2026-06-22",
        "2026-06-23",
        "2026-06-24",
    ]


def test_normalize_item_accepts_url_or_urls():
    from scripts.generate_weekly_brief import normalize_item

    paper = normalize_item(sample_items()[0], "huggingface_papers")
    news = normalize_item(sample_items()[1], "smol_news")

    assert paper["urls"] == ["https://huggingface.co/papers/2603.22117"]
    assert news["urls"] == ["https://news.example.com/fm", "https://x.example.com/thread"]
    assert paper["source_key"] == "huggingface_papers"


def test_build_report_keeps_relevant_hot_items_first():
    from scripts.generate_weekly_brief import build_report

    report = build_report(
        sample_items(),
        start_date="2026-06-18",
        end_date="2026-06-24",
        topics=["LLM RL", "Agent", "Foundation Model"],
    )

    assert report["total_items"] == 3
    assert report["kept_items"] == 2
    assert report["papers"][0]["title"] == "RLVR improves LLM reasoning agents"
    assert report["news"][0]["title"] == "Foundation model benchmark dominates developer discussion"
    # JSON mode: no takeaways key (LLM generates takeaways from JSON data)
    assert "takeaways" not in report
    assert "generated_at" in report
