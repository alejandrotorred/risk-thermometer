"""Health check: does each company's downloaded data look normal? (decision 004)

Usage (from the project folder):
    uv run python pipeline/health.py            # every company with data on disk
    uv run python pipeline/health.py KO DOW     # some

[CODE] No AI, no internet. Reads what batch.py saved and flags anything strange,
so a broken company goes to a "needs a look" list instead of the database.
With 500 companies we cannot read every file by hand; these rules do the first look.

Limits were set from the 30 companies of Week 2 (all of them pass), with a wide
safety margin. Real ranges seen there (2026-11-17):
  Item 1A size      27,000 - 196,000 characters
  paragraphs        30 - 208 in the latest 10-K
  longest paragraph 7,700 characters
  share "new"       0% - 19%
Writes data/processed/health.json.
"""

import json
import sys
from pathlib import Path

RAW = Path("data/raw")
PROCESSED = Path("data/processed")

MIN_CHARS, MAX_CHARS = 10_000, 400_000   # tiny = probably not the real section
MIN_PARAS, MAX_PARAS = 20, 400
MAX_PARA_CHARS = 12_000                  # longer = paragraphs were not split
MAX_NEW_SHARE = 0.50                     # half the text "new" = split or match broke
MIN_BODY_SHARE = 0.40                    # mostly headings = text was cut into pieces


def check(ticker: str) -> list[str]:
    """Return the problems found for one company (empty list = healthy)."""
    summary_file = PROCESSED / "summary" / f"{ticker}.json"
    error_file = PROCESSED / "errors" / f"{ticker}.txt"
    if not summary_file.exists():
        if error_file.exists():
            return [f"pipeline error: {error_file.read_text(encoding='utf-8')[:150]}"]
        return ["not processed yet (run batch.py)"]

    s = json.loads(summary_file.read_text(encoding="utf-8"))
    old, new = s["old_year"], s["new_year"]
    problems = []

    # 1. The two years should be next to each other (2024 -> 2025), not 2022 -> 2025.
    if int(new) - int(old) != 1:
        problems.append(f"years {old} -> {new} are not consecutive")

    # 2. Size and form of the latest filing.
    meta = json.loads((RAW / ticker / f"{new}.json").read_text(encoding="utf-8"))
    if meta["form"] != "10-K":
        problems.append(f"form is {meta['form']}, not 10-K")
    if not MIN_CHARS <= meta["characters"] <= MAX_CHARS:
        problems.append(f"Item 1A has {meta['characters']:,} characters "
                        f"(normal: {MIN_CHARS:,}-{MAX_CHARS:,})")

    # 3. The paragraphs of the latest year.
    comparison = json.loads(
        (PROCESSED / f"{ticker}_{old}_{new}.json").read_text(encoding="utf-8"))
    paras = [r["new"] for r in comparison if r["new"]]
    if not MIN_PARAS <= len(paras) <= MAX_PARAS:
        problems.append(f"{len(paras)} paragraphs (normal: {MIN_PARAS}-{MAX_PARAS})")
    if paras:
        longest = max(len(p["text"]) for p in paras)
        if longest > MAX_PARA_CHARS:
            problems.append(f"longest paragraph has {longest:,} characters (split failed?)")
        body_share = sum(p["kind"] == "body" for p in paras) / len(paras)
        if body_share < MIN_BODY_SHARE:
            problems.append(f"only {body_share:.0%} body paragraphs, the rest are headings")
        new_share = s.get("new", 0) / len(paras)
        if new_share > MAX_NEW_SHARE:
            problems.append(f"{new_share:.0%} of paragraphs are 'new' (comparison broke?)")
    return problems


def main() -> None:
    tickers = [t.upper() for t in sys.argv[1:]] or sorted(
        p.name for p in RAW.iterdir() if p.is_dir())
    report = {t: check(t) for t in tickers}
    healthy = [t for t, p in report.items() if not p]
    print(f"Healthy: {len(healthy)} of {len(report)}")
    for t, problems in report.items():
        for problem in problems:
            print(f"  NEEDS A LOOK  {t:<6} {problem}")
    (PROCESSED / "health.json").write_text(json.dumps(report, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
