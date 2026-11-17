"""Batch labelling test (decision 004, first step).

Question: if we send 10 paragraphs in ONE request instead of 1, do we get the
same topics? If yes, 500 companies need ~9 days of free quota instead of ~90.

Usage (from the project folder):
    uv run --env-file .env python eval/batch_test.py

What it does:
  1. [CODE] Pick 50 paragraphs that already have labels (fixed random seed, so
            the same 50 every time), from data/processed/topics/.
  2. [AI]   Label them again in three ways:
              batch10 = 5 requests of 10 paragraphs
              batch25 = 2 requests of 25 paragraphs
              single  = 50 requests of 1 paragraph (the method we use today)
            "single" tells us how much the model disagrees WITH ITSELF. The LLM
            is not perfectly stable, so batch can't be expected to beat that.
  3. [CODE] Compare each way with the stored labels and save everything to
            eval/results/batch_test.json.

Cost: about 57 of the 500 free requests per day.
"""

import json
import random
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))

from classify import PAUSE_SECONDS, classify, classify_many  # noqa: E402
from llm_client import MODEL, LLMQuotaError  # noqa: E402

TOPICS_DIR = Path("data/processed/topics")
OUT = Path("eval/results/batch_test.json")
SAMPLE_SIZE = 50
SEED = 42


def pick_sample() -> list[dict]:
    pool = []
    for f in sorted(TOPICS_DIR.glob("*.json")):
        data = json.loads(f.read_text(encoding="utf-8"))
        for key, rec in data["paragraphs"].items():
            if not rec["error"] and rec["kind"] == "body":
                pool.append({"ticker": data["ticker"], "hash": key, "status": rec["status"],
                             "text": rec["text"], "stored": rec["topics"]})
    pool.sort(key=lambda r: (r["ticker"], r["hash"]))  # fixed order before sampling
    return random.Random(SEED).sample(pool, SAMPLE_SIZE)


def run_batches(sample: list[dict], size: int) -> list[list[str] | None]:
    out: list[list[str] | None] = []
    for start in range(0, len(sample), size):
        chunk = [r["text"] for r in sample[start:start + size]]
        try:
            out.extend(classify_many(chunk))
        except ValueError as e:  # the whole answer was unusable
            print(f"  batch at {start} unusable: {e}", flush=True)
            out.extend([None] * len(chunk))
        print(f"  batch{size}: {len(out)}/{len(sample)}", flush=True)
        time.sleep(PAUSE_SECONDS)
    return out


def run_single(sample: list[dict]) -> list[list[str] | None]:
    out: list[list[str] | None] = []
    for i, r in enumerate(sample, 1):
        try:
            out.append(classify(r["text"]))
        except ValueError:
            out.append(None)
        if i % 10 == 0:
            print(f"  single: {i}/{len(sample)}", flush=True)
        time.sleep(PAUSE_SECONDS)
    return out


def compare(stored: list[list[str]], other: list[list[str] | None]) -> dict:
    """How close are two sets of labels? Several simple measures."""
    n = len(other)
    answered = [(a, b) for a, b in zip(stored, other) if b]
    exact = sum(1 for a, b in answered if set(a) == set(b))
    first = sum(1 for a, b in answered if a[0] in b)  # main topic still there?
    any_shared = sum(1 for a, b in answered if set(a) & set(b))
    # Jaccard = shared topics / all topics of both. 1.0 = same set, 0 = nothing shared.
    jaccard = sum(len(set(a) & set(b)) / len(set(a) | set(b)) for a, b in answered)
    return {
        "paragraphs": n,
        "missing_or_invalid": n - len(answered),
        "exact_same_topics_pct": round(100 * exact / n, 1),
        "main_topic_kept_pct": round(100 * first / n, 1),
        "at_least_one_shared_pct": round(100 * any_shared / n, 1),
        "avg_jaccard": round(jaccard / n, 3),
    }


def main() -> None:
    sample = pick_sample()
    stored = [r["stored"] for r in sample]
    print(f"Sample: {len(sample)} paragraphs from "
          f"{len({r['ticker'] for r in sample})} companies. Model: {MODEL}\n", flush=True)

    runs: dict[str, list] = {}
    # Cheapest first: if the daily limit stops us, the batch results are already in.
    plan = [("batch10", lambda: run_batches(sample, 10)),
            ("batch25", lambda: run_batches(sample, 25)),
            ("single", lambda: run_single(sample))]
    stopped = None
    for name, job in plan:
        print(f"Running {name}...", flush=True)
        try:
            runs[name] = job()
        except LLMQuotaError as e:
            stopped = f"{name}: {e}"
            print(f"Stopped by the daily limit during {name}.", flush=True)
            break

    scores = {name: compare(stored, labels) for name, labels in runs.items()}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "model": MODEL, "seed": SEED, "date": time.strftime("%Y-%m-%d"),
        "stopped": stopped, "scores": scores,
        "paragraphs": [{**{k: r[k] for k in ("ticker", "status", "stored")},
                        **{name: labels[i] for name, labels in runs.items()},
                        "text": r["text"][:300]}
                       for i, r in enumerate(sample)],
    }, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"\n{'run':<9} {'exact':>6} {'main kept':>10} {'shared':>7} {'jaccard':>8} {'missing':>8}")
    for name, s in scores.items():
        print(f"{name:<9} {s['exact_same_topics_pct']:>5}% {s['main_topic_kept_pct']:>9}% "
              f"{s['at_least_one_shared_pct']:>6}% {s['avg_jaccard']:>8} {s['missing_or_invalid']:>8}")
    print(f"\nSaved to {OUT}")


if __name__ == "__main__":
    main()
