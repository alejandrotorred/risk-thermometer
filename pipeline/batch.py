"""Run download + compare for many companies, and summarise.

Usage (from the project folder):
    uv run --env-file .env python pipeline/batch.py            # all 30 in companies.py
    uv run --env-file .env python pipeline/batch.py MSFT KO    # only some

For each company:
  1. [EXTERNAL] download its 2 latest 10-K Risk Factors (skipped if already on disk)
  2. [CODE]     compare the two years (same method as compare.py)
  3. [CODE]     count "artificial intelligence" in each year (plain word count)
No AI calls here: labelling with the LLM is a separate, later step.

One company failing (e.g. no Risk Factors found) does not stop the others.
Writes data/processed/batch_summary.json and prints a table.
"""

import json
import re
import sys
import time
from pathlib import Path

from companies import COMPANIES
from compare import compare, load
from download import DATA_DIR, download_risk_factors

OUT = Path("data/processed")


def years_on_disk(ticker: str) -> list[str]:
    return sorted(p.stem for p in (DATA_DIR / ticker).glob("*.txt"))


def ai_count(ticker: str, year: str, pattern: str, flags: int = 0) -> int:
    text = (DATA_DIR / ticker / f"{year}.txt").read_text(encoding="utf-8")
    return len(re.findall(pattern, text, flags=flags))


PHRASE = r"artificial intelligence"  # the full words (used in post #1: Apple 6 -> 45)
ABBREV = r"\bAI\b"  # the abbreviation, capital letters only


def process(ticker: str) -> dict:
    if len(years_on_disk(ticker)) < 2:
        download_risk_factors(ticker)
    years = years_on_disk(ticker)
    if len(years) < 2:
        raise ValueError(f"need 2 years of Risk Factors, found {years}")
    old_year, new_year = years[-2], years[-1]

    results = compare(load(ticker, old_year), load(ticker, new_year))
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{ticker}_{old_year}_{new_year}.json").write_text(
        json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")

    counts: dict[str, int] = {}
    for r in results:
        counts[r["status"]] = counts.get(r["status"], 0) + 1
    paragraphs = sum(v for k, v in counts.items() if k != "removed")
    return {
        "ticker": ticker, "old_year": old_year, "new_year": new_year,
        "paragraphs": paragraphs, **counts,
        "to_llm": counts.get("changed", 0) + counts.get("new", 0),
        "ai_old": ai_count(ticker, old_year, PHRASE, re.IGNORECASE),
        "ai_new": ai_count(ticker, new_year, PHRASE, re.IGNORECASE),
        "ai_abbrev_old": ai_count(ticker, old_year, ABBREV),
        "ai_abbrev_new": ai_count(ticker, new_year, ABBREV),
    }


def main() -> None:
    tickers = [t.upper() for t in sys.argv[1:]] or list(COMPANIES)
    summary, errors = [], {}
    for i, ticker in enumerate(tickers, 1):
        print(f"[{i}/{len(tickers)}] {ticker}", flush=True)
        start = time.time()
        try:
            row = process(ticker)
            summary.append(row)
            print(f"   {row['old_year']}->{row['new_year']}  paragraphs {row['paragraphs']}, "
                  f"to LLM {row['to_llm']}, 'artificial intelligence' {row['ai_old']}->{row['ai_new']}, "
                  f"'AI' {row['ai_abbrev_old']}->{row['ai_abbrev_new']} "
                  f"({time.time() - start:.0f}s)", flush=True)
        except Exception as e:  # keep going; report at the end
            errors[ticker] = f"{type(e).__name__}: {e}"
            print(f"   ERROR {errors[ticker]}", flush=True)

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "batch_summary.json").write_text(
        json.dumps({"companies": summary, "errors": errors}, indent=2), encoding="utf-8")

    total = sum(r["paragraphs"] for r in summary)
    to_llm = sum(r["to_llm"] for r in summary)
    more_ai = sum(1 for r in summary
                  if r["ai_new"] + r["ai_abbrev_new"] > r["ai_old"] + r["ai_abbrev_old"])
    print(f"\nDone: {len(summary)} ok, {len(errors)} errors.")
    if summary:
        print(f"Paragraphs: {total}; to LLM: {to_llm} ({to_llm / total:.0%}); "
              f"mention AI more than the year before: {more_ai} of {len(summary)}")
    for t, e in errors.items():
        print(f"  {t}: {e}")


if __name__ == "__main__":
    main()
