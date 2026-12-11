"""Label again the paragraphs whose topic labels are probably wrong, after a topic definition
changed (topics.py). Only these paragraphs, never the whole database.

Usage (from the project folder):
    uv run --env-file .env python pipeline/relabel.py            # show how many, change nothing
    uv run --env-file .env python pipeline/relabel.py --save     # label again and save
    uv run --env-file .env python pipeline/relabel.py --ids 17955,18833 --save
    uv run --env-file .env python pipeline/relabel.py --missing --save   # latest 10-K paragraphs with no label
    uv run --env-file .env python pipeline/relabel.py --prior --save     # last year's 10-K paragraphs with no label

[CODE] Candidates (from the AI auditor's first review list, 2026-11-27):
  - supply-chain on a paragraph that never names suppliers, manufacturing or components
    (e.g. resellers and phone carriers, internet access);
  - geopolitics on a paragraph about cyberattacks;
  - tax AND regulation-legal on the same paragraph (tax laws are tax only).
--missing: paragraphs of each company's latest 10-K that have NO label at all (unchanged / minor
  paragraphs reuse last year's labels, decision 001, but last year's were never labelled).
  Safe to run again: it continues where it stopped (e.g. at the daily limit).
--prior: the same for each company's PREVIOUS 10-K (needed for "up from N last year", the year
  review). [CODE] First a copy step with no AI: an old paragraph that the comparison found
  unchanged or minor (same meaning) takes the labels of its new twin. [AI] Only the rest
  (changed, removed) goes to classify_many.
[AI]   classify_many (decision 004): 10 paragraphs per request, labelling model and quota.
[CODE] Every answer is validated (allowed topics only); a paragraph keeps its old labels when
       its answer is missing or invalid. Labels are matched by paragraph id, so the nightly job
       reuses the new ones for unchanged text.
"""

import argparse
import os
import time

import psycopg

from classify import PAUSE_SECONDS, classify, classify_many
from llm_client import MODEL, LLMQuotaError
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

MISSING = """
    select p.id, p.text from paragraphs p join filing_rank r on r.filing_id = p.filing_id and r.rank = %(rank)s
    where p.kind = 'body'
      and not exists (select 1 from paragraph_topics pt where pt.paragraph_id = p.id)
    order by p.id
"""

# Last year's unlabelled paragraphs whose twin in the latest 10-K has the same meaning: copy its labels.
COPY_PRIOR = """
    insert into paragraph_topics (paragraph_id, topic, model)
    select distinct d.old_paragraph_id, t.topic, t.model
    from paragraph_diff d
    join paragraphs p on p.id = d.old_paragraph_id and p.kind = 'body'
    join filing_rank r on r.filing_id = p.filing_id and r.rank = 2
    join paragraph_topics t on t.paragraph_id = d.new_paragraph_id
    where d.status in ('unchanged', 'minor')
      and not exists (select 1 from paragraph_topics x where x.paragraph_id = d.old_paragraph_id)
    on conflict do nothing
"""


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids", help="comma-separated paragraph ids instead of the candidates")
    ap.add_argument("--missing", action="store_true", help="latest 10-K paragraphs with no label")
    ap.add_argument("--prior", action="store_true", help="previous 10-K paragraphs with no label")
    ap.add_argument("--reverse", action="store_true", help="newest ids first (a 2nd worker from the other end)")
    ap.add_argument("--save", action="store_true", help="label again and save (default: only count)")
    args = ap.parse_args()
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        if args.ids:
            ids = [int(x) for x in args.ids.split(",")]
            rows = conn.execute("select id, text from paragraphs where id = any(%s) order by id", (ids,)).fetchall()
        elif args.missing or args.prior:
            if args.prior and args.save:
                copied = conn.execute(COPY_PRIOR).rowcount
                print(f"Copied {copied} labels from unchanged/minor twins (no AI).")
            rows = conn.execute(MISSING, {"rank": 2 if args.prior else 1}).fetchall()
        else:
            rows = conn.execute(CANDIDATES, {"supply": QUOTE_HINTS["supply-chain"],
                                             "cyber": QUOTE_HINTS["cybersecurity"]}).fetchall()
        if args.reverse:
            rows.reverse()
        print(f"Paragraphs to label again: {len(rows)} ({-(-len(rows) // BATCH)} requests)")
        if not args.save:
            return
        changed = kept = 0
        for start in range(0, len(rows), BATCH):
            chunk = rows[start:start + BATCH]
            if args.missing or args.prior:  # another worker may have labelled some meanwhile: skip those
                left = {r[0] for r in conn.execute(
                    "select p.id from paragraphs p where p.id = any(%s) and not exists "
                    "(select 1 from paragraph_topics pt where pt.paragraph_id = p.id)", ([pid for pid, _ in chunk],))}
                chunk = [r for r in chunk if r[0] in left]
                if not chunk:
                    continue
            try:
                answers = classify_many([text for _, text in chunk])
            except LLMQuotaError as e:
                print(f"Stopped at the daily limit ({e}). Run again tomorrow to continue.")
                break
            except ValueError as e:  # the whole answer was unusable: these keep no change, next run retries
                print(f"  batch at {chunk[0][0]} skipped: {str(e)[:120]}", flush=True)
                kept += len(chunk)
                continue
            # A paragraph with no valid batch answer (often: a long one that touches more
            # than MAX_TOPICS subjects) gets one request of its own, whose 2nd attempt asks
            # for only the main topics (classify's TOO_MANY_HINT).
            for i, (_, text) in enumerate(chunk):
                if answers[i] is None:
                    try:
                        answers[i] = classify(text)
                    except ValueError:
                        pass  # stays None: kept, the next run tries again
                    except LLMQuotaError:
                        break
                    time.sleep(PAUSE_SECONDS)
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
