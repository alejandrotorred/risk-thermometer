"""Label risk paragraphs with topics, using the LLM.

Usage (from the project folder):
    uv run --env-file .env python pipeline/classify.py AAPL 2025 2026 5

Reads the comparison made by compare.py and sends ONLY the paragraphs that
are "new" or "changed" to the LLM (decision 001: unchanged/minor paragraphs
reuse last year's labels). The last number = how many paragraphs to label
(small for now, to stay inside the free limits).

  1. [CODE] pick new/changed paragraphs
  2. [AI]   ask the LLM for 1-3 topics from the fixed list (topics.py)
  3. [CODE] validate the answer: valid JSON, a list, 1-3 items, allowed topics only
            (if it gave too many topics, the retry asks for the 3 most important)
  4. [CODE] save the results to data/processed/
"""

import json
import sys
import time
from pathlib import Path

from llm_client import ask_json
from topics import ALLOWED_TOPICS, MAX_TOPICS, TOPICS

SEND_TO_LLM = ("new", "changed")
PAUSE_SECONDS = 4  # space out calls to respect the free-tier rate limit

SYSTEM = (
    "You classify paragraphs from the Risk Factors section of US company "
    "annual reports (Form 10-K). Choose the 1 to 3 topics the paragraph is "
    "mainly about, using ONLY the slugs below. Ignore generic closing phrases "
    "such as 'could adversely affect our business, reputation and stock price'.\n\n"
    "Topics:\n"
    + "\n".join(f"- {slug}: {desc}" for slug, desc in TOPICS.items())
    + '\n\nAnswer with JSON only, in this shape: {"topics": ["slug", ...]}'
)


def validate(answer: dict) -> list[str]:
    """Return the topics if the answer is valid, otherwise raise ValueError."""
    topics = answer.get("topics") if isinstance(answer, dict) else None
    if not isinstance(topics, list) or not 1 <= len(topics) <= MAX_TOPICS:
        raise ValueError(f"expected a list of 1-{MAX_TOPICS} topics, got {answer!r}")
    unknown = [t for t in topics if t not in ALLOWED_TOPICS]
    if unknown:
        raise ValueError(f"topics not in the allowed list: {unknown}")
    return topics


# Added to the 2nd attempt ONLY, so normal paragraphs keep the exact same prompt.
TOO_MANY_HINT = (
    f"\n\nYour previous answer listed more than {MAX_TOPICS} topics. This paragraph "
    f"touches many subjects: choose ONLY the {MAX_TOPICS} it is MOST about."
)


def classify(text: str) -> list[str]:
    """Ask the LLM; if the answer is invalid, try once more, then give up."""
    prompt = f"Paragraph:\n{text}"
    for attempt in (1, 2):
        try:
            return validate(ask_json(prompt, system=SYSTEM))
        except ValueError as e:
            print(f"  invalid answer (attempt {attempt}): {e}", flush=True)
            if "expected a list" in str(e):
                prompt += TOO_MANY_HINT
    raise ValueError("LLM gave invalid answers twice")


# ---------------------------------------------------------------------------
# Batch labelling (decision 004): several paragraphs in ONE request.
# Gemini's free tier counts REQUESTS per day (500), not paragraphs, so 10
# paragraphs per request = 10x more paragraphs per day. Measured against
# single-paragraph labels by eval/batch_test.py before we rely on it.
# ---------------------------------------------------------------------------

SYSTEM_BATCH = SYSTEM.replace(
    "Choose the 1 to 3 topics the paragraph is mainly about",
    "You get several numbered paragraphs. Judge EACH paragraph on its own, as if "
    "it were the only one. For each, choose the 1 to 3 topics it is mainly about",
).replace(
    'Answer with JSON only, in this shape: {"topics": ["slug", ...]}',
    "Answer with JSON only, one entry per paragraph, same ids, in this shape: "
    '{"labels": [{"id": 1, "topics": ["slug", ...]}, {"id": 2, "topics": [...]}]}',
)


def classify_many(texts: list[str]) -> list[list[str] | None]:
    """Label many paragraphs with ONE request. Same order as `texts`.

    An entry is None when the answer for that paragraph was missing or invalid;
    the caller decides what to do (e.g. retry it alone with classify()).
    Raises ValueError only when the whole answer is unusable.
    """
    prompt = "\n\n".join(f"Paragraph {i}:\n{t}" for i, t in enumerate(texts, 1))
    answer = ask_json(prompt, system=SYSTEM_BATCH)
    labels = answer.get("labels") if isinstance(answer, dict) else None
    if not isinstance(labels, list):
        raise ValueError(f"expected {{'labels': [...]}}, got {str(answer)[:200]!r}")

    results: list[list[str] | None] = [None] * len(texts)
    for item in labels:
        # Match each answer back to its paragraph by id, never by position in the
        # list: the model may skip one, and then every later answer would shift.
        pid = item.get("id") if isinstance(item, dict) else None
        if not isinstance(pid, int) or not 1 <= pid <= len(texts) or results[pid - 1]:
            continue  # unknown or repeated id: ignore it
        try:
            results[pid - 1] = validate(item)
        except ValueError:
            pass  # stays None
    return results


def main() -> None:
    ticker, old_year, new_year = sys.argv[1].upper(), sys.argv[2], sys.argv[3]
    limit = int(sys.argv[4]) if len(sys.argv) > 4 else 5

    folder = Path("data/processed")
    comparison = json.loads(
        (folder / f"{ticker}_{old_year}_{new_year}.json").read_text(encoding="utf-8")
    )
    to_label = [r for r in comparison if r["status"] in SEND_TO_LLM]
    print(f"{len(to_label)} new/changed paragraphs; labelling the first {limit}.\n")

    results = []
    for r in to_label[:limit]:
        p = r["new"]
        try:
            topics = classify(p["text"])
            error = None
        except ValueError as e:
            topics, error = [], str(e)
        results.append({
            "position": p["position"], "status": r["status"], "kind": p["kind"],
            "topics": topics, "error": error, "text": p["text"],
        })
        print(f"#{p['position']:<4} {r['status']:<8} {', '.join(topics) or 'ERROR'}")
        print(f"      {p['text'][:110]}...\n")
        time.sleep(PAUSE_SECONDS)

    out = folder / f"{ticker}_{new_year}_topics.json"
    out.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    ok = sum(1 for x in results if not x["error"])
    print(f"Valid answers: {ok}/{len(results)}. Saved to {out}")


if __name__ == "__main__":
    main()
