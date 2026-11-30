"""Make the Week 1 images for LinkedIn, in a warm editorial style.

Usage (from the project folder):
    uv run python pipeline/chart.py AAPL 2025 2026

[CODE] No AI here. Two PNG images, 1080 x 1350 px (4:5 portrait, the size
that takes the most space in the LinkedIn feed):
  1. A "headline card": how often "artificial intelligence" appears in each
     year's risk section (a plain word count), plus a quote of the new AI risk.
  2. Which topics the new/changed paragraphs are about
     (from classify.py's labels; "other" is internal only, see decision 002).

Every number and quote is read from the data files, never typed by hand.
"""

import json
import re
import sys
import textwrap
from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # draw to files, no window
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

from config import PROJECT_NAME
from topics import DISPLAY_NAMES

OUT = Path("private/linkedin/images")

# Readers know "Apple", not "AAPL". Unknown tickers fall back to the ticker.
COMPANY_NAMES = {"AAPL": "Apple"}

# Warm editorial palette: cream paper, dark ink, one deep-red accent.
PAPER = "#f6f1e7"
INK = "#1f1c18"
INK_2 = "#5c554b"
MUTED = "#8f877a"
RULE = "#d9d0c1"
CONTEXT = "#cfc5b4"   # bars that are context
ACCENT = "#a8322d"    # the point of the image

SERIF = ["Georgia", "DejaVu Serif"]
SANS = ["Segoe UI", "DejaVu Sans"]
SIZE = (7.2, 9.0)     # inches; x 150 dpi = 1080 x 1350 px
DPI = 150

plt.rcParams.update({"figure.facecolor": PAPER, "axes.facecolor": PAPER, "text.color": INK})


def company(ticker: str) -> str:
    return COMPANY_NAMES.get(ticker, ticker)


def count_ai(ticker: str, year: str) -> int:
    text = Path(f"data/raw/{ticker}/{year}.txt").read_text(encoding="utf-8")
    return len(re.findall(r"artificial intelligence", text, flags=re.IGNORECASE))


def new_ai_title(ticker: str, new_year: str, words: int = 13) -> str:
    """The first NEW risk title about AI, cut to its first few words."""
    labelled = json.loads(
        Path(f"data/processed/{ticker}_{new_year}_topics.json").read_text(encoding="utf-8")
    )
    for p in labelled:
        if p["status"] == "new" and p["kind"] == "title" and p["text"].lower().startswith("issues related to artificial"):
            return " ".join(p["text"].split()[:words]).rstrip(",.;") + "…"
    for p in labelled:  # fallback: any new title that mentions AI
        if p["status"] == "new" and p["kind"] == "title" and "artificial intelligence" in p["text"].lower():
            return " ".join(p["text"].split()[:words]).rstrip(",.;") + "…"
    return ""


def frame(fig, kicker: str, source: str) -> None:
    """The parts every image shares: small red label on top, footer at the bottom."""
    fig.text(0.08, 0.945, kicker.upper(), fontfamily=SANS, fontsize=10.5,
             weight="bold", color=ACCENT)
    fig.add_artist(Rectangle((0.08, 0.93), 0.84, 0.0016, color=INK, transform=fig.transFigure))
    fig.add_artist(Rectangle((0.08, 0.075), 0.84, 0.001, color=RULE, transform=fig.transFigure))
    fig.text(0.08, 0.045, source, fontfamily=SANS, fontsize=9, color=MUTED)
    fig.text(0.92, 0.045, PROJECT_NAME, fontfamily=SANS, fontsize=9, color=MUTED,
             ha="right", weight="bold")


def card_ai_mentions(ticker: str, old_year: str, new_year: str) -> Path:
    old, new = count_ai(ticker, old_year), count_ai(ticker, new_year)
    name = company(ticker)
    fig = plt.figure(figsize=SIZE, dpi=DPI)
    frame(fig, f"Risk factors · {name} annual report",
          "Source: SEC EDGAR, Form 10-K, Item 1A. A plain word count, not AI-generated.")

    # Headline
    fig.text(0.08, 0.895, f"{name}'s risk report\nsuddenly has a lot\nto say about AI",
             fontfamily=SERIF, fontsize=31, weight="bold", va="top", linespacing=1.15)

    # The numbers: old (gray) -> new (red, huge)
    # (baseline at y=0.50; year labels sit BELOW the numbers, never beside them)
    fig.text(0.08, 0.50, str(old), fontfamily=SERIF, fontsize=96, weight="bold", color=CONTEXT)
    fig.text(0.315, 0.53, "→", fontfamily=SANS, fontsize=48, color=MUTED)
    fig.text(0.47, 0.50, str(new), fontfamily=SERIF, fontsize=150, weight="bold", color=ACCENT)
    # Georgia's "old-style" 4 and 5 hang below the baseline, so the labels go lower.
    fig.text(0.085, 0.42, old_year, fontfamily=SANS, fontsize=13, color=MUTED, weight="bold")
    fig.text(0.48, 0.42, new_year, fontfamily=SANS, fontsize=13, color=ACCENT, weight="bold")
    fig.text(0.08, 0.385, f'times the words "artificial intelligence" appear\nin the risks {name} officially discloses to investors',
             fontfamily=SANS, fontsize=12.5, color=INK_2, va="top", linespacing=1.35)

    # Quote of the new risk, with a red bar on the left
    quote = new_ai_title(ticker, new_year)
    if quote:
        fig.add_artist(Rectangle((0.08, 0.14), 0.006, 0.135, color=ACCENT, transform=fig.transFigure))
        fig.text(0.11, 0.275, "\n".join(textwrap.wrap(f"“{quote}”", 46)),
                 fontfamily=SERIF, fontsize=14.5, style="italic", color=INK, va="top", linespacing=1.35)
        fig.text(0.11, 0.15, f"A brand-new risk in {name}'s {new_year} report",
                 fontfamily=SANS, fontsize=10.5, color=MUTED)

    path = OUT / f"{ticker}_{new_year}_ai_mentions.png"
    fig.savefig(path)
    plt.close(fig)
    return path


def chart_topics(ticker: str, new_year: str, top: int = 9) -> Path:
    labelled = json.loads(
        Path(f"data/processed/{ticker}_{new_year}_topics.json").read_text(encoding="utf-8")
    )
    total = len(labelled)
    counts: dict[str, int] = {}
    for p in labelled:
        for t in p["topics"]:
            if t != "other":  # internal only (decision 002)
                counts[t] = counts.get(t, 0) + 1
    ranked = sorted(counts.items(), key=lambda kv: kv[1], reverse=True)[:top]
    ranked.reverse()  # biggest at the top of a horizontal bar chart

    names = [DISPLAY_NAMES[t] for t, _ in ranked]
    values = [n for _, n in ranked]
    colors = [ACCENT if t == "artificial-intelligence" else CONTEXT for t, _ in ranked]

    name = company(ticker)
    fig = plt.figure(figsize=SIZE, dpi=DPI)
    frame(fig, f"Risk factors · {name} annual report",
          "Source: SEC EDGAR, Form 10-K. Topics labelled by Gemini, checked by code.")
    fig.text(0.08, 0.895, f"What {name} rewrote\nin its list of risks",
             fontfamily=SERIF, fontsize=31, weight="bold", va="top", linespacing=1.15)
    fig.text(0.08, 0.765,
             f"Share of the {total} paragraphs that are new or changed\n"
             f"in {new_year}, by topic. A paragraph can touch up to 3 topics.",
             fontfamily=SANS, fontsize=12.5, color=INK_2, va="top", linespacing=1.35)

    ax = fig.add_axes([0.08, 0.11, 0.84, 0.58])
    ax.barh(range(len(values)), values, color=colors, height=0.28)
    for y, (label, v, c) in enumerate(zip(names, values, colors)):
        is_accent = c == ACCENT
        # label above each bar, value at its end: easy to read on a phone
        ax.text(0, y + 0.19, label, fontfamily=SANS, fontsize=12.5, va="bottom",
                color=ACCENT if is_accent else INK, weight="bold" if is_accent else "normal")
        ax.text(v + max(values) * 0.02, y, f"{v / total:.0%}", fontfamily=SANS, fontsize=12.5,
                va="center", color=ACCENT if is_accent else INK_2, weight="bold")
    ax.set_xlim(0, max(values) * 1.15)
    ax.set_ylim(-0.5, len(values) - 0.1)
    ax.axis("off")

    path = OUT / f"{ticker}_{new_year}_topics.png"
    fig.savefig(path)
    plt.close(fig)
    return path


if __name__ == "__main__":
    ticker, old_year, new_year = sys.argv[1].upper(), sys.argv[2], sys.argv[3]
    OUT.mkdir(parents=True, exist_ok=True)
    print("Saved:", card_ai_mentions(ticker, old_year, new_year))
    print("Saved:", chart_topics(ticker, new_year))
