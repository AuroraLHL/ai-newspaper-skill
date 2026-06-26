import os
from unittest.mock import MagicMock, patch

FIXTURES_DIR = os.path.join(os.path.dirname(__file__), "fixtures")


def load_fixture(name):
    with open(os.path.join(FIXTURES_DIR, name)) as f:
        return f.read()


def test_parse_latent_space_rss_schema_and_filters_promos():
    """Latent.Space parser emits normalized news items and skips promos."""
    from scripts.sources.latent_space import parse_rss

    result = parse_rss(load_fixture("latent_space_rss.xml"))

    assert len(result) == 1
    item = result[0]
    assert item["title"] == "Agent RL and Foundation Models Weekly"
    assert "LLM RL for agents" in item["body"]
    assert item["urls"] == [
        "https://example.com/agent-rl",
        "https://example.com/foundation",
    ]
    assert item["source_name"] == "Latent.Space"
    assert item["date"] == "2026-06-22"
    assert item["item_type"] == "news"


@patch("scripts.sources.latent_space.requests.get")
def test_fetch_posts_calls_latent_space_feed(mock_get):
    """fetch_posts should fetch the Latent.Space RSS feed URL."""
    from scripts.sources.latent_space import fetch_posts

    mock_response = MagicMock()
    mock_response.text = load_fixture("latent_space_rss.xml")
    mock_response.raise_for_status = MagicMock()
    mock_get.return_value = mock_response

    result = fetch_posts()

    mock_get.assert_called_once_with("https://www.latent.space/feed", timeout=30)
    assert len(result) == 1
