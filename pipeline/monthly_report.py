"""Monthly report (MASTER_PLAN growth item 7, decision 011): "this month, these risks moved".

Usage (from the project folder; the nightly 10-K job runs it after the alerts):
    uv run --env-file .env python pipeline/monthly_report.py               # last + this month
    uv run --env-file .env python pipeline/monthly_report.py --month 2026-11
    uv run --env-file .env python pipeline/monthly_report.py --dry-run     # print, save nothing
    uv run --env-file .env python pipeline/monthly_report.py --no-ai       # code-written text

  1. [CODE] count the month's facts from the database: new 10-Ks (from the 10-K alerts),
            big rewrites and new risks, 8-K risk events, and the risks most often given
            new text across the latest 10-Ks. Every fact is one sentence (F1, F2...) in
            English and Spanish, written by code.
  2. [AI]   write a short summary (headline + 3-6 sentences, EN + ES) from those facts only.
            One call per report, and only when the facts changed (facts_hash).
  3. [CODE] check it: every sentence must cite real facts, and every number in it must be in
            the facts it cites. Sentences that fail are dropped; if too few are left, the
            summary is written by code from the fact sentences instead (writer = 'code').
  4. [CODE] save to monthly_reports (pipeline/schema_reports.sql). This month = 'draft',
            updated every night; last month = 'final' (made once, on the 1st).

The AI uses REPORT_MODEL (another model than the labelling), so a day when the labelling
used its whole free quota does not block the report.
"""

import hashlib
import json
import math
import os
import re
import sys
from datetime import date

FIRST_MONTH = date(2026, 11, 1)  # first month with 8-K data (the daily 8-K job started then)
TOP_FILINGS = 3  # 10-Ks named one by one (the most rewritten)
TOP_TYPES = 3  # 8-K types named
TOP_TOPICS = 3  # risks named in the market snapshot
SEVERE_8K = ("1.05", "4.02", "1.03")  # cyberattack, untrustworthy accounts, bankruptcy

MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August",
             "September", "October", "November", "December"]
MONTHS_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
             "septiembre", "octubre", "noviembre", "diciembre"]

TOPICS_ES = {
    "macroeconomy": "La economía", "tariffs-trade": "Aranceles y comercio",
    "geopolitics": "Guerras y tensión política", "supply-chain": "Cadena de suministro",
    "competition": "Competencia", "innovation-rd": "Innovación y nuevos productos",
    "energy-commodities": "Energía y materias primas",
    "cybersecurity": "Ciberataques y filtraciones de datos",
    "artificial-intelligence": "Inteligencia artificial",
    "regulation-legal": "Leyes, demandas e investigaciones", "tax": "Impuestos",
    "climate-environment": "Clima y desastres naturales", "talent-labor": "Trabajadores y talento",
    "financial": "Dinero y mercados", "intellectual-property": "Patentes e ideas",
    "product-quality": "Defectos y seguridad de productos",
    "health-crises": "Pandemias y crisis sanitarias", "other": "Otro",
}
EVENTS_ES = {
    "1.02": "Terminó un contrato importante", "1.03": "Quiebra", "1.05": "Ciberataque grave",
    "2.04": "Una deuda venció antes de tiempo", "2.05": "Reestructuración o cierre",
    "2.06": "Gran pérdida de valor de algo que posee", "3.01": "Problema o cambio de bolsa",
    "4.01": "Cambio de auditor", "4.02": "Cuentas pasadas no confiables",
}


# ---------- 1. facts (pure functions: tested in test_monthly_report.py) ----------

def month_label(month: date, lang: str) -> str:
    names = MONTHS_EN if lang == "en" else MONTHS_ES
    return f"{names[month.month - 1]} {month.year}"


def next_month(month: date) -> date:
    return date(month.year + (month.month == 12), month.month % 12 + 1, 1)


def prev_month(month: date) -> date:
    return date(month.year - (month.month == 1), (month.month - 2) % 12 + 1, 1)


def pct(x: float) -> int:
    """0.745 -> 75. Half rounds UP, like the website's Math.round (Python's round() gives 74)."""
    return math.floor(100 * x + 0.5)


def short_date(d: str, lang: str) -> str:
    y, m, day = (int(p) for p in d.split("-"))
    return f"{MONTHS_EN[m - 1]} {day}" if lang == "en" else f"{day} de {MONTHS_ES[m - 1]}"


def and_list(items: list[str], lang: str) -> str:
    if len(items) <= 1:
        return "".join(items)
    return f"{', '.join(items[:-1])} {'and' if lang == 'en' else 'y'} {items[-1]}"


def build_facts(raw: dict) -> dict:
    """Turn the counted data of one month into fact sentences (EN + ES) and page tables.

    raw keys (see gather()): month (date), companies, compared, filings, rewrites, new_topics,
    events, event_days, prev_events, prev_days, ours (cik -> name), event_names, topics,
    topic_names, read.
    """
    m = raw["month"]
    me, ms = month_label(m, "en"), month_label(m, "es")
    tn = raw["topic_names"]
    items: list[dict] = []

    def add(key: str, en: str, es: str) -> None:
        items.append({"id": f"F{len(items) + 1}", "key": key, "en": en, "es": es})

    add("coverage",
        f"The site follows {raw['companies']} large US companies; {raw['compared']} of them have two 10-Ks to compare.",
        f"El sitio sigue a {raw['companies']} grandes empresas de EE. UU.; {raw['compared']} tienen dos 10-K para comparar.")

    # 10-Ks filed this month (one alert per new 10-K), the most rewritten first.
    filings = sorted(raw["filings"], key=lambda f: -f["share_moved"])
    n = len(filings)
    if n == 0:
        add("tenk-count", f"No company on the site filed a new 10-K in {me}.",
            f"Ninguna empresa del sitio presentó un nuevo 10-K en {ms}.")
    else:
        add("tenk-count",
            f"{n} {'company' if n == 1 else 'companies'} on the site filed a new 10-K in {me}.",
            f"{n} {'empresa' if n == 1 else 'empresas'} del sitio {'presentó' if n == 1 else 'presentaron'} un nuevo 10-K en {ms}.")
    for f in filings[:TOP_FILINGS]:
        p = pct(f["share_moved"])
        add("tenk-filing",
            f"{f['company']} ({f['ticker']}) filed its 10-K on {short_date(f['filed'], 'en')}: {p}% of its risk paragraphs are new or rewritten since the year before.",
            f"{f['company']} ({f['ticker']}) presentó su 10-K el {short_date(f['filed'], 'es')}: el {p}% de sus párrafos de riesgo son nuevos o reescritos respecto al año anterior.")

    for r in raw["rewrites"]:
        moved = r["new"] + r["changed"]
        add("rewrite",
            f"{r['company']} rewrote most of its «{tn.get(r['topic'], r['topic'])}» risk: {moved} of {r['paragraphs']} paragraphs are new or rewritten.",
            f"{r['company']} reescribió casi todo su riesgo «{TOPICS_ES.get(r['topic'], r['topic'])}»: {moved} de {r['paragraphs']} párrafos son nuevos o reescritos.")
    for r in raw["new_topics"]:
        add("new-topic",
            f"{r['company']} added a risk it did not cover the year before: «{tn.get(r['topic'], r['topic'])}».",
            f"{r['company']} agregó un riesgo que no cubría el año anterior: «{TOPICS_ES.get(r['topic'], r['topic'])}».")

    # 8-K risk events (all US companies, not only ours).
    events, days = raw["events"], raw["event_days"]
    by_type: dict[str, int] = {}
    for e in events:
        for it in e["items"]:
            by_type[it] = by_type.get(it, 0) + 1
    types = sorted(by_type.items(), key=lambda kv: (-kv[1], kv[0]))
    severe = [e for e in events if any(it in SEVERE_8K for it in e["items"])]
    ours = [e for e in events if e["cik"] in raw["ours"]]
    if days == 0:
        add("eightk-none", f"No 8-K risk events were collected in {me}.",
            f"No se recogieron eventos de riesgo 8-K en {ms}.")
    else:
        add("eightk-total",
            f"On the {days} days checked in {me}, US companies filed {len(events)} reports (form 8-K) about serious events (cyberattacks, bankruptcies, auditor changes and similar).",
            f"En los {days} días revisados de {ms}, empresas de EE. UU. presentaron {len(events)} informes (formulario 8-K) sobre hechos graves (ciberataques, quiebras, cambios de auditor y similares).")
        if types:
            names_en = [f"{raw['event_names'].get(k, k)} ({v})" for k, v in types[:TOP_TYPES]]
            names_es = [f"{EVENTS_ES.get(k, k)} ({v})" for k, v in types[:TOP_TYPES]]
            add("eightk-types", f"The most common were: {and_list(names_en, 'en')}.",
                f"Los más comunes fueron: {and_list(names_es, 'es')}.")
        if severe:
            cos = sorted({e["company"] for e in severe})
            add("eightk-severe",
                f"{len(severe)} of them were among the most serious kinds (material cyberattack, accounts that can't be trusted, bankruptcy), from {len(cos)} {'company' if len(cos) == 1 else 'companies'}.",
                f"{len(severe)} fueron de los tipos más graves (ciberataque importante, cuentas no confiables, quiebra), de {len(cos)} {'empresa' if len(cos) == 1 else 'empresas'}.")
        if ours:
            names = sorted({raw["ours"][e["cik"]] for e in ours})
            add("eightk-ours",
                f"{len(ours)} came from companies on this site: {and_list(names, 'en')}.",
                f"{len(ours)} {'vino' if len(ours) == 1 else 'vinieron'} de empresas de este sitio: {and_list(names, 'es')}.")
        if raw["prev_days"] > 0:
            now_avg = round(len(events) / days, 1)
            before = round(raw["prev_events"] / raw["prev_days"], 1)
            add("eightk-vs",
                f"That is {now_avg} per checked day, against {before} in {month_label(prev_month(m), 'en')}.",
                f"Son {now_avg} por día revisado, frente a {before} en {month_label(prev_month(m), 'es')}.")

    # Market snapshot: the risks most often given NEW text in the latest 10-Ks.
    top = sorted(raw["topics"], key=lambda t: (-t["added"], t["topic"]))[:TOP_TOPICS]
    top = [t for t in top if t["added"] > 0]
    if top:
        en = [f"«{tn.get(t['topic'], t['topic'])}» ({t['added']})" for t in top]
        es = [f"«{TOPICS_ES.get(t['topic'], t['topic'])}» ({t['added']})" for t in top]
        add("market-top",
            f"Across the latest 10-Ks, the risks that the most companies gave new text were {and_list(en, 'en')} companies.",
            f"En los últimos 10-K, los riesgos a los que más empresas dieron texto nuevo fueron {and_list(es, 'es')} empresas.")
    add("read",
        f"Our AI has read {pct(raw['read'])}% of the risk paragraphs in the latest 10-Ks so far, so these counts can still grow.",
        f"Nuestra IA ya leyó el {pct(raw['read'])}% de los párrafos de riesgo de los últimos 10-K, así que estas cifras aún pueden crecer.")

    return {
        "month": m.isoformat(),
        "items": items,
        "filings": filings,
        "rewrites": raw["rewrites"],
        "new_topics": raw["new_topics"],
        "eightk": {"days": days, "total": len(events), "types": types,
                   "severe": [{"company": e["company"], "items": e["items"], "filed": e["filed"],
                               "url": e["url"]} for e in severe],
                   "ours": [{"company": raw["ours"][e["cik"]], "items": e["items"],
                             "filed": e["filed"], "url": e["url"]} for e in ours],
                   "prev_total": raw["prev_events"], "prev_days": raw["prev_days"]},
        "topics": top,
        "companies": raw["companies"],
        "read": round(raw["read"], 3),
    }


def facts_hash(facts: dict) -> str:
    return hashlib.sha256(json.dumps(facts, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


# ---------- 2-3. summary: AI, checked by code, or written by code ----------

NUMBER = re.compile(r"\d+(?:[.,]\d+)*")


def numbers_in(text: str) -> set[str]:
    """'1,277 companies, 4.5 per day' -> {'1277', '4.5'}. Commas in thousands are dropped;
    a Spanish decimal comma ('4,5') becomes '4.5', so both languages compare equal."""
    out = set()
    for n in NUMBER.findall(text):
        if re.fullmatch(r"\d{1,3}(,\d{3})+", n):
            n = n.replace(",", "")
        out.add(n.replace(",", "."))
    return out


def check_summary(answer: object, facts: dict, lang: str) -> dict | None:
    """Keep only sentences that cite real facts and whose numbers are all in those facts.

    Returns {"headline", "sentences": [{"text", "facts"}]} or None if too little is left.
    """
    if not isinstance(answer, dict) or not isinstance(answer.get(lang), dict):
        return None
    part = answer[lang]
    by_id = {f["id"]: f for f in facts["items"]}
    every_number = set().union(*(numbers_in(f[lang]) for f in facts["items"]))
    kept = []
    for s in part.get("sentences") or []:
        if not isinstance(s, dict) or not isinstance(s.get("text"), str):
            continue
        text = s["text"].strip()
        cites = [c for c in (s.get("facts") or []) if isinstance(c, str) and c in by_id]
        if not text or not cites or len(text) > 400:
            continue
        allowed = set().union(*(numbers_in(by_id[c][lang]) for c in cites))
        if numbers_in(text) <= allowed:
            kept.append({"text": text, "facts": cites})
    headline = part.get("headline")
    if (not isinstance(headline, str) or not headline.strip() or len(headline) > 140
            or not numbers_in(headline) <= every_number or len(kept) < 2):
        return None
    return {"headline": headline.strip(), "sentences": kept[:6]}


def code_summary(facts: dict, lang: str) -> dict:
    """No AI: the headline and sentences are the fact sentences themselves."""
    pick = ("tenk-count", "tenk-filing", "rewrite", "new-topic", "eightk-total", "eightk-severe",
            "eightk-ours", "market-top")
    chosen, seen = [], set()
    for f in facts["items"]:
        if f["key"] in pick and not (f["key"] == "tenk-filing" and "tenk-filing" in seen):
            chosen.append({"text": f[lang], "facts": [f["id"]]})
            seen.add(f["key"])
    label = month_label(date.fromisoformat(facts["month"]), lang)
    headline = f"Risk report: {label}" if lang == "en" else f"Informe de riesgos: {label}"
    return {"headline": headline, "sentences": chosen[:6]}


SYSTEM = """You write a short monthly report for a public website about the risks that large
US companies disclose in their SEC filings. Readers include non-experts: use plain, simple
words, no jargon, no idioms. Use ONLY the numbered facts given. Do not add causes, opinions,
predictions or investment advice. Every number you write must appear in the facts you cite.
Answer in JSON only."""


def ai_prompt(facts: dict) -> str:
    m = date.fromisoformat(facts["month"])
    en = "\n".join(f"{f['id']}: {f['en']}" for f in facts["items"])
    es = "\n".join(f"{f['id']}: {f['es']}" for f in facts["items"])
    return f"""Month: {month_label(m, 'en')}.

Facts (English):
{en}

The same facts (Spanish):
{es}

Write the report twice, in English and in Latin American Spanish.
- headline: one short sentence (max 12 words) with the month's main story.
- sentences: 3 to 6 sentences that tell the month in order of importance. Each sentence
  lists the fact ids it uses in "facts".
JSON shape:
{{"en": {{"headline": "...", "sentences": [{{"text": "...", "facts": ["F2"]}}]}},
  "es": {{"headline": "...", "sentences": [{{"text": "...", "facts": ["F2"]}}]}}}}"""


def write_summary(facts: dict, use_ai: bool) -> tuple[dict, str, str | None]:
    """Returns (summary, writer, model)."""
    if use_ai:
        from llm_client import REPORT_MODEL, LLMQuotaError, ask_json
        try:
            answer = ask_json(ai_prompt(facts), system=SYSTEM, model=REPORT_MODEL)
            en, es = check_summary(answer, facts, "en"), check_summary(answer, facts, "es")
            if en and es:
                return {"en": en, "es": es}, "ai", REPORT_MODEL
            print("  AI summary failed the checks; using the code-written summary.")
        except (LLMQuotaError, ValueError) as e:
            print(f"  No AI summary ({e.__class__.__name__}: {str(e)[:120]}); using code.")
    return {"en": code_summary(facts, "en"), "es": code_summary(facts, "es")}, "code", None


# ---------- 4. database ----------

def gather(conn, month: date) -> dict:
    start, end = month, next_month(month)
    prev = prev_month(month)
    q = lambda sql, *a: conn.execute(sql, a).fetchall()  # noqa: E731

    companies = q("select count(*) from companies")[0][0]
    compared = q("select count(*) from filing_rank where rank = 1 and n_filings >= 2")[0][0]
    filings = [{"ticker": t, "company": c, "sector": s, "filed": d.isoformat(), "url": u,
                "share_moved": float(f.get("share_moved") or 0), "new": f.get("new", 0),
                "changed": f.get("changed", 0), "body": f.get("body", 0)}
               for t, c, s, d, u, f in q("""
        select ticker, company, sector, event_date, url, facts from alerts
        where kind = 'tenk-filed' and event_date >= %s and event_date < %s""", start, end)]
    rewrites, new_topics = [], []
    for kind, c, t, topic, f in q("""
        select kind, company, ticker, topic, facts from alerts
        where kind in ('topic-rewrite', 'new-topic') and event_date >= %s and event_date < %s
        order by event_date, id""", start, end):
        row = {"company": c, "ticker": t, "topic": topic, "new": f.get("new", 0),
               "changed": f.get("changed", 0), "paragraphs": f.get("paragraphs", 0)}
        (rewrites if kind == "topic-rewrite" else new_topics).append(row)
    events = [{"cik": cik, "company": c, "items": items, "filed": d.isoformat(), "url": u}
              for cik, c, items, d, u in q("""
        select cik, company, items, filed_at, url from risk_events
        where filed_at >= %s and filed_at < %s order by filed_at, accession_no""", start, end)]
    days = q("select count(*) from event_days where day >= %s and day < %s", start, end)[0][0]
    prev_events = q("select count(*) from risk_events where filed_at >= %s and filed_at < %s", prev, start)[0][0]
    prev_days = q("select count(*) from event_days where day >= %s and day < %s", prev, start)[0][0]
    ours = dict(q("select cik, name from companies where cik is not null"))
    event_names = dict(q("select item, label from event_types"))
    topics = [{"topic": t, "added": a, "mention": n} for t, a, n in q("""
        select topic, count(*) filter (where added > 0), count(*) filter (where paragraphs > 0)
        from filing_topics where rank = 1 and topic <> 'other' group by topic""")]
    topic_names = dict(q("select slug, name from topics"))
    body, labelled = q("select coalesce(sum(body), 0), coalesce(sum(labelled), 0) from filing_stats where rank = 1")[0]
    return {"month": month, "companies": companies, "compared": compared, "filings": filings,
            "rewrites": rewrites, "new_topics": new_topics, "events": events, "event_days": days,
            "prev_events": prev_events, "prev_days": prev_days, "ours": ours,
            "event_names": event_names, "topics": topics, "topic_names": topic_names,
            "read": (labelled / body) if body else 0.0}


def has_activity(raw: dict) -> bool:
    return bool(raw["filings"] or raw["events"] or raw["event_days"])


def make_report(conn, month: date, status: str, use_ai: bool, dry_run: bool) -> None:
    label = month_label(month, "en")
    old = conn.execute("select status, writer, facts_hash from monthly_reports where month = %s",
                       (month,)).fetchone()
    if old and old[0] == "final" and old[1] == "ai":
        print(f"{label}: final report already saved, nothing to do.")
        return
    raw = gather(conn, month)
    if not has_activity(raw):
        print(f"{label}: no 10-Ks and no 8-K days yet, no report.")
        return
    facts = build_facts(raw)
    h = facts_hash(facts)
    if old and old[2] == h and old[0] == status and (old[1] == "ai" or not use_ai):
        print(f"{label}: facts unchanged since the last run, nothing to do.")
        return
    summary, writer, model = write_summary(facts, use_ai)
    print(f"{label} ({status}, written by {writer}): {summary['en']['headline']}")
    for s in summary["en"]["sentences"]:
        print(f"  - {s['text']}  [{', '.join(s['facts'])}]")
    if dry_run:
        return
    conn.execute("""
        insert into monthly_reports (month, status, generated_at, facts, summary, writer, model, facts_hash)
        values (%s, %s, now(), %s, %s, %s, %s, %s)
        on conflict (month) do update set status = excluded.status, generated_at = now(),
            facts = excluded.facts, summary = excluded.summary, writer = excluded.writer,
            model = excluded.model, facts_hash = excluded.facts_hash""",
                 (month, status, json.dumps(facts, ensure_ascii=False),
                  json.dumps(summary, ensure_ascii=False), writer, model, h))


def main() -> None:
    import psycopg

    args = sys.argv[1:]
    dry_run, use_ai = "--dry-run" in args, "--no-ai" not in args
    today = date.today()
    this_month = date(today.year, today.month, 1)
    if "--month" in args:
        m = date.fromisoformat(args[args.index("--month") + 1] + "-01")
        plan = [(m, "final" if m < this_month else "draft")]
    else:
        plan = [(prev_month(this_month), "final"), (this_month, "draft")]
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        for month, status in plan:
            if month < FIRST_MONTH:
                print(f"{month_label(month, 'en')}: before the first report month, skipped.")
                continue
            make_report(conn, month, status, use_ai, dry_run)


if __name__ == "__main__":
    main()
