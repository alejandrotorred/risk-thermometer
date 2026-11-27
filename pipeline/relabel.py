"""Label again the paragraphs whose topic labels are probably wrong, after a topic definition
changed (topics.py). Only these paragraphs, never the whole database.

Usage (from the project folder):
    uv run --env-file .env python pipeline/relabel.py            # show how many, change nothing
    uv run --env-file .env python pipeline/relabel.py --save     # label again and save
    uv run --env-file .env python pipeline/relabel.py --ids 17955,18833 --save

[CODE] Candidates (from the AI auditor's first review list, 2026-11-27):
  - supply-chain on a paragraph that never names suppliers, manufacturing or components
    (e.g. resellers and phone carriers, internet access);
  - geopolitics on a paragraph about cyberattacks;
  - tax AND regulation-legal on the same paragraph (tax laws are tax only).
[AI]   classify_many (decision 004): 10 paragraphs per request, labelling model and quota.
[CODE] Every answer is validated (allowed topics only); a paragraph keeps its old labels when
       its answer is missing or invalid. Labels are matched by paragraph id, so the nightly job
       reuses the new ones for unchanged text.
"""

import argparse
import os
import time

import psycopg

from classify import PAUSE_SECONDS, classify_many
from llm_client import MODEL
from topics import QUOTE_HINTS

BATCH = 10

CANDIDATES = """
    select distinct p.id, p.text from paragraphs p join paragraph_topics pt on pt.paragraph_id = p.id
    where (pt.topic = 'supply-chain' and p.text !~* %(supply)s)
       or (pt.topic = 'geopolitics' and p.text ~* %(cyber)s)
       or (pt.topic = 'tax' and exists (select 1 from paragraph_topics x
                                        where x.paragraph_id = p.id and x.topic = 'regulation-legal'))
    order by p.id
"""


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids", help="comma-separated paragraph ids instead of the candidates")
    ap.add_argument("--save", action="store_true", help="label again and save (default: only count)")
    args = ap.parse_args()
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        if args.ids:
            ids = [int(x) for x in args.ids.split(",")]
            rows = conn.execute("select id, text from paragraphs where id = any(%s) order by id", (ids,)).fetchall()
        else:
            rows = conn.execute(CANDIDATES, {"supply": QUOTE_HINTS["supply-chain"],
                                             "cyber": QUOTE_HINTS["cybersecurity"]}).fetchall()
        print(f"Paragraphs to label again: {len(rows)} ({-(-len(rows) // BATCH)} requests)")
        if not args.save:
            return
        changed = kept = 0
        for start in range(0, len(rows), BATCH):
            chunk = rows[start:start + BATCH]
            answers = classify_many([text for _, text in chunk])
            with conn.transaction():
                for (pid, _), topics in zip(chunk, answers):
                    old = sorted(r[0] for r in conn.execute(
                        "select topic from paragraph_topics where paragraph_id = %s", (pid,)))
                    if not topics:
                        kept += 1
                        continue
                    new = sorted(set(topics))
                    if new != old:
                        changed += 1
                        print(f"  {pid}: {', '.join(old)} -> {', '.join(new)}", flush=True)
                        conn.execute("delete from paragraph_topics where paragraph_id = %s", (pid,))
                        for t in new:
                            conn.execute("insert into paragraph_topics (paragraph_id, topic, model) values (%s, %s, %s)",
                                         (pid, t, MODEL))
            time.sleep(PAUSE_SECONDS)
        print(f"Changed {changed}, same {len(rows) - changed - kept}, kept old (no valid answer) {kept}.")


if __name__ == "__main__":
    main()
