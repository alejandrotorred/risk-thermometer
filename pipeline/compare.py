"""Compare two years of risk paragraphs: unchanged / minor / changed / new / removed.

Usage (from the project folder):
    uv run python pipeline/compare.py AAPL 2025 2026

Follows decision 001:
  1. [CODE] Same normalized hash        -> "unchanged" (reuse labels)
  2. [CODE] Very similar (>= MINOR)     -> "minor"     (reuse labels)
  3. [CODE] Somewhat similar (>= CHANGED) -> "changed" (send to LLM)
  4. Nothing similar                    -> "new"       (send to LLM)
  Last year's paragraphs left without a match -> "removed"

Week 1 version: similarity = share of words in common, in order (Python's
difflib). It measures wording, not meaning. In Week 2 we replace it with
embeddings [AI], which measure meaning. Thresholds are first guesses.
"""

import json
import sys
from difflib import SequenceMatcher
from pathlib import Path

from normalize import normalize, paragraph_hash
from paragraphs import split_paragraphs

MINOR = 0.95    # first guess, to calibrate (decision 001)
CHANGED = 0.50  # first guess, to calibrate

RAW_DIR = Path("data/raw")
OUT_DIR = Path("data/processed")


def similarity(a: str, b: str) -> float:
    # Compare word lists (not letters) of the normalized texts. 1.0 = identical.
    return SequenceMatcher(None, normalize(a).split(), normalize(b).split()).ratio()


def compare(old: list[dict], new: list[dict]) -> list[dict]:
    results = []
    old_left = list(range(len(old)))  # positions of last year's paragraphs not matched yet

    # Step 1: exact matches by normalized hash.
    old_by_hash: dict[str, list[int]] = {}
    for i in old_left:
        old_by_hash.setdefault(paragraph_hash(old[i]["text"]), []).append(i)

    new_left = []
    for j, p in enumerate(new):
        candidates = old_by_hash.get(paragraph_hash(p["text"]))
        if candidates:
            i = candidates.pop(0)
            old_left.remove(i)
            results.append({"status": "unchanged", "similarity": 1.0, "new": p, "old": old[i]})
        else:
            new_left.append(j)

    # Step 2: for the rest, score every (new, old) pair and pair them up,
    # best score first, so each old paragraph is used at most once.
    pairs = sorted(
        ((similarity(new[j]["text"], old[i]["text"]), j, i) for j in new_left for i in old_left),
        reverse=True,
    )
    matched_new, matched_old = set(), set()
    for score, j, i in pairs:
        if score < CHANGED:
            break  # sorted, so every remaining pair is below the threshold too
        if j in matched_new or i in matched_old:
            continue
        matched_new.add(j)
        matched_old.add(i)
        status = "minor" if score >= MINOR else "changed"
        results.append({"status": status, "similarity": round(score, 3), "new": new[j], "old": old[i]})

    for j in new_left:
        if j not in matched_new:
            results.append({"status": "new", "similarity": None, "new": new[j], "old": None})
    for i in old_left:
        if i not in matched_old:
            results.append({"status": "removed", "similarity": None, "new": None, "old": old[i]})

    return results


def load(ticker: str, year: str) -> list[dict]:
    return split_paragraphs((RAW_DIR / ticker / f"{year}.txt").read_text(encoding="utf-8"))


def print_report(ticker: str, old_year: str, new_year: str, results: list[dict]) -> None:
    counts: dict[str, int] = {}
    for r in results:
        counts[r["status"]] = counts.get(r["status"], 0) + 1
    total_new = sum(v for k, v in counts.items() if k != "removed")
    to_llm = counts.get("changed", 0) + counts.get("new", 0)

    print(f"\n=== {ticker}: Risk Factors {new_year} vs {old_year} ===")
    print(f"Paragraphs in {new_year}: {total_new}")
    for status in ("unchanged", "minor", "changed", "new", "removed"):
        n = counts.get(status, 0)
        share = f"({n / total_new:.0%})" if status != "removed" else ""
        print(f"  {status:<10} {n:>4} {share}")
    print(f"LLM calls needed: {to_llm} of {total_new} ({to_llm / total_new:.0%}), "
          f"saved: {total_new - to_llm} ({1 - to_llm / total_new:.0%})")

    print(f"\n--- New risk titles in {new_year} ---")
    for r in results:
        if r["status"] == "new" and r["new"]["kind"] == "title":
            print(f"  + [{r['new']['category']}] {r['new']['text']}")

    print(f"\n--- Risk titles removed since {old_year} ---")
    for r in results:
        if r["status"] == "removed" and r["old"]["kind"] == "title":
            print(f"  - [{r['old']['category']}] {r['old']['text']}")


if __name__ == "__main__":
    ticker, old_year, new_year = (sys.argv[1:4] + ["AAPL", "2025", "2026"][len(sys.argv[1:4]):])
    results = compare(load(ticker, old_year), load(ticker, new_year))
    print_report(ticker, old_year, new_year, results)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / f"{ticker}_{old_year}_{new_year}.json"
    out.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nFull results saved to {out}")
