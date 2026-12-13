"""How loud each risk was in the world's news, per month and per year (prototype).

For the "what companies said vs what the world talked about" chapter of the year page
(docs/proposals/2026-12-year-in-risk.md). Nothing is written to the database yet.

Usage (from the project folder):
    uv run python pipeline/world_attention.py

Sources (all free). Every news number is a share, so a busier news year does not inflate it:
  1. [EXTERNAL] GDELT DOC API (no key): share of all news articles in the world that match a
                search, per day -> monthly averages. Main measure. One request a minute (GDELT throttles bursts).
  2. [EXTERNAL] GDELT, one named outlet at a time (Reuters, AP, BBC, CNBC...): matching articles
                as a share of that outlet's articles, per year. Shows who is behind the numbers.
  3. [EXTERNAL] The Guardian Open Platform (free developer key, GUARDIAN_API_KEY in .env):
                matching articles as a share of all Guardian articles, per year. 500 calls/day.
  4. [EXTERNAL] Official news-based risk indices, monthly, from their public files:
                Trade Policy Uncertainty (Caldara, Iacoviello et al., Federal Reserve Board),
                Economic Policy Uncertainty (Baker, Bloom and Davis).
  5. [CODE]     Saved to data/processed/world/attention.json.
No AI. Slow on purpose (GDELT throttles bursts): about 30 minutes for a full run. Results are
kept, so a second run only fetches what is missing.

Risks with no clean news search (competition, innovation, patents) are left out on purpose:
any search for them catches mostly unrelated news.
"""

import datetime as dt
import io
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from xlsx_lite import read_rows  # noqa: E402

OUT = Path("data/processed/world/attention.json")
UA = "RiskThermometer/0.1 (https://risk-thermometer.vercel.app)"
START, END = "20240101000000", "20261210000000"
YEARS = {"2024": ("2024-01-01", "2024-12-31"), "2025": ("2025-01-01", "2025-12-31"),
         "2026": ("2026-01-01", "2026-12-09")}  # 2026 = up to the last full day fetched
GDELT_PAUSE = 60  # seconds: GDELT asks for one request every 5 seconds, and throttles bursts anyway
OUTLETS = ["bbc.com", "cnbc.com"]  # named outlets counted through GDELT (Reuters and AP: GDELT has almost none of their recent articles)

# topic slug -> news search (same words for GDELT and the Guardian, so they can be compared)
SEARCHES = {
    "artificial-intelligence": '"artificial intelligence"',
    "tariffs-trade": "tariffs",
    "geopolitics": '(war OR sanctions OR "military strikes")',
    "cybersecurity": '(cyberattack OR ransomware OR "data breach")',
    "supply-chain": '"supply chain"',
    "regulation-legal": '(antitrust OR "class action" OR regulators)',
    "macroeconomy": "(recession OR inflation)",
    "financial": '("interest rates" OR "bond market")',
    "energy-commodities": '("oil prices" OR "rare earths" OR "copper prices")',
    "climate-environment": '(hurricane OR wildfire OR flooding OR "climate change")',
    "health-crises": '(pandemic OR outbreak OR measles OR "bird flu")',
    "talent-labor": '(layoffs OR "labor strike" OR "labor shortage")',
    "tax": '("corporate tax" OR "tax cuts" OR "tax law")',
    "product-quality": '("product recall" OR recall)',
}

# official monthly indices: name -> (file URL, sheet, date column, value column, related risk or None)
OFFICIAL = {
    "Trade Policy Uncertainty": ("https://www.matteoiacoviello.com/tpu_files/tpu_web_latest.xlsx", 3, 0, 4, "tariffs-trade"),
    "Economic Policy Uncertainty": ("https://www.policyuncertainty.com/media/US_Policy_Uncertainty_Data.xlsx", 1, None, 2, None),
}


def get(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read()


def gdelt(query: str, mode: str) -> list[dict]:
    """Daily GDELT timeline. On "too many requests" (429 or the plain-text warning) it waits
    30, 60, 90, then 120 seconds and tries again."""
    qs = urllib.parse.urlencode({"query": query, "mode": mode, "format": "json",
                                 "startdatetime": START, "enddatetime": END, "timelinesmooth": 0})
    for attempt in range(5):
        try:
            body = get(f"https://api.gdeltproject.org/api/v2/doc/doc?{qs}")
            if body.lstrip().startswith(b"{"):
                timeline = json.loads(body).get("timeline") or []
                return timeline[0]["data"] if timeline else []
            if b"limit requests" not in body or attempt == 4:
                raise RuntimeError(body[:120].decode(errors="replace"))
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 4:
                raise
        time.sleep(30 * (attempt + 1))
    return []


def gdelt_monthly(query: str) -> dict[str, float]:
    """Share (%) of world news matching the search, averaged per month: {"2025-03": 0.41, ...}."""
    by_month: dict[str, list[float]] = defaultdict(list)
    for p in gdelt(query, "timelinevol"):
        by_month[f"{p['date'][:4]}-{p['date'][4:6]}"].append(p["value"])
    return {m: round(sum(v) / len(v), 4) for m, v in sorted(by_month.items())}


def gdelt_yearly_counts(query: str) -> dict[str, int]:
    """Number of matching articles per year: {"2024": 812, ...}."""
    out: dict[str, int] = defaultdict(int)
    for p in gdelt(query, "timelinevolraw"):
        out[p["date"][:4]] += int(p["value"])
    return dict(out)


def guardian_count(query: str | None, year: str) -> int:
    """Guardian articles in that year matching the search (all articles if query is None)."""
    key = os.environ["GUARDIAN_API_KEY"]
    params = {"from-date": YEARS[year][0], "to-date": YEARS[year][1], "page-size": 1, "api-key": key}
    if query:
        params["q"] = query
    time.sleep(1.1)  # free key: at most 1 call per second
    return json.loads(get("https://content.guardianapis.com/search?" + urllib.parse.urlencode(params)))["response"]["total"]


def excel_month(v) -> str | None:
    """Excel day number (46327.0) -> '2026-11'."""
    if not isinstance(v, float):
        return None
    d = dt.date(1899, 12, 30) + dt.timedelta(days=int(v))
    return f"{d.year}-{d.month:02d}"


def official_monthly(url: str, sheet: int, date_col, value_col: int) -> dict[str, float]:
    rows = read_rows(io.BytesIO(get(url)), sheet)
    out = {}
    for r in rows:
        if len(r) <= value_col or not isinstance(r[value_col], float):
            continue
        if date_col is None:  # separate Year and Month columns
            try:
                m = f"{int(float(r[0]))}-{int(r[1]):02d}"
            except (TypeError, ValueError):
                continue
        else:
            m = excel_month(r[date_col])
        if m and m >= "2024-01":
            out[m] = round(r[value_col], 2)
    return dict(sorted(out.items()))


def load_env() -> None:
    env = Path(".env")
    if env.exists():
        for line in env.read_text().splitlines():
            k, _, v = line.partition("=")
            if k.strip() and not line.startswith("#"):
                os.environ.setdefault(k.strip(), v.strip().strip("\"'"))


def save(out: dict) -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, indent=1))


def main() -> None:
    load_env()
    out = json.loads(OUT.read_text()) if OUT.exists() else {}
    topics = out.setdefault("topics", {k: v for k, v in out.items() if k in SEARCHES})
    for k in list(out):
        if k in SEARCHES:
            del out[k]

    # 1. GDELT, all of the world's news, monthly
    for slug, query in SEARCHES.items():
        t = topics.setdefault(slug, {})
        t.pop("views", None), t.pop("articles", None)  # Wikipedia is not a source
        if t.get("news") and t.get("query") == query:
            continue
        try:
            t["news"], t["query"] = gdelt_monthly(query), query
            print(f"{slug}: GDELT {len(t['news'])} months")
        except Exception as e:  # one failed search must not stop the others
            print(f"{slug}: GDELT failed: {e}")
        save(out)
        time.sleep(GDELT_PAUSE)

    # 2. The Guardian, yearly share of all its articles
    if os.environ.get("GUARDIAN_API_KEY"):
        totals = out.setdefault("guardian_totals", {})
        for y in YEARS:
            if y not in totals:
                totals[y] = guardian_count(None, y)
        for slug, query in SEARCHES.items():
            g = topics[slug].setdefault("guardian", {})
            for y in YEARS:
                if y not in g:
                    g[y] = guardian_count(query, y)
            print(f"{slug}: Guardian {g}")
        save(out)
    else:
        print("GUARDIAN_API_KEY missing in .env: Guardian skipped")

    # 3. Named outlets through GDELT, yearly counts (and each outlet's total to make shares)
    outlet_totals = out.setdefault("outlet_totals", {})
    for o in OUTLETS:
        if o not in outlet_totals:
            try:
                outlet_totals[o] = gdelt_yearly_counts(f"domainis:{o}")
                print(f"{o}: total {outlet_totals[o]}")
            except Exception as e:
                print(f"{o}: total failed: {e}")
            save(out)
            time.sleep(GDELT_PAUSE)
        for slug, query in SEARCHES.items():
            oc = topics[slug].setdefault("outlets", {})
            if o in oc:
                continue
            try:
                oc[o] = gdelt_yearly_counts(f"{query} domainis:{o}")
                print(f"{slug} @ {o}: {oc[o]}")
            except Exception as e:
                print(f"{slug} @ {o}: failed: {e}")
            save(out)
            time.sleep(GDELT_PAUSE)

    # 4. Official indices (always fetched again: they are small and updated monthly)
    out["official"] = {}
    for name, (url, sheet, dcol, vcol, slug) in OFFICIAL.items():
        try:
            out["official"][name] = {"risk": slug, "url": url, "monthly": official_monthly(url, sheet, dcol, vcol)}
            print(f"{name}: {len(out['official'][name]['monthly'])} months")
        except Exception as e:
            print(f"{name}: failed: {e}")
    out["fetched"] = dt.date.today().isoformat()
    save(out)
    print(f"saved {OUT}")


if __name__ == "__main__":
    main()
