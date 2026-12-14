"""Copy the monthly world-news numbers into the website (for the /year/2026 news chart).

    uv run python pipeline/world_export.py

Reads  data/processed/world/attention.json   (from world_attention.py, GDELT news volume)
Writes web/lib/world-news.json              (small, committed: the site is pre-built, no GDELT calls)
[CODE] only: no AI, no network. Run again after world_attention.py to refresh the chart.
"""

import json
from pathlib import Path

SRC = Path("data/processed/world/attention.json")
OUT = Path("web/lib/world-news.json")


def main() -> None:
    att = json.loads(SRC.read_text(encoding="utf-8"))
    months = sorted({m for t in att["topics"].values() for m in t.get("news", {})})
    topics = {
        slug: {"query": t["query"], "monthly": [t["news"].get(m) for m in months]}
        for slug, t in att["topics"].items()
        if t.get("news")  # GDELT refused some searches (e.g. pandemics): leave them out
    }
    out = {"source": "GDELT 2.0 DOC API, share of all news articles (%)", "fetched": att.get("fetched", ""),
           "months": months, "topics": topics}
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{OUT}: {len(topics)} risks, {months[0]}..{months[-1]}, fetched {out['fetched']}")


if __name__ == "__main__":
    main()
