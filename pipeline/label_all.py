"""Label the new/changed paragraphs of ALL companies with topics, little by little.

Usage (from the project folder):
    uv run --env-file .env python pipeline/label_all.py            # all companies
    uv run --env-file .env python pipeline/label_all.py KO MSFT    # some
    uv run --env-file .env python pipeline/label_all.py --group ai-hardware   # a group of companies.csv
    uv run --env-file .env python pipeline/label_all.py --all      # ALL paragraphs of
        the latest 10-K (also unchanged/minor), needed for "% of companies" per topic

  1. [CODE] read each company's comparison (made by batch.py)
  2. [AI]   label each "new"/"changed" paragraph, using classify() from classify.py
  3. [CODE] save after EVERY paragraph to data/processed/topics/<TICKER>.json

Safe to stop and re-run: paragraphs already labelled are skipped. If Google's
free daily limit is used up, it stops cleanly; run it again the next day.
"""

import json
import sys
import time
from pathlib import Path

from classify import PAUSE_SECONDS, SEND_TO_LLM, classify
from companies import COMPANIES, in_group
from llm_client import LLMQuotaError
from normalize import paragraph_hash

PROCESSED = Path("data/processed")
TOPICS_DIR = PROCESSED / "topics"


def label_company(ticker: str, statuses: tuple[str, ...]) -> tuple[int, int, LLMQuotaError | None]:
    """Label what is missing for one company.

    Returns (newly labelled, still missing, quota error or None).
    If Google's limit is reached halfway, we stop here but STILL return the count,
    so labels saved before the stop are counted too.
    statuses: which comparison statuses to label, e.g. ("new", "changed").
    """
    summary = json.loads((PROCESSED / "summary" / f"{ticker}.json").read_text(encoding="utf-8"))
    old_year, new_year = summary["old_year"], summary["new_year"]
    comparison = json.loads(
        (PROCESSED / f"{ticker}_{old_year}_{new_year}.json").read_text(encoding="utf-8"))
    to_label = [r for r in comparison if r["status"] in statuses]

    out = TOPICS_DIR / f"{ticker}.json"
    saved = json.loads(out.read_text(encoding="utf-8")) if out.exists() else {}
    # Keep only labels made for THIS pair of years (a new 10-K starts fresh).
    if saved.get("new_year") != new_year:
        saved = {"ticker": ticker, "old_year": old_year, "new_year": new_year, "paragraphs": {}}
    done = saved["paragraphs"]  # text hash -> label record

    labelled, stopped = 0, None
    for r in to_label:
        p = r["new"]
        key = paragraph_hash(p["text"])
        if key in done and not done[key]["error"]:
            continue
        try:
            topics, error = classify(p["text"]), None
        except ValueError as e:
            topics, error = [], str(e)
        except LLMQuotaError as e:
            stopped = e  # remember why, leave the loop, count below as usual
            break
        done[key] = {"position": p["position"], "status": r["status"], "kind": p["kind"],
                     "category": p["category"], "topics": topics, "error": error,
                     "text": p["text"]}
        out.write_text(json.dumps(saved, indent=2, ensure_ascii=False), encoding="utf-8")
        labelled += 1
        print(f"  #{p['position']:<4} {r['status']:<9} {', '.join(topics) or 'ERROR'}", flush=True)
        time.sleep(PAUSE_SECONDS)

    missing = sum(1 for r in to_label
                  if paragraph_hash(r["new"]["text"]) not in done
                  or done[paragraph_hash(r["new"]["text"])]["error"])
    return labelled, missing, stopped


def main() -> None:
    TOPICS_DIR.mkdir(parents=True, exist_ok=True)
    words = sys.argv[1:]
    all_mode = "--all" in words
    # "removed" is never labelled: it only exists in LAST year's 10-K.
    statuses = ("new", "changed", "unchanged", "minor") if all_mode else SEND_TO_LLM
    if "--group" in words:  # e.g. --group ai-hardware (a group of companies.csv)
        group = words[words.index("--group") + 1]
        words = [w for w in words if w not in ("--group", group)]
        tickers = in_group(group)
    else:
        tickers = [w.upper() for w in words if not w.startswith("--")] or list(COMPANIES)
    print(f"Labelling statuses: {', '.join(statuses)}", flush=True)
    total = 0
    for i, ticker in enumerate(tickers, 1):
        if not (PROCESSED / "summary" / f"{ticker}.json").exists():
            print(f"[{i}/{len(tickers)}] {ticker}: no comparison yet (run batch.py), skipped")
            continue
        print(f"[{i}/{len(tickers)}] {ticker}", flush=True)
        labelled, missing, stopped = label_company(ticker, statuses)
        total += labelled
        print(f"  {ticker}: {labelled} labelled now, {missing} still missing", flush=True)
        if stopped:
            print(f"\nStopped: {stopped}\nProbably the free daily limit. Everything so far is saved; "
                  f"run this again tomorrow to continue.")
            break
    print(f"\nLabelled in this run: {total}")


if __name__ == "__main__":
    main()
