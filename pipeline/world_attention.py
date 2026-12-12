"""How loud each risk was in the world: news volume and public attention per month (prototype).

For the "what companies said vs what the world talked about" chapter of the year page
(docs/proposals/2026-12-year-in-risk.md). Nothing is written to the database yet.

Usage (from the project folder):
    uv run python pipeline/world_attention.py

How it works:
  1. [EXTERNAL] GDELT DOC API (free, no key): for each risk, the share of all news articles in
                the world that match a search, per day. Limit: one request every 5 seconds.
  2. [EXTERNAL] Wikimedia page views API (free, no key): monthly views of 1-3 English Wikipedia
                articles per risk, as a second, independent measure of public attention.
  3. [CODE]     Monthly averages, saved to data/processed/world/attention.json.
No AI. About 2 minutes (the GDELT pause is most of it).

Risks with no clean news search (competition, innovation, patents) are left out on purpose:
any search for them catches mostly unrelated news.
"""

import json
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path

OUT = Path("data/processed/world/attention.json")
UA = "RiskThermometer/0.1 (https://risk-thermometer.vercel.app)"
START, END = "20240101000000", "20261210000000"
GDELT_PAUSE = 25  # seconds: GDELT asks for one request every 5 seconds, and throttles bursts anyway

# topic slug -> (GDELT search, Wikipedia articles)
SEARCHES = {
    "artificial-intelligence": ('"artificial intelligence"', ["Artificial_intelligence", "Generative_artificial_intelligence"]),
    "tariffs-trade": ("tariffs", ["Tariff", "Trade_war"]),
    "geopolitics": ('(war OR sanctions OR "military strikes")', ["War", "International_sanctions"]),
    "cybersecurity": ('(cyberattack OR ransomware OR "data breach")', ["Cyberattack", "Ransomware", "Data_breach"]),
    "supply-chain": ('"supply chain"', ["Supply_chain", "Shortage"]),
    "regulation-legal": ('(antitrust OR "class action" OR regulators)', ["Competition_law", "Class_action"]),
    "macroeconomy": ("(recession OR inflation)", ["Recession", "Inflation"]),
    "financial": ('("interest rates" OR "bond market")', ["Interest_rate", "Bond_market"]),
    "energy-commodities": ('("oil prices" OR "rare earths" OR "copper prices")', ["Price_of_oil", "Rare-earth_element"]),
    "climate-environment": ('(hurricane OR wildfire OR flooding OR "climate change")', ["Climate_change", "Wildfire", "Tropical_cyclone"]),
    "health-crises": ('(pandemic OR outbreak OR measles OR "bird flu")', ["Pandemic", "Measles"]),
    "talent-labor": ('(layoffs OR "labor strike" OR "labor shortage")', ["Layoff", "Strike_action"]),
    "tax": ('("corporate tax" OR "tax cuts" OR "tax law")', ["Corporate_tax", "Tax_cut"]),
    "product-quality": ('("product recall" OR recall)', ["Product_recall"]),
}


def get(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def gdelt_monthly(query: str) -> dict[str, float]:
    """Share (%) of world news matching the search, averaged per month: {"2025-03": 0.41, ...}.
    On "too many requests" (HTTP 429) it waits 30, 60, then 90 seconds and tries again."""
    qs = urllib.parse.urlencode({"query": query, "mode": "timelinevol", "format": "json",
                                 "startdatetime": START, "enddatetime": END, "timelinesmooth": 0})
    for attempt in range(4):
        try:
            data = json.loads(get(f"https://api.gdeltproject.org/api/v2/doc/doc?{qs}"))["timeline"][0]["data"]
            break
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 3:
                raise
            time.sleep(30 * (attempt + 1))
    by_month: dict[str, list[float]] = defaultdict(list)
    for point in data:
        d = point["date"]
        by_month[f"{d[:4]}-{d[4:6]}"].append(point["value"])
    return {m: round(sum(v) / len(v), 4) for m, v in sorted(by_month.items())}


def wiki_monthly(article: str) -> dict[str, int]:
    url = (f"https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/"
           f"{urllib.parse.quote(article, safe='')}/monthly/{START[:8]}00/{END[:8]}00")
    items = json.loads(get(url))["items"]
    return {f"{i['timestamp'][:4]}-{i['timestamp'][4:6]}": i["views"] for i in items}


def main() -> None:
    # Keep earlier results: only searches with no news data yet are fetched again.
    out = json.loads(OUT.read_text()) if OUT.exists() else {}
    for slug, (query, articles) in SEARCHES.items():
        if out.get(slug, {}).get("news") and out[slug].get("query") == query:
            continue
        try:
            news = gdelt_monthly(query)
        except Exception as e:  # one failed search must not stop the others
            print(f"{slug}: GDELT failed: {e}")
            news = {}
        views: dict[str, int] = defaultdict(int)
        for a in articles:
            try:
                for m, v in wiki_monthly(a).items():
                    views[m] += v
            except Exception as e:
                print(f"{slug}: Wikipedia {a} failed: {e}")
        out[slug] = {"query": query, "articles": articles, "news": news, "views": dict(sorted(views.items()))}
        print(f"{slug}: {len(news)} news months, {len(views)} view months")
        time.sleep(GDELT_PAUSE)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, indent=1))
    print(f"saved {OUT}")


if __name__ == "__main__":
    main()
