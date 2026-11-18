"""LinkedIn post #2 image: which sectors rewrote their supply chain risks.

Usage (from the project folder):
    uv run python pipeline/chart_supply_sectors.py            # warm look
    uv run python pipeline/chart_supply_sectors.py light      # another look: light, dark or warm

[CODE] No AI here. Reads the labels made by label_all.py [AI] and draws a
1080 x 1350 PNG: one row per sector, a big number (the share of the sector's
new or rewritten risk paragraphs that are about supply chain), and under it
each company with its own count. Every number is read from the data files.
"""

import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from chart_supply_shift import DEFAULT_LOOK, LOOKS, OUT, brand, fonts
from chart_week2 import counts_for, current_labels
from companies import COMPANIES
from config import PROJECT_NAME

TOPIC = "supply-chain"
# Sectors with only 1-2 companies and very few rewritten paragraphs are shown
# together: on their own, "Materials 0%" would be 0 of 1 paragraph.
MERGE = {"Energy": "Energy, power & materials", "Utilities": "Energy, power & materials",
         "Materials": "Energy, power & materials"}
TWIST_SECTORS = ("Financials", "Health care")


def paragraphs(ticker: str) -> list[dict]:
    """Labels of the company's current new/changed paragraphs (see current_labels)."""
    return current_labels(ticker)[0]


def collect():
    counts = counts_for(TOPIC)  # also warns if a company is not fully labelled
    totals = {t: len(paragraphs(t)) for t in COMPANIES}

    groups = {}  # row name -> list of tickers
    for ticker, (_, sector) in COMPANIES.items():
        groups.setdefault(MERGE.get(sector, sector), []).append(ticker)

    rows = []
    for name, tickers in groups.items():
        hits, total = sum(counts[t] for t in tickers), sum(totals[t] for t in tickers)
        tickers.sort(key=lambda t: counts[t], reverse=True)
        rows.append((name, hits / total, hits, total, [(COMPANIES[t][0], counts[t]) for t in tickers]))
    rows.sort(key=lambda r: r[1], reverse=True)

    average = sum(counts.values()) / sum(totals.values())
    for name, share, hits, total, _ in rows:
        print(f"  {name:<28} {hits:>3} of {total:>3}  {share:>4.0%}")
    print(f"  {'All 30 companies':<28} {sum(counts.values()):>3} of {sum(totals.values()):>3}  {average:>4.0%}")

    # The twist: banks and drug makers DID rewrite their risks, mostly about laws.
    low = [p for t, (_, s) in COMPANIES.items() if s in TWIST_SECTORS for p in paragraphs(t)]
    rules = sum(1 for p in low if "regulation-legal" in p["topics"])
    print(f"  {' + '.join(TWIST_SECTORS)}: {rules} of {len(low)} paragraphs about laws and rules")
    return rows, average, rules, len(low)


def draw(look: str, rows, average: float, rules: int, rules_total: int) -> Path:
    c = LOOKS[look]
    plt.rcParams.update({"font.family": c["font"], "figure.facecolor": c["paper"],
                         "text.color": c["ink"]})
    fig = plt.figure(figsize=(7.2, 9.0), dpi=150)  # 1080 x 1350 px
    L, R = 0.075, 0.925
    title, num, small = fonts(c)

    fig.text(L, 0.94, "Plane and chip makers\nrewrote their supply chain\nrisks. Banks and drug makers\nbarely did.",
             fontsize=24, weight="semibold", va="top", linespacing=1.12, family=title)
    fig.text(L, 0.745, "Share of each sector's new or rewritten risk paragraphs\n"
                       "that are about supply chain, this year vs last year.",
             fontsize=11.5, color=c["ink_2"], va="top", linespacing=1.4)

    # One row per sector: big share on the left, sector and its companies on the right.
    top, step = 0.645, 0.058
    for k, (name, share, hits, total, companies) in enumerate(rows):
        y = top - k * step
        color = c["up"] if share > average else c["flat"]
        fig.text(L, y, f"{share:.0%}", fontsize=26, color=color, weight="semibold", va="center",
                 family=num)
        fig.text(L + 0.20, y + 0.012, name, fontsize=13.5, weight="semibold", va="center")
        fig.text(L + 0.20, y - 0.015, "  ·  ".join(f"{n} {v}" for n, v in companies),
                 fontsize=9, color=c["ink_2"], va="center")
        if k < len(rows) - 1:
            fig.add_artist(plt.Line2D([L, R], [y - step / 2, y - step / 2], color=c["line"], lw=1))

    # The twist, in plain words.
    y = top - len(rows) * step + 0.005
    fig.add_artist(plt.Line2D([L, R], [y + 0.02, y + 0.02], color=c["ink"], lw=1.2))
    fig.text(L, y, "The twist", fontsize=12, color=c["up"], weight="semibold", va="top")
    fig.text(L, y - 0.028,
             f"Banks and drug makers did rewrite their risks, mostly about\n"
             f"laws and rules: {rules} of their {rules_total} rewritten paragraphs.",
             fontsize=11.5, color=c["ink"], va="top", linespacing=1.4)

    fig.text(L, 0.035, f"{c.get('up_word', 'Green')} = above the average of all 30 companies ({average:.0%}). "
                       "Number after a company = its supply chain paragraphs.",
             fontsize=7.5, color=c["muted"])
    fig.text(L, 0.018, "Source: risk sections of annual reports (Form 10-K). Topics labelled by AI (Gemini).",
             fontsize=7.5, color=c["muted"])
    brand(fig, c, R, 0.018)

    OUT.mkdir(parents=True, exist_ok=True)
    suffix = "" if look == DEFAULT_LOOK else f"_{look}"
    path = OUT / f"week2_supply-chain-sectors{suffix}.png"
    fig.savefig(path)
    plt.close(fig)
    print("Saved:", path)
    return path


if __name__ == "__main__":
    data = collect()
    for look in sys.argv[1:] or [DEFAULT_LOOK]:
        draw(look, *data)
