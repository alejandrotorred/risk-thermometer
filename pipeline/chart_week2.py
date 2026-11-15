"""Week 2 images for LinkedIn: one topic across the 30 companies, by sector.

Usage (from the project folder):
    uv run python pipeline/chart_week2.py                      # AI + supply chain
    uv run python pipeline/chart_week2.py tariffs-trade        # any topic slug

[CODE] No AI here. Reads the labels made by label_all.py
(data/processed/topics/<TICKER>.json) and draws one 1080 x 1350 PNG per topic:
for every company, how many of its NEW or REWRITTEN risk paragraphs (this
10-K vs the previous one) the AI labelled with that topic. Companies are
grouped by sector. Same editorial style as chart.py (post #1).

Every number is computed from the data files, never typed by hand.
"""

import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from chart import ACCENT, CONTEXT, DPI, INK, INK_2, MUTED, OUT, SANS, SERIF, SIZE, frame
from classify import SEND_TO_LLM
from companies import COMPANIES
from normalize import paragraph_hash
from topics import DISPLAY_NAMES

PROCESSED = Path("data/processed")
TOPICS_DIR = PROCESSED / "topics"
SUMMARY_DIR = PROCESSED / "summary"

# Headline per topic (plain language). {n} and {total} are filled in from the data.
HEADLINES = {
    "artificial-intelligence": "{n} of {total} big US companies\nadded or rewrote AI risks\nthis year",
    "supply-chain": "{n} of {total} big US companies\nadded or rewrote supply\nchain risks this year",
}
DEFAULT_HEADLINE = "{n} of {total} big US companies\nadded or rewrote risks about\n{name} this year"


def current_labels(ticker: str) -> tuple[list[dict], int]:
    """Labels of the company's CURRENT new/changed paragraphs, and how many are missing.

    The labels file can hold more than that: labels for unchanged/minor paragraphs
    (label_all.py --all) and old labels for text that no longer exists (e.g. page-break
    fragments removed by a fix). So we start from the comparison, not from the file.
    Labels are stored per unique text (hash): a sentence repeated in the 10-K counts once.
    """
    path = TOPICS_DIR / f"{ticker}.json"
    labels = json.loads(path.read_text(encoding="utf-8"))["paragraphs"] if path.exists() else {}
    summary = json.loads((SUMMARY_DIR / f"{ticker}.json").read_text(encoding="utf-8"))
    comparison = json.loads((PROCESSED / f"{ticker}_{summary['old_year']}_"
                             f"{summary['new_year']}.json").read_text(encoding="utf-8"))
    unique_texts = {paragraph_hash(r["new"]["text"])
                    for r in comparison if r["status"] in SEND_TO_LLM}
    found = [labels[h] for h in unique_texts if h in labels and not labels[h]["error"]]
    return found, len(unique_texts) - len(found)


def counts_for(topic: str) -> dict[str, int]:
    """ticker -> number of new/changed paragraphs labelled with `topic`."""
    counts, incomplete = {}, []
    for ticker in COMPANIES:
        paragraphs, missing = current_labels(ticker)
        counts[ticker] = sum(1 for p in paragraphs if topic in p["topics"])
        if missing:
            incomplete.append(f"{ticker} ({missing})")
    if incomplete:
        print(f"  WARNING: not fully labelled yet ({len(incomplete)}): {', '.join(incomplete)}. "
              "Run label_all.py first; do NOT post this image.")
    return counts


def chart_topic(topic: str) -> Path:
    counts = counts_for(topic)
    total = len(counts)
    n = sum(1 for v in counts.values() if v > 0)
    name = DISPLAY_NAMES[topic]

    # One block per sector: a heading row, then its companies (biggest first).
    blocks = []
    for sector in dict.fromkeys(s for _, s in COMPANIES.values()):
        members = [t for t, (_, s) in COMPANIES.items() if s == sector and t in counts]
        if members:
            block = [("sector", sector.upper(), None)]
            block += [("company", COMPANIES[t][0], counts[t])
                      for t in sorted(members, key=lambda t: counts[t], reverse=True)]
            blocks.append(block)
    # Two columns (30 companies + headings don't fit in one): split the sectors
    # where both columns get about the same number of rows.
    sizes = [len(b) for b in blocks]
    split = min(range(1, len(blocks) + 1),
                key=lambda k: abs(sum(sizes[:k]) - sum(sizes[k:])))
    columns = [sum(blocks[:split], []), sum(blocks[split:], [])]

    fig = plt.figure(figsize=SIZE, dpi=DPI)
    frame(fig, "Risk factors · 30 US annual reports",
          "Source: SEC EDGAR, Form 10-K, latest vs previous year. Topics labelled by Gemini.")
    headline = HEADLINES.get(topic, DEFAULT_HEADLINE).format(n=n, total=total, name=name.lower())
    fig.text(0.08, 0.905, headline, fontfamily=SERIF, fontsize=25, weight="bold",
             va="top", linespacing=1.12)
    fig.text(0.08, 0.765,
             f'New or rewritten risk paragraphs about "{name.lower()}",\n'
             "per company, compared with the year before.",
             fontfamily=SANS, fontsize=11, color=INK_2, va="top", linespacing=1.35)

    vmax = max(counts.values()) or 1
    n_rows = max(len(c) for c in columns)  # same row height in both columns
    bar_x0 = 1.15 * vmax  # left part of each column holds the company names
    for c, rows in enumerate(columns):
        ax = fig.add_axes([0.08 + c * 0.44, 0.095, 0.40, 0.63])
        for i, (kind, label, value) in enumerate(rows):
            y = n_rows - i
            if kind == "sector":
                ax.text(0, y - 0.15, label, fontfamily=SANS, fontsize=7.5, weight="bold",
                        color=MUTED, va="center")
                continue
            ax.text(0, y, label, fontfamily=SANS, fontsize=9, color=INK, va="center")
            if value:
                ax.barh(y, value, left=bar_x0, height=0.55, color=ACCENT)
                ax.text(bar_x0 + value + vmax * 0.04, y, str(value), fontfamily=SANS,
                        fontsize=9, color=INK_2, va="center", weight="bold")
            else:
                ax.text(bar_x0, y, "none", fontfamily=SANS, fontsize=8.5, color=CONTEXT,
                        va="center", style="italic")
        ax.set_xlim(0, bar_x0 + vmax * 1.25)
        ax.set_ylim(0.4, n_rows + 0.6)
        ax.axis("off")

    path = OUT / f"week2_{topic}.png"
    fig.savefig(path)
    plt.close(fig)
    return path


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for topic in sys.argv[1:] or ["artificial-intelligence", "supply-chain"]:
        print("Saved:", chart_topic(topic))
