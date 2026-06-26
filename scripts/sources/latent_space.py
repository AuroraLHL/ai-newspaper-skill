#!/usr/bin/env python3
"""Fetch posts from Latent.Space RSS feed (Substack).

Outputs a JSON array to stdout with the source script interface schema:
  [{title, body, urls, source_name, date, item_type}]

Usage:
  python latent_space.py                # items from today
  python latent_space.py --date 2026-03-24  # items from a specific date
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime
from email.utils import parsedate_to_datetime
from html import unescape

import requests


RSS_URL = "https://www.latent.space/feed"
CONTENT_NS = {"content": "http://purl.org/rss/1.0/modules/content/"}


def _html_to_text(html: str) -> str:
    """Convert HTML to plain text, preserving basic structure.

    Removes HTML tags, unescapes entities, and collapses whitespace.
    Links are stripped but their text is kept (unlike smol_news which strips
    link text entirely — here URLs are captured separately in urls field).
    """
    # Remove images
    text = re.sub(r'<img[^>]*/?>', '', html, flags=re.DOTALL)
    # Convert <br>, <p>, <li> to newlines
    text = re.sub(r'<(?:br|p|li|div|h[1-6])[^>]*/?>', '\n', text)
    text = re.sub(r'</(?:p|li|div|h[1-6])>', '\n', text)
    # Strip remaining tags
    text = re.sub(r'<[^>]+>', '', text)
    # Collapse whitespace
    text = re.sub(r'[ \t]+', ' ', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    return unescape(text).strip()


def _extract_urls(html: str) -> list[str]:
    """Extract all hyperlink URLs from an HTML fragment."""
    return re.findall(r'<a\s+[^>]*href="([^"]*)"', html)


def _is_ticket_or_spam(title: str) -> bool:
    """Filter out ticket promos and non-content posts."""
    lower = title.lower()
    noise_patterns = [
        "off ai engineer tix",
        "off ai engineer ticket",
        "exclusive",
    ]
    return any(p in lower for p in noise_patterns)


def parse_rss(xml_text: str) -> list[dict]:
    """Parse Latent.Space RSS XML into the common source schema."""
    root = ET.fromstring(xml_text)
    results = []

    for item in root.findall(".//item"):
        title_el = item.find("title")
        link_el = item.find("link")
        pub_date_el = item.find("pubDate")
        description_el = item.find("description")
        content_el = item.find("content:encoded", CONTENT_NS)

        title = title_el.text if title_el is not None and title_el.text else ""

        # Skip noise posts (ticket promos, etc.)
        if _is_ticket_or_spam(title):
            continue

        url = link_el.text if link_el is not None and link_el.text else ""

        # Prefer content:encoded (full article) over description (summary)
        if content_el is not None and content_el.text:
            raw_body = content_el.text
        elif description_el is not None and description_el.text:
            raw_body = description_el.text
        else:
            raw_body = ""

        body = _html_to_text(raw_body)
        urls = _extract_urls(raw_body) or [url]

        # Parse RFC 2822 date to YYYY-MM-DD
        date_str = datetime.now().strftime("%Y-%m-%d")
        if pub_date_el is not None and pub_date_el.text:
            try:
                dt = parsedate_to_datetime(pub_date_el.text)
                date_str = dt.strftime("%Y-%m-%d")
            except (ValueError, TypeError):
                pass

        results.append({
            "title": title,
            "body": body,
            "urls": urls,
            "source_name": "Latent.Space",
            "date": date_str,
            "item_type": "news",
        })

    return results


def fetch_posts() -> list[dict]:
    """Fetch and parse posts from the Latent.Space RSS feed."""
    response = requests.get(RSS_URL, timeout=30)
    response.raise_for_status()
    return parse_rss(response.text)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Fetch Latent.Space posts")
    parser.add_argument(
        "--date",
        default=datetime.now().strftime("%Y-%m-%d"),
        help="Target date in YYYY-MM-DD format (default: today)",
    )
    args = parser.parse_args()
    try:
        posts = fetch_posts()
        filtered = [p for p in posts if p["date"] == args.date]
        print(json.dumps(filtered, ensure_ascii=False, indent=2))
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)
