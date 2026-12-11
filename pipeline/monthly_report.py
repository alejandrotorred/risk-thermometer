"""Monthly report (docs/master-plan.md growth item 7, decision 011): "this month, these risks moved".

Usage (from the project folder; the nightly 10-K job runs it after the alerts):
    uv run --env-file .env python pipeline/monthly_report.py               # last + this month
    uv run --env-file .env python pipeline/monthly_report.py --month 2026-11
    uv run --env-file .env python pipeline/monthly_report.py --dry-run     # print, save nothing
    uv run --env-file .env python pipeline/monthly_report.py --no-ai       # code-written text
    uv run --env-file .env python pipeline/monthly_report.py --month 2026-11 --force  # remake a final one

  1. [CODE] count the month's facts from the database: new 10-Ks (from the 10-K alerts),
            big rewrites and new risks, 8-K risk events, and the risks most often given
            new text across the latest 10-Ks. Every fact is one sentence (F1, F2...) in
            English and Spanish, written by code.
  2. [AI]   write a short summary (headline + 3-6 sentences, EN + ES) from those facts only.
            One call per report, and only when the facts changed (facts_hash).
  3. [CODE] check it: every sentence must cite real facts, and every number in it must be in
            the facts it cites. Sentences that fail are dropped; if too few are left, the
            summary is written by code from the fact sentences instead (writer = 'code').
  4. [CODE] save to monthly_reports (pipeline/sql/schema_reports.sql). This month = 'draft',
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
SEVERE_EN = {"1.05": "material cyberattack", "4.02": "accounts that can't be trusted", "1.03": "bankruptcy"}
SEVERE_ES = {"1.05": "ciberataque importante", "4.02": "cuentas no confiables", "1.03": "quiebra"}
# Mostly paperwork: stock exchange notices, ended contracts (often an old loan replaced by a
# new one), auditor changes. Counted apart so the report never calls them "serious".
ROUTINE_8K = ("3.01", "1.02", "4.01")
MOVE_MIN = 3  # a serious kind needs 3+ reports in one of the two months to be "grew"/"fell"
MOVE_RATIO = 1.5  # ...and a rate per checked day at least 1.5 times higher (or lower)
MOVE_MIN_DAYS = 5  # ...and 5+ checked days in each month, so 2 quiet days don't make a story
TOP_MOVES = 2  # risers and fallers named, each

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


SUFFIX = re.compile(r"[,\s]+(inc|corp|corporation|co|ltd|plc|llc|n\.?v|s\.?a)\.?$", re.I)


def tidy_name(name: str) -> str:
    """'VISIUM TECHNOLOGIES, INC.' -> 'Visium Technologies' (SEC names are often in capitals)."""
    out = name.strip()
    while SUFFIX.search(out):
        out = SUFFIX.sub("", out).strip()
    return out.title() if out.isupper() else out


def reports(n: int, lang: str) -> str:
    return f"{n} {'report' if n == 1 else 'reports'}" if lang == "en" else f"{n} {'informe' if n == 1 else 'informes'}"


def rate(x: float, lang: str) -> str:
    """1.2 -> '1.2' (EN) / '1,2' (ES): Spanish writes decimals with a comma."""
    return str(x) if lang == "en" else str(x).replace(".", ",")


def count_types(item_lists) -> dict[str, int]:
    out: dict[str, int] = {}
    for items in item_lists:
        for it in items:
            out[it] = out.get(it, 0) + 1
    return out


def is_serious(items: list[str]) -> bool:
    return any(it not in ROUTINE_8K for it in items)


def find_moves(now: dict[str, int], days: int, prev: dict[str, int], prev_days: int) -> list[dict]:
    """Serious 8-K kinds whose rate per checked day grew or fell clearly since last month.

    Up to TOP_MOVES risers and TOP_MOVES fallers, the biggest change first, risers first.
    """
    if days < MOVE_MIN_DAYS or prev_days < MOVE_MIN_DAYS:
        return []
    ups, downs = [], []
    for item in sorted(set(now) | set(prev)):
        if item in ROUTINE_8K:
            continue
        a, b = now.get(item, 0), prev.get(item, 0)
        if max(a, b) < MOVE_MIN:
            continue
        ra, rb = a / days, b / prev_days
        row = {"item": item, "now": a, "prev": b, "now_rate": round(ra, 1), "prev_rate": round(rb, 1)}
        if a >= MOVE_MIN and ra >= MOVE_RATIO * rb and row["now_rate"] > row["prev_rate"]:
            ups.append((ra / rb if rb else math.inf, {**row, "dir": "up"}))
        elif b >= MOVE_MIN and rb >= MOVE_RATIO * ra and row["now_rate"] < row["prev_rate"]:
            downs.append((rb / ra if ra else math.inf, {**row, "dir": "down"}))
    pick = lambda xs: [r for _, r in sorted(xs, key=lambda x: (-x[0], x[1]["item"]))[:TOP_MOVES]]  # noqa: E731
    return pick(ups) + pick(downs)


def build_facts(raw: dict) -> dict:
    """Turn the counted data of one month into fact sentences (EN + ES) and page tables.

    raw keys (see gather()): month (date), companies, compared, filings, rewrites, new_topics,
    events, event_days, prev_events, prev_days, prev_items (one list of 8-K items per event of
    the month before), ours (cik -> name), event_names, topics, topic_names, read.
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

    # 8-K risk events (all US companies, not only ours). Serious = at least one item that is
    # not routine paperwork.
    events, days = raw["events"], raw["event_days"]
    by_type = count_types(e["items"] for e in events)
    prev_types = count_types(raw.get("prev_items", []))
    types = sorted(by_type.items(), key=lambda kv: (-kv[1], kv[0]))
    serious_ev = [e for e in events if is_serious(e["items"])]
    serious_types = [(k, v) for k, v in types if k not in ROUTINE_8K]
    routine_n = len(events) - len(serious_ev)
    severe = [e for e in events if any(it in SEVERE_8K for it in e["items"])]
    ours = [e for e in events if e["cik"] in raw["ours"]]
    moves = find_moves(by_type, days, prev_types, raw["prev_days"])
    prev_serious = sum(1 for items in raw.get("prev_items", []) if is_serious(items))
    pm = prev_month(m)
    pe, ps = month_label(pm, "en"), month_label(pm, "es")
    if days == 0:
        add("eightk-none", f"No 8-K risk events were collected in {me}.",
            f"No se recogieron eventos de riesgo 8-K en {ms}.")
    else:
        add("eightk-total",
            f"On the {days} days checked in {me}, US companies filed {len(events)} reports (form 8-K) about events they must announce: {len(serious_ev)} about serious problems and {routine_n} mostly routine (stock exchange notices, ended contracts, auditor changes).",
            f"En los {days} días revisados de {ms}, empresas de EE. UU. presentaron {len(events)} informes (formulario 8-K) sobre hechos que deben anunciar: {len(serious_ev)} sobre problemas graves y {routine_n} casi siempre de rutina (avisos de bolsa, contratos terminados, cambios de auditor).")
        for mv in moves:
            ne, ns = raw["event_names"].get(mv["item"], mv["item"]), EVENTS_ES.get(mv["item"], mv["item"])
            if mv["dir"] == "up" and mv["prev"] == 0:
                add("eightk-up",
                    f"New this month: {reports(mv['now'], 'en')} of «{ne}» in {me}, none in {pe}.",
                    f"Nuevo este mes: {reports(mv['now'], 'es')} de «{ns}» en {ms}, ninguno en {ps}.")
            else:
                verb_en, verb_es = ("grew", "subieron") if mv["dir"] == "up" else ("fell", "bajaron")
                add(f"eightk-{mv['dir']}",
                    f"Reports of «{ne}» {verb_en}: {rate(mv['now_rate'], 'en')} per checked day in {me} ({reports(mv['now'], 'en')}), against {rate(mv['prev_rate'], 'en')} in {pe} ({reports(mv['prev'], 'en')}).",
                    f"Los informes de «{ns}» {verb_es}: {rate(mv['now_rate'], 'es')} por día revisado en {ms} ({reports(mv['now'], 'es')}), frente a {rate(mv['prev_rate'], 'es')} en {ps} ({reports(mv['prev'], 'es')}).")
        if serious_types:
            names_en = [f"{raw['event_names'].get(k, k)} ({v})" for k, v in serious_types[:TOP_TYPES]]
            names_es = [f"{EVENTS_ES.get(k, k)} ({v})" for k, v in serious_types[:TOP_TYPES]]
            add("eightk-types", f"The most common serious ones were: {and_list(names_en, 'en')}.",
                f"Los graves más comunes fueron: {and_list(names_es, 'es')}.")
        if severe:
            cos = sorted({tidy_name(e["company"]) for e in severe})
            shown = and_list(cos, "en") if len(cos) <= 3 else ", ".join(cos[:3])
            shown_es = and_list(cos, "es") if len(cos) <= 3 else ", ".join(cos[:3])
            more_en = f" and {len(cos) - 3} more" if len(cos) > 3 else ""
            more_es = f" y {len(cos) - 3} más" if len(cos) > 3 else ""
            # Name only the serious kinds that really happened, with how many of each, so the AI
            # summary cannot pick a kind from a list of examples (it once wrote "a cyberattack").
            got = [(k, sum(k in e["items"] for e in severe)) for k in SEVERE_8K]
            got = [(k, n) for k, n in got if n]
            kinds_en = [f"{SEVERE_EN[k]} ({n})" for k, n in got]
            kinds_es = [f"{SEVERE_ES[k]} ({n})" for k, n in got]
            add("eightk-severe",
                f"{len(severe)} of them were among the most serious kinds: {and_list(kinds_en, 'en')}. They came from {shown}{more_en}.",
                f"{len(severe)} fueron de los tipos más graves: {and_list(kinds_es, 'es')}. Vinieron de {shown_es}{more_es}.")
        if ours:
            names = sorted({raw["ours"][e["cik"]] for e in ours})
            add("eightk-ours",
                f"{len(ours)} came from companies on this site: {and_list(names, 'en')}.",
                f"{len(ours)} {'vino' if len(ours) == 1 else 'vinieron'} de empresas de este sitio: {and_list(names, 'es')}.")
        if raw["prev_days"] > 0:
            now_avg = round(len(serious_ev) / days, 1)
            before = round(prev_serious / raw["prev_days"], 1)
            add("eightk-vs",
                f"That is {now_avg} serious reports per checked day, against {before} in {pe}.",
                f"Son {rate(now_avg, 'es')} informes graves por día revisado, frente a {rate(before, 'es')} en {ps}.")

    # Market snapshot: the risks most often given NEW text in the latest 10-Ks.
    top = sorted(raw["topics"], key=lambda t: (-t["added"], t["topic"]))[:TOP_TOPICS]
    top = [t for t in top if t["added"] > 0]
    if top:
        en = [f"«{tn.get(t['topic'], t['topic'])}» ({t['added']})" for t in top]
        es = [f"«{TOPICS_ES.get(t['topic'], t['topic'])}» ({t['added']})" for t in top]
        add("market-top",
            f"Across the latest 10-Ks, the risks that the most companies gave new text were {and_list(en, 'en')} companies.",
            f"En los últimos 10-K, los riesgos a los que más empresas dieron texto nuevo fueron {and_list(es, 'es')} empresas.")
    if raw["read"] < 0.995:  # only worth saying while some paragraphs are still unread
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
                   "serious": len(serious_ev), "routine": routine_n,
                   "routine_items": list(ROUTINE_8K), "moves": moves,
                   "prev_types": sorted(prev_types.items(), key=lambda kv: (-kv[1], kv[0])),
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
    pick = ("tenk-count", "tenk-filing", "rewrite", "new-topic", "eightk-up", "eightk-down",
            "eightk-total", "eightk-severe", "eightk-ours", "market-top")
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
Many 8-K reports are routine paperwork (stock exchange notices, ended contracts, auditor
changes): never call the total number of 8-K reports "serious"; only the serious count is.
Lead with what changed since last month (risks that grew or fell, new 10-Ks, big rewrites),
then the serious events. In Spanish, write decimals with a comma (2,4). Answer in JSON only."""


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
    prev_items = [items for (items,) in q(
        "select items from risk_events where filed_at >= %s and filed_at < %s", prev, start)]
    prev_events = len(prev_items)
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
            "prev_events": prev_events, "prev_days": prev_days, "prev_items": prev_items, "ours": ours,
            "event_names": event_names, "topics": topics, "topic_names": topic_names,
            "read": (labelled / body) if body else 0.0}


def has_activity(raw: dict) -> bool:
    return bool(raw["filings"] or raw["events"] or raw["event_days"])


def make_report(conn, month: date, status: str, use_ai: bool, dry_run: bool, force: bool = False) -> None:
    label = month_label(month, "en")
    old = conn.execute("select status, writer, facts_hash from monthly_reports where month = %s",
                       (month,)).fetchone()
    if old and old[0] == "final" and old[1] == "ai" and not force:
        print(f"{label}: final report already saved, nothing to do.")
        return
    raw = gather(conn, month)
    if not has_activity(raw):
        print(f"{label}: no 10-Ks and no 8-K days yet, no report.")
        return
    facts = build_facts(raw)
    h = facts_hash(facts)
    if old and not force and old[2] == h and old[0] == status and (old[1] == "ai" or not use_ai):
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
            make_report(conn, month, status, use_ai, dry_run, "--force" in args)


if __name__ == "__main__":
    main()
