"""Copy the world-news numbers into the website (for /year/2026 and /year/2026/world).

    uv run python pipeline/world_export.py

Reads  data/processed/world/attention.json   (from world_attention.py)
Writes web/lib/world-news.json              (small, committed: the site is pre-built, no news calls)
  months / topics[slug].monthly   GDELT: share of all news articles (%), one value per month
  topics[slug].sources            other sources: share of that source's articles per year
                                  (The Guardian archive search; BBC and CNBC through GDELT)
  official                        two official monthly indices (100 = normal level)
[CODE] only: no AI, no network. Run again after world_attention.py to refresh the charts.
"""

import json
from pathlib import Path

SRC = Path("data/processed/world/attention.json")
OUT = Path("web/lib/world-news.json")
OUTLET_NAMES = {"bbc.com": "BBC", "cnbc.com": "CNBC"}  # Reuters and AP: GDELT has almost none of their recent articles
YEARS = ("2024", "2025", "2026")
MIN_ARTICLES = 30  # a source with fewer matching articles in a year is too thin to compare


def shares(counts: dict, totals: dict) -> dict | None:
    """Per year: matching articles / all articles of that source. None if a year is too thin."""
    if any(counts.get(y, 0) < MIN_ARTICLES or not totals.get(y) for y in YEARS):
        return None
    return {y: counts[y] / totals[y] for y in YEARS}


def main() -> None:
    att = json.loads(SRC.read_text(encoding="utf-8"))
    months = sorted({m for t in att["topics"].values() for m in t.get("news", {})})
    topics = {}
    for slug, t in att["topics"].items():
        if not t.get("news"):  # GDELT refused some searches (e.g. pandemics): leave them out
            continue
        sources = {}
        if g := shares(t.get("guardian", {}), att.get("guardian_totals", {})):
            sources["The Guardian"] = g
        for outlet, counts in t.get("outlets", {}).items():
            if outlet in OUTLET_NAMES and (s := shares(counts, att.get("outlet_totals", {}).get(outlet, {}))):
                sources[OUTLET_NAMES[outlet]] = s
        topics[slug] = {"query": t["query"], "monthly": [t["news"].get(m) for m in months], "sources": sources}
    official = {
        name: {"risk": o.get("risk"), "url": o.get("url"), "months": sorted(o["monthly"]),
               "values": [o["monthly"][m] for m in sorted(o["monthly"])]}
        for name, o in att.get("official", {}).items()
    }
    out = {"source": "GDELT 2.0 DOC API, share of all news articles (%)", "fetched": att.get("fetched", ""),
           "months": months, "topics": topics, "official": official}
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{OUT}: {len(topics)} risks, {months[0]}..{months[-1]}, fetched {out['fetched']}, "
          f"official: {list(official)}")


if __name__ == "__main__":
    main()
