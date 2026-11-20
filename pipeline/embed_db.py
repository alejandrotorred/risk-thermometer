"""Search by meaning (decision 008): give every risk paragraph of each company's LATEST 10-K a
vector in the database, so the website can find paragraphs close in meaning to a question.

[AI - embeddings] Same local model and chunking as the comparison (compare.embed): free, on CPU.
[CODE] Only paragraphs without a vector are embedded, so a normal night touches only new 10-Ks.
Vectors of reports that are no longer the latest are deleted (the table stays small).

Run:  uv run --env-file .env python pipeline/embed_db.py          (all missing)
      uv run --env-file .env python pipeline/embed_db.py --dry-run (only count)
"""

import os
import sys

import psycopg

from compare import MODEL_NAME, MODEL_REVISION, embed

MODEL_TAG = f"{MODEL_NAME}@{MODEL_REVISION[:7]}"
BATCH = 200  # paragraphs per round: one embed call + one insert

MISSING = """
    select p.id, p.text
    from paragraphs p
    join filing_rank r on r.filing_id = p.filing_id and r.rank = 1
    left join paragraph_vectors v on v.paragraph_id = p.id
    where p.kind = 'body' and (v.paragraph_id is null or v.model <> %s)
    order by p.id
"""

STALE = """
    delete from paragraph_vectors v
    using paragraphs p
    join filing_rank r on r.filing_id = p.filing_id
    where v.paragraph_id = p.id and (r.rank <> 1 or p.kind <> 'body')
"""

UPSERT = """
    insert into paragraph_vectors (paragraph_id, embedding, model)
    values (%s, %s::extensions.vector, %s)
    on conflict (paragraph_id) do update set embedding = excluded.embedding,
        model = excluded.model, created_at = now()
"""


def to_pgvector(vec) -> str:
    """[0.1, -0.2, ...] -> '[0.100000,-0.200000,...]', the text form pgvector reads."""
    return "[" + ",".join(f"{x:.6f}" for x in vec) + "]"


def main() -> None:
    dry_run = "--dry-run" in sys.argv
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        with conn.cursor() as cur:
            cur.execute(STALE)
            stale = cur.rowcount
            cur.execute(MISSING, (MODEL_TAG,))
            rows = cur.fetchall()
        print(f"Removed {stale} old vectors. {len(rows)} paragraphs need a vector.", flush=True)
        if dry_run:
            conn.rollback()
            return
        conn.commit()

        for start in range(0, len(rows), BATCH):
            part = rows[start:start + BATCH]
            vectors, _ = embed([text for _, text in part])
            with conn.cursor() as cur:
                cur.executemany(UPSERT, [(pid, to_pgvector(v), MODEL_TAG) for (pid, _), v in zip(part, vectors)])
            conn.commit()  # each batch is saved, so a crash keeps the work done so far
            print(f"  {start + len(part)}/{len(rows)}", flush=True)


if __name__ == "__main__":
    main()
