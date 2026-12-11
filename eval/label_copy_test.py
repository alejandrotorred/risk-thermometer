"""Label copying by similarity: could a new paragraph take the topics of a near copy for free?

Plan step 4 (docs/proposals/2026-12-product-direction.md). Growth to new companies means labelling many
paragraphs that are almost the same as ones already labelled (standard risk wording). If a new
paragraph's meaning vector is very close to a labelled one, copy those labels and skip the AI call.

How we test it (no AI calls, no quota, nothing written to the database):
[CODE] Leave one company out. For each company, pretend it is new: its paragraphs may copy only
       from the OTHER companies. Each paragraph finds its closest labelled neighbour (cosine
       similarity of the stored vectors, embed_db.py). If similarity >= threshold, it copies.
[CODE] Compare the copied labels with the labels Gemini really gave that paragraph, using the same
       measures as eval/batch_test.py. The bar is Gemini against ITSELF (asked twice): 80% exactly
       the same topics, 100% at least one shared, Jaccard 0.913. A copy that agrees with Gemini as
       often as Gemini agrees with itself is as good as a new AI call.

Run:  uv run --env-file .env python eval/label_copy_test.py
Writes eval/results/label_copy_test.json
"""

import json
import os
from datetime import date
from pathlib import Path

import numpy as np

THRESHOLDS = [0.80, 0.85, 0.88, 0.90, 0.92, 0.94, 0.96, 0.98]
MIN_CHARS = 150  # headings and fragments: too short to trust a copy (same rule as commonness.py)
BASELINE = {"exact_same_topics_pct": 80.0, "at_least_one_shared_pct": 100.0, "avg_jaccard": 0.913}
OUT = Path(__file__).parent / "results" / "label_copy_test.json"

ROWS = """
    select v.paragraph_id, c.ticker, v.embedding::text, length(p.text),
           array_agg(t.topic order by t.topic)
    from paragraph_vectors v
    join paragraphs p       on p.id = v.paragraph_id
    join filings f          on f.id = p.filing_id
    join companies c        on c.id = f.company_id
    join paragraph_topics t on t.paragraph_id = v.paragraph_id
    group by v.paragraph_id, c.ticker, v.embedding::text, length(p.text)
    order by v.paragraph_id
"""


def nearest_other_company(tickers: np.ndarray, vectors: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """For each paragraph: index and similarity of the closest paragraph at ANOTHER company."""
    sims = vectors @ vectors.T  # length-1 vectors: dot product = cosine similarity
    sims[tickers[:, None] == tickers[None, :]] = -1.0
    best = sims.argmax(axis=1)
    return best, sims[np.arange(len(best)), best]


def agreement(pairs: list[tuple[list[str], list[str]]]) -> dict:
    """Same measures as eval/batch_test.py compare(): (Gemini's labels, copied labels)."""
    n = len(pairs)
    if n == 0:
        return {"paragraphs": 0}
    exact = sum(set(a) == set(b) for a, b in pairs)
    shared = sum(bool(set(a) & set(b)) for a, b in pairs)
    jac = sum(len(set(a) & set(b)) / len(set(a) | set(b)) for a, b in pairs)
    return {
        "paragraphs": n,
        "exact_same_topics_pct": round(100 * exact / n, 1),
        "at_least_one_shared_pct": round(100 * shared / n, 1),
        "avg_jaccard": round(jac / n, 3),
    }


def evaluate(labels: list[list[str]], lengths: np.ndarray, best: np.ndarray, sim: np.ndarray) -> list[dict]:
    """One row per threshold: how many paragraphs could copy, and how well the copies agree."""
    usable = lengths >= MIN_CHARS
    rows = []
    for t in THRESHOLDS:
        pick = np.where(usable & (sim >= t))[0]
        row = {"threshold": t, "copied_pct": round(100 * len(pick) / len(labels), 1)}
        row.update(agreement([(labels[i], labels[best[i]]) for i in pick]))
        rows.append(row)
    return rows


def main() -> None:
    import psycopg

    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        rows = conn.execute(ROWS).fetchall()
    tickers = np.array([r[1] for r in rows])
    vectors = np.array([json.loads(r[2]) for r in rows], dtype=np.float32)
    lengths = np.array([r[3] for r in rows])
    labels = [list(r[4]) for r in rows]
    best, sim = nearest_other_company(tickers, vectors)
    results = evaluate(labels, lengths, best, sim)

    print(f"{len(rows)} labelled paragraphs, {len(set(tickers))} companies (each one left out in turn)")
    print(f"Bar (Gemini vs itself): exact {BASELINE['exact_same_topics_pct']}%, shared "
          f"{BASELINE['at_least_one_shared_pct']}%, Jaccard {BASELINE['avg_jaccard']}\n")
    print(f"{'sim >=':>7} {'copied':>7} {'n':>5} {'exact':>6} {'shared':>7} {'jaccard':>8}")
    for r in results:
        if r["paragraphs"]:
            print(f"{r['threshold']:>7} {r['copied_pct']:>6}% {r['paragraphs']:>5} "
                  f"{r['exact_same_topics_pct']:>5}% {r['at_least_one_shared_pct']:>6}% {r['avg_jaccard']:>8}")
    OUT.write_text(json.dumps({
        "date": date.today().isoformat(), "paragraphs": len(rows), "companies": len(set(tickers)),
        "method": "leave one company out, nearest labelled paragraph at another company",
        "baseline_gemini_vs_itself": BASELINE, "results": results,
    }, indent=2) + "\n", encoding="utf-8")
    print(f"\nSaved {OUT.relative_to(Path.cwd()) if OUT.is_relative_to(Path.cwd()) else OUT}")


if __name__ == "__main__":
    main()
