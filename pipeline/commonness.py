"""Common wording vs specific: compare every risk paragraph with every other company's.

[AI - embeddings, already stored] Uses the meaning vectors in paragraph_vectors (embed_db.py,
same local model as the comparison). [CODE] Plain maths: a dot product of two length-1
vectors is their cosine similarity (1 = same meaning, 0 = unrelated). No AI call, no quota.

For each paragraph of each company's latest 10-K:
  n_similar = how many OTHER companies have a paragraph at similarity >= SIMILAR (0.80)
  max_sim   = the closest paragraph at any other company
  label     = 'common' (n_similar >= COMMON_FROM), 'specific' (max_sim < SPECIFIC_BELOW),
              or none. Paragraphs shorter than MIN_CHARS get no label (headings, fragments).
Thresholds measured on 2026-11-24 (4,644 paragraphs, 58 companies): 13% common, ~1/3 specific.
The whole table is rewritten in one transaction, so the website never sees half a result.
Takes a few seconds for ~5,000 paragraphs (a 5,000 x 5,000 matrix).

Rows are written with a normal multi-row INSERT, not COPY: Postgres refuses COPY FROM for a
user that Row Level Security applies to (the nightly tenk_loader), "COPY FROM not supported
with row-level security" (first seen 2026-12-07).

--if-needed (the nightly job, every night): do nothing unless some paragraph with a vector has
no result yet (a new 10-K, or a night when this step failed). So a failed night heals itself
the next night, without a new 10-K and without anyone touching it.

Run:  uv run --env-file .env python pipeline/commonness.py [--if-needed]
"""

import json
import os
import sys

import numpy as np
import psycopg

SIMILAR = 0.80
COMMON_FROM = 10
SPECIFIC_BELOW = 0.75
MIN_CHARS = 150

ROWS = """
    select v.paragraph_id, c.ticker, v.embedding::text, length(p.text)
    from paragraph_vectors v
    join paragraphs p on p.id = v.paragraph_id
    join filings f    on f.id = p.filing_id
    join companies c  on c.id = f.company_id
    order by v.paragraph_id
"""

# Paragraphs with a vector but no result: new 10-K paragraphs, or a night this step failed.
MISSING = """
    select count(*) from paragraph_vectors v
    where not exists (select 1 from paragraph_commonness pc where pc.paragraph_id = v.paragraph_id)
"""


def score(tickers: np.ndarray, vectors: np.ndarray, lengths: np.ndarray) -> list[tuple]:
    """(n_similar, max_sim, label) for each paragraph."""
    sims = vectors @ vectors.T
    sims[tickers[:, None] == tickers[None, :]] = -1.0  # never compare a company with itself
    out = []
    for i in range(len(tickers)):
        close = tickers[sims[i] >= SIMILAR]
        n = len(set(close.tolist()))
        best = float(sims[i].max())
        label = None
        if lengths[i] >= MIN_CHARS:
            label = "common" if n >= COMMON_FROM else "specific" if best < SPECIFIC_BELOW else None
        out.append((n, round(best, 4), label))
    return out


def main() -> None:
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        if "--if-needed" in sys.argv:
            (missing,) = conn.execute(MISSING).fetchone()
            if not missing:
                print("Common wording vs specific: up to date, nothing to do.")
                return
            print(f"{missing} paragraphs have no result yet: recomputing all.")
        rows = conn.execute(ROWS).fetchall()
        if not rows:
            print("No vectors yet: nothing to do.")
            return
        ids = [r[0] for r in rows]
        tickers = np.array([r[1] for r in rows])
        vectors = np.array([json.loads(r[2]) for r in rows], dtype=np.float32)
        lengths = np.array([r[3] for r in rows])
        scores = score(tickers, vectors, lengths)

        with conn.transaction(), conn.cursor() as cur:
            cur.execute("delete from paragraph_commonness")
            cur.executemany(
                "insert into paragraph_commonness (paragraph_id, n_similar, max_sim, label) values (%s, %s, %s, %s)",
                [(pid, n, best, label) for pid, (n, best, label) in zip(ids, scores)],
            )

    labels = [s[2] for s in scores]
    print(f"Common wording vs specific: {len(ids)} paragraphs, {len(set(tickers.tolist()))} companies, "
          f"{labels.count('common')} common, {labels.count('specific')} specific.")


if __name__ == "__main__":
    main()
