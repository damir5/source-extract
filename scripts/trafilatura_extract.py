#!/usr/bin/env python3

import argparse
import json
from pathlib import Path

import trafilatura


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Extract article metadata/text/markdown from raw HTML")
    parser.add_argument("--input-html", required=True)
    parser.add_argument("--source-url", required=True)
    parser.add_argument("--output-json", required=True)
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    html = Path(args.input_html).read_text(encoding="utf-8")

    meta_raw = trafilatura.extract(
        html,
        url=args.source_url,
        output_format="json",
        with_metadata=True,
        include_comments=False,
        include_links=True,
        include_images=True,
        include_tables=True,
    )
    if not meta_raw:
        raise SystemExit("trafilatura metadata extraction failed")

    meta = json.loads(meta_raw)
    markdown = trafilatura.extract(
        html,
        url=args.source_url,
        output_format="markdown",
        include_comments=False,
        include_links=True,
        include_images=True,
        include_tables=True,
    )
    if not markdown:
        raise SystemExit("trafilatura markdown extraction failed")

    result = {
        "title": meta.get("title"),
        "author": meta.get("author"),
        "publishedAt": meta.get("date"),
        "text": (meta.get("text") or "").strip(),
        "markdown": markdown.strip(),
    }

    Path(args.output_json).write_text(json.dumps(result, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
