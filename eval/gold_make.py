"""Gold set, step 1: pick paragraphs and build a BLIND labelling page.

Usage (from the project folder):
    uv run python eval/gold_make.py

What it does:
  1. [CODE] Pick 50 labelled paragraphs at random (fixed seed, so the same 50
            every time), spread across the 30 companies (round-robin: one per
            company, then a second round, ...). Titles are skipped, like in
            batch_test.py.
  2. [CODE] Write eval/gold/sample.json: ticker, hash and text ONLY.
            The AI's topics are NOT copied, so the human labeller can't see
            them (that is what "blind" means: the label must be your own view).
  3. [CODE] Write eval/gold/label.html: one page you open in the browser,
            with the paragraph, the 17 topics and buttons. Your work is saved
            in the browser as you go; "Download labels" gives labels.json.

Then: put labels.json in eval/gold/ and run eval/gold_score.py.
"""

import json
import random
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))

from topics import DISPLAY_NAMES, MAX_TOPICS, TOPICS  # noqa: E402

TOPICS_DIR = Path("data/processed/topics")
GOLD_DIR = Path("eval/gold")
SAMPLE_SIZE = 50
SEED = 2026
VERSION = "v1"  # change if you ever pick a new sample, so old labels don't mix


def pick_sample() -> list[dict]:
    by_ticker: dict[str, list[dict]] = defaultdict(list)
    for f in sorted(TOPICS_DIR.glob("*.json")):
        data = json.loads(f.read_text(encoding="utf-8"))
        for key, rec in sorted(data["paragraphs"].items()):
            if not rec["error"] and rec["kind"] == "body":
                by_ticker[data["ticker"]].append(
                    {"ticker": data["ticker"], "hash": key, "text": rec["text"]})
    rng = random.Random(SEED)
    for rows in by_ticker.values():
        rng.shuffle(rows)
    # Round-robin over companies, so no single company fills the sample.
    tickers = sorted(by_ticker)
    picked: list[dict] = []
    round_ = 0
    while len(picked) < SAMPLE_SIZE:
        order = tickers[:]
        rng.shuffle(order)
        for t in order:
            if len(picked) < SAMPLE_SIZE and round_ < len(by_ticker[t]):
                picked.append(by_ticker[t][round_])
        round_ += 1
    rng.shuffle(picked)  # mix companies in the labelling order
    for i, row in enumerate(picked, 1):
        row["id"] = i
    return picked


def build_page(sample: list[dict]) -> str:
    topics = [{"slug": s, "name": DISPLAY_NAMES[s], "desc": d} for s, d in TOPICS.items()]
    data = json.dumps({"version": VERSION, "max": MAX_TOPICS, "topics": topics,
                       "paragraphs": sample}, ensure_ascii=False)
    data = data.replace("</", "<\\/")  # never close the <script> tag by accident
    template = (Path(__file__).parent / "gold_label_template.html").read_text(encoding="utf-8")
    return template.replace("/*__DATA__*/null", data)


def main() -> None:
    sample = pick_sample()
    GOLD_DIR.mkdir(parents=True, exist_ok=True)
    (GOLD_DIR / "sample.json").write_text(
        json.dumps({"version": VERSION, "seed": SEED, "paragraphs": sample},
                   ensure_ascii=False, indent=1), encoding="utf-8")
    (GOLD_DIR / "label.html").write_text(build_page(sample), encoding="utf-8")
    companies = len({r["ticker"] for r in sample})
    print(f"{len(sample)} paragraphs from {companies} companies")
    print(f"Open {GOLD_DIR / 'label.html'} in your browser to start labelling.")


if __name__ == "__main__":
    main()
