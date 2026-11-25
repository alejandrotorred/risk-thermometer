"""The 8-K reader agent: reads each risk 8-K of our companies and checks the company's last
10-K before it: "did they warn about this?"

Usage (from the project folder; the nightly job runs the first line):
    uv run --env-file .env python pipeline/event_reader.py                 (up to MAX_PER_RUN new 8-Ks)
    uv run --env-file .env python pipeline/event_reader.py --max 3
    uv run --env-file .env python pipeline/event_reader.py --accession 0000858877-26-000075 --dry-run

How it works, per 8-K (company_filings rows with a risk item, see events.RISK_ITEMS):
  [AI agent] Gemini gets the task and four tools, and decides itself which to use and when:
      list_documents()        the 8-K's documents (main form, press release, contracts...)
      read_document(name, p)  one part of a document as text           [EXTERNAL: SEC, our identity]
      search_10k(query)       the closest paragraphs of the company's last 10-K BEFORE the 8-K
                              (local embedding model, same as the comparison; free, on CPU)
      finish(...)             the final answer: what happened, why it matters, one exact quote,
                              and "warned before?" yes / partly / no with one exact 10-K quote
  [CODE] finish is checked before it is accepted: every quote must be real text from a document
         the agent read, the 10-K paragraph id must come from a search result, every number must
         appear in what it read, lengths and the yes/partly/no value are checked. A rejected answer
         goes back to the agent with the reason, so it can fix it (at most MAX_STEPS steps).
  [CODE] Saved in event_readings (schema_event_readings.sql) with the list of tools used.

The model only acts through these functions: it cannot open other web pages or write anywhere.
"""

import argparse
import json
import os
import re
import sys
from difflib import SequenceMatcher
from functools import cache

import psycopg

from events import RISK_ITEMS

# numpy, edgartools' Filing, the embedding model and the LLM client are imported inside the
# functions that use them, so `--count` runs with the light "events" install (no PyTorch).

MAX_PER_RUN = 8   # 8-Ks per night: ~4-8 model calls each, well under the free daily limit
MAX_STEPS = 10
PART_CHARS = 8_000  # one read_document part: enough for an Item section, small for the prompt
TOP_K = 5
READABLE = ("8-K", "EX-99", "EX-10")  # main form, press releases / letters, contracts
ITEM_LABELS = {item: label for item, label in RISK_ITEMS.values()}

TODO = """
    select e.accession_no, e.ticker, c.id, c.name, c.cik, e.filed_at, e.items, e.url
    from company_filings e
    join companies c on c.ticker = e.ticker
    left join event_readings r on r.accession_no = e.accession_no
    where e.form = '8-K' and e.items && %(risk)s and r.accession_no is null
      and (%(acc)s::text is null or e.accession_no = %(acc)s)
    order by e.filed_at desc
    limit %(n)s
"""

LAST_10K = """
    select f.id, f.fiscal_year, f.url from filings f
    where f.company_id = %s and f.form = '10-K' and f.filed_at < %s
      and exists (select 1 from paragraphs p where p.filing_id = f.id and p.kind = 'body')
    order by f.filed_at desc limit 1
"""

PARAGRAPHS = "select id, text from paragraphs where filing_id = %s and kind = 'body' order by position"

SAVE = """
    insert into event_readings (accession_no, ticker, filed_at, items, what_en, what_es, why_en,
        why_es, event_quote, event_doc_url, warned, warned_en, warned_es, tenk_paragraph_id,
        tenk_quote, tenk_year, tenk_url, steps, model)
    values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    on conflict (accession_no) do update set
        what_en = excluded.what_en, what_es = excluded.what_es, why_en = excluded.why_en,
        why_es = excluded.why_es, event_quote = excluded.event_quote,
        event_doc_url = excluded.event_doc_url, warned = excluded.warned,
        warned_en = excluded.warned_en, warned_es = excluded.warned_es,
        tenk_paragraph_id = excluded.tenk_paragraph_id, tenk_quote = excluded.tenk_quote,
        tenk_year = excluded.tenk_year, tenk_url = excluded.tenk_url, steps = excluded.steps,
        model = excluded.model, generated_at = now()
"""

SYSTEM = """You read one SEC 8-K filing (a company's report of an important event) for a public
website that explains company risks to everyone, including people with no finance background.

Work like a careful analyst:
1. list_documents, then read the main 8-K (the Item sections explain the event). Read a press
   release (EX-99) only if the 8-K points to it for the details.
2. If a 10-K is available, search it 1-3 times with short queries about THIS kind of event
   (e.g. "cyberattack on our systems", "restructuring and job cuts", "termination of credit agreement").
3. Call finish.

Rules for finish:
- Only facts written in the documents you read. Never guess causes, prices or what happens next.
- what: what happened, in 1-2 short plain sentences (who, what, how much, when).
- why: why it matters for the company or for people, in 1-2 plain sentences, no jargon.
- warned: "yes" if a 10-K paragraph clearly describes this kind of event as a risk; "partly" if it
  only mentions it in general words; "no" if you searched and nothing close came up; "none" only
  when no 10-K is available. Never say "no" without searching.
- Quotes: copy ONE sentence word for word from the text you read.
- Spanish fields: neutral Latin American Spanish, same meaning as the English ones.
- No investment advice, no opinions on the stock."""

FINISH_PARAMS = {
    "type": "object",
    "properties": {
        "what_en": {"type": "string"}, "what_es": {"type": "string"},
        "why_en": {"type": "string"}, "why_es": {"type": "string"},
        "event_document": {"type": "string", "description": "document name the quote is from"},
        "event_quote": {"type": "string", "description": "exact text from that document"},
        "warned": {"type": "string", "enum": ["yes", "partly", "no", "none"]},
        "warned_en": {"type": "string", "description": "one sentence: what the 10-K said, or that it did not"},
        "warned_es": {"type": "string"},
        "tenk_paragraph_id": {"type": "integer", "description": "for yes/partly: id from search_10k"},
        "tenk_quote": {"type": "string", "description": "for yes/partly: exact text from that paragraph"},
    },
    "required": ["what_en", "what_es", "why_en", "why_es", "event_document", "event_quote", "warned"],
}


def words(s: str) -> list[str]:
    """Letters and digits only, lower case: curly vs straight quotes, dashes, line breaks and
    table spacing never matter when comparing a quote with the source."""
    return re.findall(r"[a-z0-9]+", s.lower())


def sentences(text: str) -> list[str]:
    """Split a document into sentences (and lines), keeping the original text of each."""
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z\"“(])|\n\s*\n", text)
    return [re.sub(r"\s+", " ", p).strip() for p in parts if len(p.strip()) >= 20]


def match_quote(quote: str, text: str) -> str | None:
    """The REAL sentence (or two) of `text` that the agent's quote comes from, or None.

    A small model often changes a word or two when it copies, so the agent's quote is only used to
    FIND the passage: what we save and show is always the source's own words. A passage counts as
    found if it contains at least 85% of the quote's words, in the same order (difflib).
    """
    q = words(quote)
    if len(q) < 4:
        return None
    sents = sentences(text)
    cands = sents + [f"{a} {b}" for a, b in zip(sents, sents[1:])]
    best, best_score = None, 0.0
    qs = set(q)
    for c in cands:
        w = words(c)
        if len(qs & set(w)) < 0.85 * len(qs):
            continue
        m = SequenceMatcher(None, q, w, autojunk=False)
        score = sum(b.size for b in m.get_matching_blocks()) / len(q)
        if score > best_score or (score == best_score and best and len(c) < len(best)):
            best, best_score = c, score
    if best is None or best_score < 0.85:
        return None
    return best if len(best) <= 600 else best[:597].rsplit(" ", 1)[0] + "..."


def digits(s: str) -> str:
    return re.sub(r"(?<=\d)[,.](?=\d)", "", s)


NUMBER = re.compile(r"\d[\d,.]*\d|\d")


def numbers_ok(text: str, source: str) -> str | None:
    """Every number in `text` must appear in `source` (separators ignored, so 1,200 = 1.200)."""
    src = digits(source)
    for n in NUMBER.findall(text):
        if not re.search(rf"(?<!\d){re.escape(digits(n))}(?!\d)", src):
            return f"the number {n} does not appear in the documents you read"
    return None


@cache
def model_vectors(filing_id: int, conn_url: str):
    from compare import embed

    with psycopg.connect(conn_url) as conn:
        rows = conn.execute(PARAGRAPHS, (filing_id,)).fetchall()
    ids, texts = [r[0] for r in rows], [r[1] for r in rows]
    return ids, texts, embed(texts)[0]


class Reader:
    """The tools for ONE 8-K, plus what the agent saw (to check its final answer)."""

    def __init__(self, ev: dict, tenk: tuple | None, conn_url: str):
        from edgar import Filing

        self.ev, self.tenk, self.conn_url = ev, tenk, conn_url
        self.filing = Filing(form="8-K", filing_date=str(ev["filed_at"]), company=ev["name"],
                             cik=ev["cik"], accession_no=ev["accession_no"])
        self.docs = {a.document: a for a in self.filing.attachments
                     if a.document_type.upper().startswith(READABLE)}
        self.text: dict[str, str] = {}   # document name -> full text (once read)
        self.seen: dict[int, str] = {}   # 10-K paragraph id -> text shown to the agent
        self.searched = False

    def list_documents(self) -> list[dict]:
        return [{"name": n, "type": a.document_type, "description": a.description} for n, a in self.docs.items()]

    def read_document(self, name: str, part: int = 1) -> dict:
        if name not in self.docs:
            raise ValueError(f"no document {name!r}; use a name from list_documents")
        if name not in self.text:
            self.text[name] = re.sub(r"\n{3,}", "\n\n", self.docs[name].text() or "")
        full = self.text[name]
        parts = max(1, -(-len(full) // PART_CHARS))
        part = min(max(1, int(part)), parts)
        return {"part": part, "of": parts, "text": full[(part - 1) * PART_CHARS: part * PART_CHARS]}

    def search_10k(self, query: str) -> list[dict]:
        if not self.tenk:
            raise ValueError("no 10-K before this 8-K is available; use warned = none")
        import numpy as np

        from compare import embed

        self.searched = True
        ids, texts, vecs = model_vectors(self.tenk[0], self.conn_url)
        q = embed([query])[0][0]
        best = np.argsort(-(vecs @ q))[:TOP_K]
        out = []
        for i in best:
            shown = texts[i][:1500]
            self.seen[ids[i]] = shown
            out.append({"id": ids[i], "text": shown})
        return out

    def check(self, a: dict) -> str | None:
        """None if the final answer is acceptable, else the reason (sent back to the agent)."""
        for f, lo, hi in [("what_en", 30, 420), ("what_es", 30, 480), ("why_en", 30, 420), ("why_es", 30, 480)]:
            if not lo <= len(str(a.get(f, "")).strip()) <= hi:
                return f"{f} must be {lo}-{hi} characters"
        doc, quote = a.get("event_document", ""), str(a.get("event_quote", ""))
        if doc not in self.text:
            return f"event_document {doc!r} was not read; read it first or quote a document you read"
        real = match_quote(quote, self.text[doc])
        if not real:
            return "event_quote was not found in event_document: copy one sentence from it word for word"
        a["event_quote"] = real  # save the source's own words
        read = " ".join(self.text.values())
        for f in ("what_en", "what_es", "why_en", "why_es", "warned_en", "warned_es"):
            if problem := numbers_ok(str(a.get(f) or ""), read + " " + " ".join(self.seen.values())):
                return f"{f}: {problem}"
        warned = a.get("warned")
        if not self.tenk:
            return None if warned == "none" else "no 10-K is available, so warned must be none"
        if warned not in ("yes", "partly", "no"):
            return "a 10-K is available: search it, then set warned to yes, partly or no"
        if not self.searched:
            return "search the 10-K with search_10k before answering warned"
        for f, hi in (("warned_en", 300), ("warned_es", 340)):
            if not 20 <= len(str(a.get(f, "")).strip()) <= hi:
                return f"{f} must be 20-{hi} characters"
        if warned == "no":
            return None
        pid, tq = a.get("tenk_paragraph_id"), str(a.get("tenk_quote", ""))
        if pid not in self.seen:
            return "tenk_paragraph_id must be an id returned by search_10k"
        real = match_quote(tq, self.seen[pid])
        if not real:
            return "tenk_quote was not found in that paragraph: copy one sentence from it word for word"
        a["tenk_quote"] = real
        return None


def tools_for(r: Reader) -> list[dict]:
    t = [
        {"name": "list_documents", "description": "List the documents in this 8-K filing.",
         "parameters": {"type": "object", "properties": {}}, "fn": r.list_documents},
        {"name": "read_document", "description": f"Read one part ({PART_CHARS} characters) of a document as plain text.",
         "parameters": {"type": "object", "properties": {"name": {"type": "string"}, "part": {"type": "integer"}},
                        "required": ["name"]}, "fn": r.read_document},
    ]
    if r.tenk:
        t.append({"name": "search_10k",
                  "description": f"Find the {TOP_K} paragraphs of the company's {r.tenk[1]} 10-K risk section closest in meaning to a query.",
                  "parameters": {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]},
                  "fn": r.search_10k})
    return t


def task_for(ev: dict, tenk: tuple | None) -> str:
    items = ", ".join(f"{i} ({ITEM_LABELS[i]})" for i in ev["items"] if i in ITEM_LABELS)
    k = (f"The company's last 10-K before this 8-K is for fiscal year {tenk[1]}; search it with search_10k."
         if tenk else "No 10-K before this 8-K is available: set warned to none.")
    return f"Company: {ev['name']} ({ev['ticker']}). 8-K filed {ev['filed_at']}. Risk items: {items}.\n{k}"


def clean(s: str | None) -> str | None:
    """Trimmed text, with the site's non-breaking hyphen in form names (8‑K, 10‑K, 10‑Q)."""
    s = re.sub(r"\b(8|10)-(K|Q)\b", "\\1\u2011\\2", (s or "").strip())
    return s or None


def read_one(ev: dict, conn: psycopg.Connection, conn_url: str) -> tuple | None:
    from llm_client import AGENT_MODEL, run_agent

    tenk = conn.execute(LAST_10K, (ev["company_id"], ev["filed_at"])).fetchone()
    reader = Reader(ev, tenk, conn_url)
    finish = {"name": "finish", "description": "Give the final answer (checked by code).",
              "parameters": FINISH_PARAMS, "check": reader.check}
    a, steps = run_agent(SYSTEM, task_for(ev, tenk), tools_for(reader), finish, max_steps=MAX_STEPS)
    folder = ev["url"].rsplit("/", 1)[0]
    warned = None if a["warned"] == "none" else a["warned"]
    keep_quote = warned in ("yes", "partly")
    return (
        ev["accession_no"], ev["ticker"], ev["filed_at"], ev["items"],
        clean(a["what_en"]), clean(a["what_es"]), clean(a["why_en"]), clean(a["why_es"]),
        a["event_quote"].strip(), f"{folder}/{a['event_document']}",
        warned, clean(a.get("warned_en")) if warned else None, clean(a.get("warned_es")) if warned else None,
        a["tenk_paragraph_id"] if keep_quote else None, a["tenk_quote"].strip() if keep_quote else None,
        tenk[1] if tenk else None, tenk[2] if tenk else None,
        json.dumps(steps), AGENT_MODEL,
    )


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--max", type=int, default=MAX_PER_RUN)
    p.add_argument("--accession")
    p.add_argument("--dry-run", action="store_true", help="print the answers, save nothing")
    p.add_argument("--count", action="store_true",
                   help="only print how many risk 8-Ks wait (light install; for the nightly job's guard)")
    args = p.parse_args()
    if args.count:
        with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
            n = len(conn.execute(TODO, {"risk": sorted(ITEM_LABELS), "acc": None, "n": 10_000}).fetchall())
        print(n)
        if out := os.environ.get("GITHUB_OUTPUT"):
            with open(out, "a") as f:
                f.write(f"todo={n}\n")
        return
    from llm_client import LLMQuotaError

    url = os.environ["DATABASE_URL"]
    risk = sorted(ITEM_LABELS)
    with psycopg.connect(url, autocommit=True) as conn:
        cur = conn.execute(TODO, {"risk": risk, "acc": args.accession, "n": args.max})
        cols = ["accession_no", "ticker", "company_id", "name", "cik", "filed_at", "items", "url"]
        todo = [dict(zip(cols, r)) for r in cur.fetchall()]
        print(f"8-Ks to read: {len(todo)}", flush=True)
        done = failed = 0
        for ev in todo:
            print(f"- {ev['ticker']} {ev['filed_at']} {ev['items']}", flush=True)
            try:
                row = read_one(ev, conn, url)
            except LLMQuotaError as e:
                print(f"  stop: {e}", flush=True)
                break
            except Exception as e:  # one bad filing must not stop the others; tried again next run
                failed += 1
                print(f"  failed: {str(e)[:300]}", flush=True)
                continue
            steps = json.loads(row[17])
            for s in steps:
                if s["args"].get("rejected"):
                    print(f"  (fixed after: {s['args']['rejected']})", flush=True)
            print(f"  warned={row[10]} steps={[s['tool'] for s in steps]}\n  {row[4]}\n  {row[6]}", flush=True)
            print(f"  8-K quote: {row[8]}", flush=True)
            if row[11]:
                print(f"  10-K: {row[11]}\n  10-K quote: {row[14]}", flush=True)
            if args.dry_run:
                print(f"  ES: {row[5]} | {row[7]} | {row[12]}", flush=True)
            if not args.dry_run:
                conn.execute(SAVE, row)
            done += 1
        print(f"Read {done}, failed {failed}.", flush=True)
    if todo and failed == len(todo):
        sys.exit(1)


if __name__ == "__main__":
    main()
