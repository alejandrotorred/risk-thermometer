"""Build the "companies vs the world" design preview from the downloaded news data.

    uv run python pipeline/world_preview.py

Reads  data/processed/world/attention.json     (from world_attention.py)
       data/processed/world/company_text.json  (risk paragraphs per topic, from the database)
Fills  docs/design/previews/year-2026-world.template.html  ->  year-2026-world-preview.html
[CODE] only: no AI, no network.
"""

import json
from pathlib import Path

DATA = Path("data/processed/world")
TEMPLATE = Path("docs/design/previews/year-2026-world.template.html")
OUT = Path("docs/design/previews/year-2026-world-preview.html")
OUTLET_NAMES = {"reuters.com": "Reuters", "apnews.com": "AP", "bbc.com": "BBC", "cnbc.com": "CNBC"}
MIN_ARTICLES = 30  # an outlet with fewer matching articles in a year is too thin to compare


def change(a: float, b: float) -> float | None:
    return round((b / a - 1) * 100, 1) if a else None


def year_avg(monthly: dict, year: str) -> float:
    v = [x for m, x in monthly.items() if m.startswith(year)]
    return sum(v) / len(v) if v else 0.0


def main() -> None:
    att = json.loads((DATA / "attention.json").read_text())
    comp = json.loads((DATA / "company_text.json").read_text())["topics"]
    months = sorted({m for t in att["topics"].values() for m in t.get("news", {})})
    gt, ot = att.get("guardian_totals", {}), att.get("outlet_totals", {})
    topics = []
    for slug, t in att["topics"].items():
        if slug not in comp or not t.get("news"):
            continue
        n = t["news"]
        news25 = change(year_avg(n, "2024"), year_avg(n, "2025"))
        news26 = change(year_avg(n, "2025"), year_avg(n, "2026"))
        sources = {"GDELT, world news": [news25, news26]}
        g = t.get("guardian", {})
        if g and gt:
            s = {y: g[y] / gt[y] for y in g}
            sources["The Guardian"] = [change(s["2024"], s["2025"]), change(s["2025"], s["2026"])]
        for o, c in t.get("outlets", {}).items():
            tot = ot.get(o, {})
            if min(c.get(y, 0) for y in ("2024", "2025", "2026")) < MIN_ARTICLES:
                continue
            s = {y: c[y] / tot[y] if tot.get(y) else c[y] for y in c}  # share if the outlet total is known
            sources[OUTLET_NAMES.get(o, o)] = [change(s["2024"], s["2025"]), change(s["2025"], s["2026"])]
        topics.append({"slug": slug, **comp[slug], "query": t["query"], "news25": news25, "news26": news26,
                       "monthly": n, "sources": sources})
    month_name = {m: f"{['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][int(m[5:]) - 1]} {m[:4]}" for m in months}
    official = {k: {"risk": v["risk"], "monthly": v["monthly"]} for k, v in att.get("official", {}).items()}
    W = {"topics": topics, "months": months, "monthName": month_name, "official": official,
         "fetched": att.get("fetched", ""), "outletsUsed": sorted({s for t in topics for s in t["sources"]})}
    html = TEMPLATE.read_text(encoding="utf-8").replace("/*DATA*/null", json.dumps(W, separators=(",", ":")))
    OUT.write_text(html, encoding="utf-8")
    print(f"{OUT}: {len(topics)} risks, sources: {W['outletsUsed']}")


if __name__ == "__main__":
    main()
