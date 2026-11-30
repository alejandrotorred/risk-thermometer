"""LinkedIn post #2 image: supply chain worries are changing.

Usage (from the project folder):
    uv run python pipeline/chart_supply_shift.py            # the chosen look (warm)
    uv run python pipeline/chart_supply_shift.py dark       # another look: light, dark or warm

[CODE] No AI here: plain word counts in the Risk Factors text of the 30
companies, previous 10-K vs latest 10-K. Draws a 1080 x 1350 PNG made to
be read in 5 seconds by anyone: one row per theme, a big arrow and number
(how much more or less companies write about it), and a plain explanation.
No axes, no scales. Every number is read from the data files.
"""

import re
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from companies import COMPANIES
from config import PROJECT_NAME

RAW = Path("data/raw")
OUT = Path("private/linkedin/images")

# Theme: (search pattern, plain-language explanation). Order = order on the image.
THEMES = {
    "Data centers": (r"data cent(?:er|re)s?", "the huge buildings of computers that run AI"),
    "Tariffs": (r"tariffs?", "taxes on imported goods"),
    "Export controls": (r"export controls?", "limits on selling chips and tech abroad"),
    "Supply chain (in general)": (r"supply chains?", "about the same as the year before"),
    "COVID / pandemic": (r"pandemic|COVID", "slowly leaving the risk lists"),
}

# The look I chose for post #2 (session 4c). It gets the main file name.
DEFAULT_LOOK = "warm"

# Looks: colors, font and arrow symbols. Only these values change between looks.
LOOKS = {
    "light": dict(paper="#fcfcfb", ink="#0b0b0b", ink_2="#52514e", muted="#8a8984",
                  line="#e2e1dc", up="#2a78d6", down="#8a8984", flat="#8a8984",
                  font=["Segoe UI", "DejaVu Sans"], arrows=("↑", "↓", "→")),
    "dark": dict(paper="#141413", ink="#f0efec", ink_2="#c3c2b7", muted="#8f8e86",
                 line="#2e2d2a", up="#4c9bf0", down="#9a9990", flat="#9a9990",
                 font=["Segoe UI", "DejaVu Sans"], arrows=("↑", "↓", "→")),
    "warm": dict(paper="#faf5ec", ink="#2b2620", ink_2="#6b6155", muted="#9c9285",
                 line="#e8dfd0", up="#2f9461", down="#e0674f", flat="#9c9285",
                 font=["Century Gothic", "Segoe UI", "DejaVu Sans"], arrows=("▲", "▼", "●")),
    # The website's look (web/app/globals.css): night background, thermal heat colours.
    # Rising risk = hot (orange, --heat-4), falling = cool (sky blue, --heat-2).
    # The site's fonts (Bricolage Grotesque, Public Sans) are not installed on Windows,
    # so the closest built-in ones are used: Bahnschrift (condensed) for titles and numbers.
    "web": dict(paper="#080c1c", ink="#e9edf7", ink_2="#8790ae", muted="#5e678a",
                line="#1c2448", up="#f97316", down="#0ea5e9", flat="#8790ae",
                font=["Segoe UI", "DejaVu Sans"], title_font=["Segoe UI Black", "Segoe UI"],
                num_font=["Bahnschrift", "Segoe UI"], small_font=["Cascadia Mono", "Consolas"],
                arrows=("▲", "▼", "●"), up_word="Orange",
                heat=["#10b981", "#0ea5e9", "#eab308", "#f97316", "#ef4444"]),
}


def fonts(c: dict) -> tuple[list, list, list]:
    """Title, number and small-print fonts of a look (older looks use one font for all)."""
    return (c.get("title_font", c["font"]), c.get("num_font", c["font"]),
            c.get("small_font", c["font"]))


def brand(fig, c: dict, x: float, y: float) -> None:
    """Project name at the bottom right. The web look also gets the site's 5-step heat
    scale (cold to very hot) as a small strip in the top-left corner, above the title."""
    _, _, small = fonts(c)
    fig.text(x, y, PROJECT_NAME, fontsize=8, color=c["muted"], ha="right", family=small)
    for k, colour in enumerate(c.get("heat", [])):
        fig.add_artist(plt.Rectangle((0.075 + k * 0.034, 0.968), 0.03, 0.006,
                                     color=colour, transform=fig.transFigure))


def two_years(ticker: str) -> tuple[str, str]:
    """Text of the previous and the latest Risk Factors section."""
    years = sorted(p.stem for p in (RAW / ticker).glob("*.txt"))[-2:]
    return tuple((RAW / ticker / f"{y}.txt").read_text(encoding="utf-8") for y in years)


def collect() -> tuple[list[tuple[str, str, float]], int, int]:
    texts = {t: two_years(t) for t in COMPANIES}

    def mentions(pattern: str, which: int) -> int:
        return sum(len(re.findall(pattern, texts[t][which], re.I)) for t in COMPANIES)

    rows = []
    for name, (pattern, explain) in THEMES.items():
        a, b = mentions(pattern, 0), mentions(pattern, 1)
        rows.append((name, explain, b / a - 1))
        print(f"  {name:<26} {a:>4} -> {b:>4} ({b / a - 1:+.0%})")

    minerals = r"rare earths?|critical minerals?"
    before = sum(1 for t in COMPANIES if re.search(minerals, texts[t][0], re.I))
    after = sum(1 for t in COMPANIES if re.search(minerals, texts[t][1], re.I))
    print(f"  Critical minerals: {before} -> {after} companies")
    return rows, before, after


def draw(look: str, rows, before: int, after: int) -> Path:
    c = LOOKS[look]
    plt.rcParams.update({"font.family": c["font"], "figure.facecolor": c["paper"],
                         "text.color": c["ink"]})
    fig = plt.figure(figsize=(7.2, 9.0), dpi=150)  # 1080 x 1350 px
    L, R = 0.075, 0.925
    up_arrow, down_arrow, flat_arrow = c["arrows"]
    title, num, small = fonts(c)

    fig.text(L, 0.935, "Big US companies are\nworried about new things",
             fontsize=27, weight="semibold", va="top", linespacing=1.1, family=title)
    fig.text(L, 0.80, "How much more (or less) 30 big US companies write\n"
                      "about each risk, compared with last year.",
             fontsize=12, color=c["ink_2"], va="top", linespacing=1.4)

    # One row per theme: big arrow + number on the left, name and meaning on the right.
    top, step = 0.70, 0.105
    for k, (name, explain, change) in enumerate(rows):
        y = top - k * step
        flat = abs(change) < 0.06
        if flat:
            color, arrow, number = c["flat"], flat_arrow, "same"
        elif change > 0:
            color, arrow, number = c["up"], up_arrow, f"{change:.0%}"
        else:
            color, arrow, number = c["down"], down_arrow, f"{-change:.0%}"
        arrow_size = 30 if arrow in "↑↓→" else 20  # the filled shapes look bigger
        fig.text(L, y, arrow, fontsize=arrow_size, color=color, weight="bold", va="center")
        fig.text(L + 0.075, y, number, fontsize=30, color=color, weight="semibold", va="center",
                 family=num)
        fig.text(L + 0.33, y + 0.016, name, fontsize=15, weight="semibold", va="center")
        fig.text(L + 0.33, y - 0.019, explain, fontsize=12, color=c["ink_2"], va="center")
        if k < len(rows) - 1:
            fig.add_artist(plt.Line2D([L, R], [y - step / 2, y - step / 2], color=c["line"], lw=1))

    # One "new this year" line in plain words.
    y = top - len(rows) * step - 0.01
    fig.add_artist(plt.Line2D([L, R], [y + 0.035, y + 0.035], color=c["ink"], lw=1.2))
    fig.text(L, y, "New on the list", fontsize=12, color=c["up"], weight="semibold", va="top")
    fig.text(L, y - 0.032,
             f"Rare earths and critical minerals (metals for chips, batteries\n"
             f"and magnets): {before} company last year, {after} this year.",
             fontsize=12, color=c["ink"], va="top", linespacing=1.4)

    fig.text(L, 0.035, "Source: risk sections of annual reports (Form 10-K). Word counts.",
             fontsize=8.5, color=c["muted"])
    brand(fig, c, R, 0.035)

    OUT.mkdir(parents=True, exist_ok=True)
    suffix = "" if look == DEFAULT_LOOK else f"_{look}"
    path = OUT / f"week2_supply-chain-shift{suffix}.png"
    fig.savefig(path)
    plt.close(fig)
    print("Saved:", path)
    return path


if __name__ == "__main__":
    rows, before, after = collect()
    for look in sys.argv[1:] or [DEFAULT_LOOK]:
        draw(look, rows, before, after)
