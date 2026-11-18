"""LinkedIn post #2 image: AI risk is spreading beyond tech companies.

Usage (from the project folder):
    uv run python pipeline/chart_ai_spread.py          # the chosen look (warm)
    uv run python pipeline/chart_ai_spread.py dark     # another look

[CODE] No AI here: plain word counts in the Risk Factors text of the 30
companies, previous 10-K vs latest 10-K. Same look as chart_supply_shift.py.

How AI is counted: "artificial intelligence" OR "AI" (capitals, whole word).
"artificial intelligence (AI)" counts ONCE, not twice (batch.py counts the two
spellings separately, so there it counts twice).

Which companies are shown is decided by a rule, not by hand: companies
OUTSIDE technology and media that barely mentioned AI last year (at most
OLD_MAX times) and mention it at least NEW_MIN times now.
"""

import re
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from chart_supply_shift import DEFAULT_LOOK, LOOKS, OUT, brand, fonts, two_years
from companies import COMPANIES
from config import PROJECT_NAME

AI = re.compile(r"artificial intelligence(?:\s*\(\s*[\"“]?AI[\"”]?\s*\))?|\bAI\b", re.I)
AI_ABBREV_CASE = re.compile(r"\bAI\b")  # "AI" must be in capitals ("ai" is not AI)
TECH = {"Technology", "Communication"}
OLD_MAX, NEW_MIN = 2, 4

# What each company does, in plain words (for readers who don't know the names).
PLAIN = {
    "XOM": "oil and gas", "CVX": "oil and gas", "NEE": "electricity",
    "UPS": "parcel delivery", "MCD": "fast food", "LIN": "industrial gases",
    "BA": "airplanes", "CAT": "construction machines", "AMT": "phone towers",
}


def ai_mentions(text: str) -> int:
    # Keep "AI" matches only when written in capitals; the long phrase in any case.
    return sum(1 for m in AI.finditer(text)
               if not m.group(0).lower() == "ai" or AI_ABBREV_CASE.fullmatch(m.group(0)))


def collect():
    counts = {}
    for t in COMPANIES:
        old, new = two_years(t)
        counts[t] = (ai_mentions(old), ai_mentions(new))
    more = sum(1 for a, b in counts.values() if b > a)
    total_old = sum(a for a, _ in counts.values())
    total_new = sum(b for _, b in counts.values())
    rows = [(t, a, b) for t, (a, b) in counts.items()
            if COMPANIES[t][1] not in TECH and a <= OLD_MAX and b >= NEW_MIN]
    rows.sort(key=lambda r: r[2], reverse=True)
    for t, (a, b) in counts.items():
        print(f"  {COMPANIES[t][0]:<22} {a:>3} -> {b:>3}")
    print(f"More AI than last year: {more} of {len(counts)}; total {total_old} -> {total_new}")
    print("Shown:", [COMPANIES[t][0] for t, _, _ in rows])
    return rows, more, len(counts)


def draw(look: str, rows, more: int, total: int):
    c = LOOKS[look]
    plt.rcParams.update({"font.family": c["font"], "figure.facecolor": c["paper"],
                         "text.color": c["ink"]})
    fig = plt.figure(figsize=(7.2, 9.0), dpi=150)  # 1080 x 1350 px
    L, R = 0.075, 0.925
    title, num, small = fonts(c)

    fig.text(L, 0.935, "AI is now a risk for oil,\npower and burger companies",
             fontsize=27, weight="semibold", va="top", linespacing=1.1, family=title)
    fig.text(L, 0.80, "How often each company mentions AI in the risk section\n"
                      "of its annual report: last year → this year.",
             fontsize=12, color=c["ink_2"], va="top", linespacing=1.4)

    top, step = 0.70, 0.098
    for k, (t, a, b) in enumerate(rows):
        y = top - k * step
        fig.text(L, y, f"{a}", fontsize=30, color=c["muted"], weight="semibold", va="center",
                 family=num)
        fig.text(L + 0.075, y, "→", fontsize=24, color=c["muted"], va="center")
        fig.text(L + 0.15, y, f"{b}", fontsize=30, color=c["up"], weight="semibold", va="center",
                 family=num)
        fig.text(L + 0.33, y + 0.016, COMPANIES[t][0], fontsize=15, weight="semibold", va="center")
        fig.text(L + 0.33, y - 0.019, PLAIN.get(t, COMPANIES[t][1].lower()),
                 fontsize=12, color=c["ink_2"], va="center")
        if k < len(rows) - 1:
            fig.add_artist(plt.Line2D([L, R], [y - step / 2, y - step / 2], color=c["line"], lw=1))

    # The big picture, in one sentence.
    y = top - len(rows) * step + 0.005
    fig.add_artist(plt.Line2D([L, R], [y + 0.02, y + 0.02], color=c["ink"], lw=1.2))
    fig.text(L, y - 0.015, "The big picture", fontsize=12, color=c["up"], weight="semibold", va="top")
    fig.text(L, y - 0.047,
             f"{more} of {total} big US companies mention AI more\nthan they did the year before.",
             fontsize=15, color=c["ink"], va="top", linespacing=1.35)

    fig.text(L, 0.035, "Source: risk sections of annual reports (Form 10-K). Word counts.",
             fontsize=8.5, color=c["muted"])
    brand(fig, c, R, 0.035)

    OUT.mkdir(parents=True, exist_ok=True)
    suffix = "" if look == DEFAULT_LOOK else f"_{look}"
    path = OUT / f"week2_ai-spread{suffix}.png"
    fig.savefig(path)
    plt.close(fig)
    print("Saved:", path)


if __name__ == "__main__":
    rows, more, total = collect()
    for look in sys.argv[1:] or [DEFAULT_LOOK]:
        draw(look, rows, more, total)
