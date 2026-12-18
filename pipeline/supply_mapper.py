"""The supply-chain mapper agent: reads each company's latest 10-K risk section and lists who
and what it depends on, by name: suppliers, contract manufacturers, customers, critical
materials and places, each with an exact quote.

Usage (from the project folder; the nightly job runs the first line):
    uv run --env-file .env python pipeline/supply_mapper.py                (up to MAX_PER_RUN unmapped 10-Ks)
    uv run --env-file .env python pipeline/supply_mapper.py --max 3
    uv run --env-file .env python pipeline/supply_mapper.py --ticker NVDA --dry-run
    uv run --env-file .env python pipeline/supply_mapper.py --ticker NVDA --redo   (map it again)

How it works, per 10-K:
  [CODE] Picks the paragraphs that can name a dependency: labelled supply-chain, or with words
         like supplier, foundry, sole source, customer, raw material (CANDIDATE regex).
  [AI agent] Gemini gets them and two tools, and decides itself what else to look for:
      find(words)   paragraphs of the same 10-K that contain these words (e.g. "Taiwan", "TSMC")
      finish(links) the final list: kind, name as written, dependency, role (EN + ES), paragraph
                    id and an exact quote
  [CODE] Every link is checked: the paragraph was shown to the agent, the quote is real text of
         it, the name appears in the quote, people-facing text has no invented numbers, names of
         companies are proper names (not "our suppliers"), and "sole source" needs words that say
         so (otherwise code lowers it). The first time links fail, they go back to the agent with
         the reasons; after that, failing links are dropped and counted.
  [CODE] Saved in supply_maps + supply_links (pipeline/sql/schema_supply_map.sql).

The model only acts through these functions: it cannot open web pages or write anywhere.
"""

import argparse
import json
import os
import re
import sys

import psycopg

from text_check import clean, match_quote, numbers_ok, words

MAX_PER_RUN = 5     # 10-Ks per night: ~2-5 model calls each, so at most ~25 (free-tier-guardian, 2026-12-18)
MAX_STEPS = 8
MAX_LINKS = 25
PROMPT_CHARS = 60_000  # candidate paragraphs sent at the start (~15k tokens)
FIND_TOP = 6
KINDS = ("supplier", "manufacturer", "customer", "material", "place")
DEPENDENCY = ("sole", "key", "named")

CANDIDATE = re.compile(
    r"supplier|suppl(?:y|ies) chain|sole[- ]source|single[- ]source|sole supplier|foundr|"
    r"contract manufactur|third[- ]party manufactur|subcontract|vendor|raw material|component|"
    r"wafer|rare earth|customer[s]? (?:accounted|represent)|largest customer|significant customer|"
    r"concentrat|Taiwan|China|Korea|Japan|Vietnam|Malaysia|India|Mexico",
    re.I,
)
SOLE = re.compile(r"\b(sole|single|only one|one supplier|one source|exclusive(?:ly)?|unique source)\b", re.I)
KEY = re.compile(r"\b(sole|single|limited number|few|small number|significant|substantial|major|principal|"
                 r"primary|primarily|predominant\w*|key|largest|depend\w*|rel(?:y|ies|iance)|concentrat\w*|"
                 r"majority|most of|substantially all|large portion)\b", re.I)
# A place counts only if its sentence is about supply or production there (not taxes, laws, war).
SUPPLY_WORDS = re.compile(r"manufactur|\bsuppl(?:y|ies|ier|iers|ied)\b|assembl|fabricat|foundr|\bfactor(?:y|ies)\b|"
                          r"\bfacilit(?:y|ies)\b|\bplants?\b|\bproduction\b|\bproduc(?:e|ed|es)\b|component|"
                          r"\bsourc(?:e|es|ed|ing)\b|vendor|outsourc|wafer|packag|\bmin(?:e|es|ing)\b|logistic|shipping|\bports?\b", re.I)
GENERIC = {"our", "the", "third", "party", "third-party", "suppliers", "supplier", "customers", "customer",
           "manufacturers", "vendors", "partners", "certain", "other", "various", "foundries", "some", "key"}
SUFFIX = re.compile(r"[,\s]+(inc\.?|incorporated|corporation|corp\.?|co\.?|company|ltd\.?|limited|llc|plc|"
                    r"n\.?v\.?|s\.a\.?|ag|se|holdings?|group)$", re.I)
ALIASES = {
    "taiwan semiconductor manufacturing": "TSMC", "taiwan semiconductor": "TSMC",
    "samsung electronics": "Samsung", "hon hai precision industry": "Foxconn", "hon hai": "Foxconn",
    "people's republic of china": "China", "prc": "China", "mainland china": "China", "china mainland": "China",
    "republic of korea": "South Korea", "korea": "South Korea", "amazon web services": "AWS",
    "sk hynix": "SK hynix", "micron technology": "Micron", "intel": "Intel",
    "rare earth elements": "rare earths", "rare earth": "rare earths", "rare earth minerals": "rare earths",
    "aluminium": "aluminum",
}

TENK = """
select f.id, f.fiscal_year, f.url, co.id, co.ticker, co.name
from filings f join companies co on co.id = f.company_id
where f.form = '10-K'
  and f.fiscal_year = (select max(fiscal_year) from filings g where g.company_id = f.company_id and g.form = '10-K')
  and (%(ticker)s::text is null or co.ticker = %(ticker)s)
  and (%(redo)s or not exists (select 1 from supply_maps m where m.filing_id = f.id))
order by co.ticker
limit %(n)s
"""
PARAGRAPHS = """
select p.id, p.text, exists (select 1 from paragraph_topics t where t.paragraph_id = p.id and t.topic = 'supply-chain')
from paragraphs p where p.filing_id = %s and p.kind = 'body' order by p.position
"""
SAVE_MAP = """
insert into supply_maps (filing_id, ticker, fiscal_year, n_links, n_dropped, steps, model)
values (%s, %s, %s, %s, %s, %s, %s)
on conflict (filing_id) do update set n_links = excluded.n_links, n_dropped = excluded.n_dropped,
  steps = excluded.steps, model = excluded.model, generated_at = now()
"""
SAVE_LINK = """
insert into supply_links (filing_id, ticker, fiscal_year, kind, entity, as_written, dependency,
  role_en, role_es, paragraph_id, quote) values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
"""

SYSTEM = """You map the supply chain a US public company describes in the risk section of its
annual report (10-K). You get paragraphs from it, each with an id.

List every NAMED dependency: a supplier or contract manufacturer (a company name such as TSMC,
Foxconn, Samsung), a customer named as important, a critical material (such as rare earths,
helium, cobalt, lithium, neon) or a place where key supply or production is (a country or region
such as Taiwan, China, Malaysia). Use find(words) to look for names the paragraphs hint at, for
example a country where manufacturing happens or a supplier named in another paragraph.

Rules:
- Only names written in the text. Never add a name from your own knowledge. "Our suppliers" or
  "a foundry in Asia" is not a company name: skip it (but "Asia" alone is not useful either).
- kind: supplier (sells parts, materials or services to the company), manufacturer (makes,
  assembles or tests the company's products for it), customer, material, place.
- dependency: sole = the text says sole, single or only source; key = the text says it relies on
  it, a limited number, significant or most; named = only mentioned.
- role_en / role_es: what it does for this company, in 3-12 plain words, no numbers unless in the
  quote (e.g. "Makes most of our chips" / "Fabrica la mayoría de nuestros chips"). Spanish: neutral
  Latin American.
- quote: copy ONE sentence from that paragraph word for word, the one with the name.
- At most 25 links, the most important first. If the text names nothing, call finish with [].
- A place counts only if the text says supply, manufacturing, assembly or a key supplier is there.
  Skip places named only for taxes, laws, regulation, sales markets, war or sanctions.
- Do not list the company itself, its own subsidiaries, competitors or government agencies.
- Spanish: neutral Latin American, everyday words, no Spain-only words; usual terms (obleas for
  wafers, semiconductores, cadena de suministro, plantas de fabricación). Never invent a word. Same
  meaning as role_en, nothing added."""

LINK = {
    "type": "object",
    "properties": {
        "kind": {"type": "string", "enum": list(KINDS)},
        "name": {"type": "string", "description": "the name exactly as written in the quote"},
        "dependency": {"type": "string", "enum": list(DEPENDENCY)},
        "role_en": {"type": "string"},
        "role_es": {"type": "string"},
        "paragraph_id": {"type": "integer"},
        "quote": {"type": "string"},
    },
    "required": ["kind", "name", "dependency", "role_en", "role_es", "paragraph_id", "quote"],
}
FINISH_PARAMS = {"type": "object", "properties": {"links": {"type": "array", "items": LINK}}, "required": ["links"]}


def canonical(name: str) -> str:
    """One display name for the same company or place written in different ways."""
    n = re.sub(r"\s+", " ", name.replace("’", "'")).strip()
    # "Taiwan Semiconductor Manufacturing Company (TSMC)", also with the bracket cut off
    n = re.sub(r"\s*\(\s*[\"“]?[A-Za-z&.]{2,10}[\"”]?\s*\)?$", "", n)
    n = n.strip(" .,;:\"'()")
    n = re.sub(r"^the\s+", "", n, flags=re.I)
    while (m := SUFFIX.search(n)) and m.start() > 0:
        n = n[: m.start()].strip(" .,")
    return ALIASES.get(n.lower(), n)


def name_in(name: str, quote: str) -> bool:
    """Every word of the name (or of its short form: "Microsoft" for "Microsoft Corporation")
    appears in the quote, case and punctuation ignored."""
    q = set(words(quote))
    return any(w and set(w) <= q for w in (words(name), words(canonical(name))))


def looks_proper(name: str) -> bool:
    """A real name: starts with a capital or digit, and is not just generic words."""
    return bool(re.match(r"[A-Z0-9]", name.strip())) and not set(words(name)) <= GENERIC


class Mapper:
    """The tools for ONE 10-K, plus what the agent was shown (to check its final answer)."""

    def __init__(self, company: str, paragraphs: list[tuple[int, str, bool]]):
        self.company = company
        self.all = {pid: text for pid, text, _ in paragraphs}
        self.seen: dict[int, str] = {}
        self.warned_once = False
        self.dropped = 0
        self.kept: list[dict] = []

    def first_batch(self, paragraphs: list[tuple[int, str, bool]]) -> list[dict]:
        out, size = [], 0
        ranked = sorted(paragraphs, key=lambda p: (not p[2],))  # supply-chain labelled first, then order
        for pid, text, labelled in ranked:
            if not (labelled or CANDIDATE.search(text)):
                continue
            if size + len(text) > PROMPT_CHARS:
                break
            self.seen[pid] = text
            out.append({"id": pid, "text": text})
            size += len(text)
        return sorted(out, key=lambda p: p["id"])

    def find(self, words_: str) -> list[dict]:
        terms = [t for t in re.split(r"[,;]|\s+or\s+", words_) if t.strip()]
        if not terms:
            raise ValueError("give one or more words, for example 'Taiwan' or 'sole source'")
        out = []
        for pid, text in self.all.items():
            if any(re.search(rf"\b{re.escape(t.strip())}", text, re.I) for t in terms):
                out.append({"id": pid, "text": text[:2000], "already_shown": pid in self.seen})
                self.seen.setdefault(pid, text)
            if len(out) >= FIND_TOP:
                break
        return out or [{"result": f"no paragraph contains {words_!r}"}]

    def check_link(self, link: dict) -> tuple[dict | None, str | None]:
        kind, name = link.get("kind"), str(link.get("name", "")).strip()
        if kind not in KINDS:
            return None, f"kind must be one of {', '.join(KINDS)}"
        pid = link.get("paragraph_id")
        if pid not in self.seen:
            return None, "paragraph_id must be an id you were shown"
        quote = match_quote(str(link.get("quote", "")), self.seen[pid])
        if not quote:
            return None, "quote not found in that paragraph: copy one sentence word for word"
        if not name or not name_in(name, quote):
            return None, "the name must be written in the quote"
        if kind in ("supplier", "manufacturer", "customer", "place") and not looks_proper(name):
            return None, f"{name!r} is not a name: skip generic words like 'our suppliers'"
        if kind == "place" and not SUPPLY_WORDS.search(quote):
            return None, f"{name}: the quote is not about supply or production there (skip places named for taxes, laws or conflicts)"
        own = words(self.company)[:1]
        if kind != "place" and own and words(name)[:1] == own:
            return None, "do not list the company itself"
        roles = {}
        for f, hi in (("role_en", 90), ("role_es", 110)):
            r = re.sub(r"\s+", " ", str(link.get(f, ""))).strip()
            if not 5 <= len(r) <= hi:
                return None, f"{f} must be 5-{hi} characters"
            if problem := numbers_ok(r, quote):
                return None, f"{f}: {problem}"
            roles[f] = r
        dep = link.get("dependency")
        if dep not in DEPENDENCY:
            return None, "dependency must be sole, key or named"
        if dep == "sole" and not SOLE.search(quote):  # code lowers a claim the quote does not support
            dep = "key" if KEY.search(quote) else "named"
        elif dep == "key" and not KEY.search(quote):
            dep = "named"
        return {"kind": kind, "entity": canonical(name), "as_written": name, "dependency": dep,
                **roles, "paragraph_id": pid, "quote": quote}, None

    def check(self, a: dict) -> str | None:
        links = a.get("links")
        if not isinstance(links, list):
            return "links must be a list (empty if nothing is named)"
        kept, problems, keys = [], [], set()
        for i, link in enumerate(links[:MAX_LINKS]):
            ok, problem = self.check_link(dict(link))
            if problem:
                problems.append(f"link {i + 1} ({link.get('name', '?')}): {problem}")
            elif (ok["kind"], ok["entity"].lower()) not in keys:
                keys.add((ok["kind"], ok["entity"].lower()))
                kept.append(ok)
        if problems and not self.warned_once:
            self.warned_once = True
            return "Fix or remove these links, then call finish again with the full list: " + "; ".join(problems[:10])
        self.dropped = len(problems)
        self.kept = kept
        return None

    def last_resort(self, a: dict) -> str | None:
        """No step left to fix the warned links: keep the good ones, drop (and count) the rest."""
        self.warned_once = True
        return self.check(a)


def task_for(ticker: str, name: str, year: int, batch: list[dict]) -> str:
    return (f"Company: {name} ({ticker}). 10-K for fiscal year {year}, risk section.\n"
            f"Paragraphs (JSON):\n{json.dumps(batch, ensure_ascii=False)}")


def map_one(f: tuple, conn: psycopg.Connection) -> tuple[Mapper, list[dict]]:
    from llm_client import MODEL, run_agent

    filing_id, year, _url, _cid, ticker, name = f
    paragraphs = conn.execute(PARAGRAPHS, (filing_id,)).fetchall()
    m = Mapper(name, paragraphs)
    batch = m.first_batch(paragraphs)
    tools = [{"name": "find", "description": f"Find up to {FIND_TOP} paragraphs of this 10-K that contain any of these words (comma-separated).",
              "parameters": {"type": "object", "properties": {"words": {"type": "string"}}, "required": ["words"]},
              "fn": lambda words: m.find(words)}]
    finish = {"name": "finish", "description": "Give the final list of links (checked by code).",
              "parameters": FINISH_PARAMS, "check": m.check, "last_resort": m.last_resort}
    _, steps = run_agent(SYSTEM, task_for(ticker, name, year, batch), tools, finish, max_steps=MAX_STEPS, model=MODEL)
    return m, steps


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--max", type=int, default=MAX_PER_RUN)
    p.add_argument("--ticker")
    p.add_argument("--redo", action="store_true", help="map again even if already mapped")
    p.add_argument("--dry-run", action="store_true", help="print the links, save nothing")
    args = p.parse_args()
    from llm_client import MODEL, LLMQuotaError

    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        todo = conn.execute(TENK, {"ticker": args.ticker, "redo": args.redo or args.dry_run, "n": args.max}).fetchall()
        print(f"10-Ks to map: {len(todo)}", flush=True)
        done = failed = 0
        for f in todo:
            filing_id, year, _url, _cid, ticker, _name = f
            print(f"- {ticker} FY{year}", flush=True)
            try:
                m, steps = map_one(f, conn)
            except LLMQuotaError as e:
                print(f"  stop: {e}", flush=True)
                break
            except Exception as e:  # one bad filing must not stop the others; tried again next run
                failed += 1
                print(f"  failed: {str(e)[:300]}", flush=True)
                continue
            print(f"  steps={[s['tool'] for s in steps]} links={len(m.kept)} dropped={m.dropped}", flush=True)
            for k in m.kept:
                print(f"  {k['kind']:12} {k['dependency']:5} {k['entity']:28} {k['role_en']} | {k['role_es']}", flush=True)
            if not args.dry_run:
                with conn.transaction():
                    conn.execute(SAVE_MAP, (filing_id, ticker, year, len(m.kept), m.dropped, json.dumps(steps), MODEL))
                    conn.execute("delete from supply_links where filing_id = %s", (filing_id,))
                    for k in m.kept:
                        conn.execute(SAVE_LINK, (filing_id, ticker, year, k["kind"], k["entity"], k["as_written"],
                                                 k["dependency"], clean(k["role_en"]), clean(k["role_es"]),
                                                 k["paragraph_id"], k["quote"]))
            done += 1
        print(f"Mapped {done}, failed {failed}.", flush=True)
    if todo and failed == len(todo):
        sys.exit(1)


if __name__ == "__main__":
    main()
