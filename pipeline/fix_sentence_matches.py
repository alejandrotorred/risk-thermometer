"""One-time fix (2026-11-30): re-check every paragraph marked "new" with compare.py layer 4.

A 10-K can cut one paragraph in two mid-sentence (Coca-Cola 2025); the half with no partner was
saved as "new" although its text was already in last year's report. This applies the same rule
the comparison now uses for every new 10-K:
  >= SENT_SAME of its sentences inside last year's report -> "minor"   (method "sentences")
  >= SENT_CHANGED                                          -> "changed" (method "sentences")
Topic labels are NOT touched (they were made for the paragraph's own text), so no AI calls.

    uv run --env-file .env python pipeline/fix_sentence_matches.py            # dry run: list only
    uv run --env-file .env python pipeline/fix_sentence_matches.py --apply    # write the changes
Needs the owner's DATABASE_URL (it also widens one CHECK rule on paragraph_diff, once).
"""

import argparse
import os

import psycopg

from compare import SENT_CHANGED, SENT_SAME, old_sentence_share, sentence_index

# The method list on paragraph_diff gets "sentences" (also in schema.sql).
WIDEN_CHECK = """
alter table paragraph_diff drop constraint if exists paragraph_diff_method_check;
alter table paragraph_diff add constraint paragraph_diff_method_check
  check (method in ('hash', 'words', 'embeddings', 'sentences'));
"""

NEW_ROWS = """
select d.id, p.id, p.filing_id, p.text, co.ticker,
       (select f2.id from filings f2 where f2.company_id = f.company_id and f2.form = f.form
          and f2.fiscal_year < f.fiscal_year order by f2.fiscal_year desc limit 1) as prev_filing
from paragraph_diff d
join paragraphs p on p.id = d.new_paragraph_id
join filings f on f.id = p.filing_id
join companies co on co.id = f.company_id
where d.status = 'new'
order by co.ticker, p.filing_id, p.position
"""


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="write the changes (default: dry run)")
    args = ap.parse_args()

    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        old_cache: dict[int, tuple[list[int], list[str]]] = {}
        changes = []
        rows = conn.execute(NEW_ROWS).fetchall()
        for diff_id, pid, fid, text, ticker, prev in rows:
            if prev is None:
                continue
            if prev not in old_cache:
                olds = conn.execute("select id, text from paragraphs where filing_id = %s order by position",
                                    (prev,)).fetchall()
                old_cache[prev] = ([o[0] for o in olds], sentence_index([{"text": o[1]} for o in olds]))
            ids, index = old_cache[prev]
            share, i = old_sentence_share(text, index)
            if i is not None and share >= SENT_CHANGED:
                status = "minor" if share >= SENT_SAME else "changed"
                changes.append((diff_id, status, round(share, 3), ids[i], ticker, text))

        print(f"Paragraphs marked new: {len(rows)}. To correct: {len(changes)} "
              f"({sum(c[1] == 'minor' for c in changes)} -> unchanged wording, "
              f"{sum(c[1] == 'changed' for c in changes)} -> rewritten).")
        for diff_id, status, share, old_id, ticker, text in changes:
            print(f"  {ticker:6} {status:8} {share:.0%} old #{old_id}: {text[:90]!r}")

        if args.apply and changes:
            conn.execute(WIDEN_CHECK)
            with conn.cursor() as cur:
                cur.executemany(
                    """update paragraph_diff set status = %s, method = 'sentences', similarity = %s,
                       coverage = null, old_paragraph_id = %s where id = %s and status = 'new'""",
                    [(status, share, old_id, diff_id) for diff_id, status, share, old_id, _, _ in changes])
            conn.commit()
            print(f"\nSaved {len(changes)} corrections.")

        # An old paragraph whose text lives on in a "sentences" match was not removed
        # (pre-push review 2026-11-30): drop its "removed" row too.
        stale = conn.execute("select count(*) from paragraph_diff r " + STALE_WHERE).fetchone()[0]
        print(f"Old paragraphs wrongly marked 'removed' (their text moved): {stale}")
        if args.apply and stale:
            conn.execute("delete from paragraph_diff r " + STALE_WHERE)
            conn.commit()
            print(f"Deleted {stale} 'removed' rows.")
        if not args.apply:
            print("\nDry run: nothing written. Add --apply to save.")


STALE_WHERE = """
where r.status = 'removed' and r.new_paragraph_id is null
  and exists (select 1 from paragraph_diff s
              where s.method = 'sentences' and s.old_paragraph_id = r.old_paragraph_id)"""


if __name__ == "__main__":
    main()
