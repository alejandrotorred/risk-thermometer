"""Smart Risk Alerts (decision 006): turn newly loaded filings into alerts, never twice.

Usage (from the project folder; both nightly GitHub jobs run it after loading):
    uv run --env-file .env python pipeline/alerts.py --source 10-K        # after the 10-K job
    uv run --env-file .env python pipeline/alerts.py --source 8-K         # after the 8-K job
    uv run --env-file .env python pipeline/alerts.py --source all --dry-run   # print, save nothing

[CODE] No AI call here and no AI score. It reads what is already in the database:
  10-K: the latest and previous 10-K of every company (paragraph_diff = new / changed /
        removed, paragraph_topics = the AI's topic labels, made earlier by classify.py)
  8-K:  risk_events (the item number tells the type, no AI)
and writes rows to `alerts` (pipeline/sql/schema_alerts.sql). Only psycopg is needed, so it runs
in the light "events" dependency group.

Alert kinds (the numbers of the feature request):
  1 new-topic      a risk category in the latest 10-K that the previous 10-K did not cover
  2 topic-rewrite  most of a risk's paragraphs are new or rewritten
  3 sector-spread  2+ companies of one sector started covering the same risk
  4 tenk-filed     a new 10-K, with how much of its risk section changed
  5 eightk-event   a new 8-K risk event: any for our companies, the severe types for all
  6 market-trend   3+ companies (and 20%+ of the sample) started covering the same risk, or
                   an 8-K type is filed far more often than usual
  7 "changes in companies you follow" is not a separate row: the website matches every
    alert against the visitor's watchlist (it lives in their browser, no accounts).

No duplicates: every alert has a dedup_key made of what it is about (the SEC accession
number + topic, or sector + topic + companies). The insert says "on conflict do nothing",
so re-running the job, or reloading a company, never makes the same alert again.

Topic alerts (1, 2, 3, 6) need BOTH reports labelled for 70%+ of their paragraphs (like the
Trends page). Otherwise "new topic" could just mean "not labelled yet": no alert then.

Priority is transparent: novelty + magnitude + breadth points, each with a fixed rule below.
The website adds relevance (your watchlist) and recency, and shows every part.
"""

import os
import sys
from dataclasses import asdict, dataclass, field
from datetime import date, timedelta

MIN_COVERAGE = 0.7  # share of risk paragraphs with an AI label, in BOTH reports
REWRITE_MIN = 3  # topic-rewrite: at least 3 paragraphs new or rewritten...
REWRITE_SHARE = 0.5  # ...and at least half of the topic's paragraphs
MAX_REWRITES = 2  # per 10-K: only the 2 biggest rewrites (a fully rewritten section is ONE story,
                  # told by the tenk-filed alert, not 8 notifications)
SECTOR_MIN = 2  # sector-spread: companies of one sector that started covering a risk
MARKET_MIN, MARKET_SHARE, MARKET_SAMPLE = 3, 0.2, 5  # market-trend (10-K): 3+ cos, 20%+, sample 5+
EIGHTK_DAYS = 30  # 8-K alerts look at the last 30 days (older events are not "new")
CLUSTER_RECENT, CLUSTER_BASE = 30, 90  # 8-K cluster: last 30 days vs the 90 days before
CLUSTER_MIN, CLUSTER_RATIO = 5, 2.0  # ...5+ events and at least 2x the usual rate

# 8-K items that matter for EVERY company (also outside our list): rare and serious.
SEVERE_8K = {"1.05": 30, "4.02": 30, "1.03": 30}
# Novelty points for the other items (only shown for our companies).
OTHER_8K = {"2.06": 20, "2.04": 20, "3.01": 18, "4.01": 15, "1.02": 15, "2.05": 15}


@dataclass
class Alert:
    dedup_key: str
    kind: str
    event_date: date
    novelty: int
    magnitude: int
    breadth: int
    facts: dict
    ticker: str | None = None
    company: str | None = None
    sector: str | None = None
    topic: str | None = None
    form: str | None = None
    accession_no: str | None = None
    url: str | None = None


@dataclass
class Pair:
    """One company's latest 10-K next to its previous one, with the counts we need."""
    ticker: str
    company: str
    sector: str
    accession: str
    url: str | None
    filed: date | None
    year: int
    old_year: int
    body: int  # risk paragraphs in the latest 10-K
    labelled: int
    new: int  # paragraphs new vs the previous 10-K
    changed: int  # rewritten (same place, different meaning)
    removed: int  # previous 10-K paragraphs that are gone
    old_body: int
    old_labelled: int
    topics: dict[str, tuple[int, int, int]] = field(default_factory=dict)  # topic -> (paragraphs, new, changed)
    old_topics: dict[str, int] = field(default_factory=dict)  # topic -> paragraphs
    quotes: dict[str, str] = field(default_factory=dict)  # topic -> one paragraph (new first)

    @property
    def covered(self) -> bool:
        return (self.body > 0 and self.old_body > 0 and self.labelled >= MIN_COVERAGE * self.body
                and self.old_labelled >= MIN_COVERAGE * self.old_body)

    def started(self) -> list[str]:
        """Topics in the latest 10-K that were absent from the previous one."""
        return sorted(t for t, (n, _, _) in self.topics.items() if n > 0 and not self.old_topics.get(t))


def cap(x: float, top: int) -> int:
    return max(0, min(top, round(x)))


# --- 10-K alerts ------------------------------------------------------------------------------

def company_alerts(p: Pair) -> list[Alert]:
    """Kinds 4 (always), 1 and 2 (only when both reports are labelled enough)."""
    if not p.filed:  # no reliable date = no alert (we never invent one)
        return []
    base = dict(event_date=p.filed, ticker=p.ticker, company=p.company, sector=p.sector,
                form="10-K", accession_no=p.accession, url=p.url)
    moved = p.new + p.changed
    share = moved / p.body if p.body else 0
    top = sorted(((n_new + n_ch, t) for t, (_, n_new, n_ch) in p.topics.items() if n_new + n_ch), reverse=True)[:3]
    rewrites = [(n_new + n_ch, t) for t, (n, n_new, n_ch) in p.topics.items()
                if p.old_topics.get(t) and n_new + n_ch >= REWRITE_MIN and n_new + n_ch >= REWRITE_SHARE * n]
    out = [Alert(
        dedup_key=f"tenk-filed:{p.accession}", kind="tenk-filed", **base,
        novelty=10, magnitude=cap(60 * share, 30), breadth=0,  # 50%+ of paragraphs moved = full 30
        facts={"year": p.year, "old_year": p.old_year, "body": p.body, "new": p.new, "changed": p.changed,
               "removed": p.removed, "share_moved": round(share, 3),
               "top_topics": [t for _, t in top] if p.covered else [], "covered": p.covered,
               "rewrites": len(rewrites) if p.covered else 0},
    )]
    if not p.covered:
        return out
    for t in p.started():
        n, n_new, _ = p.topics[t]
        out.append(Alert(
            dedup_key=f"new-topic:{p.accession}:{t}", kind="new-topic", topic=t, **base,
            novelty=30, magnitude=cap(10 * n, 30), breadth=0,
            facts={"year": p.year, "old_year": p.old_year, "paragraphs": n, "new": n_new,
                   "quote": p.quotes.get(t)},
        ))
    for _, t in sorted(rewrites, key=lambda x: (-x[0], x[1]))[:MAX_REWRITES]:
        n, n_new, n_ch = p.topics[t]
        out.append(Alert(
            dedup_key=f"topic-rewrite:{p.accession}:{t}", kind="topic-rewrite", topic=t, **base,
            novelty=15, magnitude=cap(6 * (n_new + n_ch), 30), breadth=0,
            facts={"year": p.year, "old_year": p.old_year, "paragraphs": n, "old_paragraphs": p.old_topics[t],
                   "new": n_new, "changed": n_ch, "share_moved": round((n_new + n_ch) / n, 3),
                   "quote": p.quotes.get(t)},
        ))
    return out


def spread_alerts(pairs: list[Pair]) -> list[Alert]:
    """Kinds 3 (per sector) and 6 (whole sample): who STARTED covering a risk."""
    sample = [p for p in pairs if p.covered and p.filed]
    out: list[Alert] = []

    def starters(group: list[Pair]) -> dict[str, list[Pair]]:
        by: dict[str, list[Pair]] = {}
        for p in group:
            for t in p.started():
                by.setdefault(t, []).append(p)
        return by

    sectors: dict[str, list[Pair]] = {}
    for p in sample:
        sectors.setdefault(p.sector, []).append(p)
    for sector, group in sorted(sectors.items()):
        for t, who in sorted(starters(group).items()):
            if len(who) < SECTOR_MIN:
                continue
            tickers = sorted(p.ticker for p in who)
            out.append(Alert(
                # The companies are part of the key: one more company = a new, real change.
                dedup_key=f"sector-spread:{sector}:{t}:{','.join(tickers)}", kind="sector-spread",
                event_date=max(p.filed for p in who), sector=sector, topic=t,
                novelty=20, magnitude=cap(30 * len(who) / len(group), 30), breadth=cap(5 * len(who), 20),
                facts={"companies": tickers, "sample": len(group),
                       "filings": [{"ticker": p.ticker, "year": p.year, "url": p.url} for p in who]},
            ))
    if len(sample) >= MARKET_SAMPLE:
        for t, who in sorted(starters(sample).items()):
            if len(who) < MARKET_MIN or len(who) < MARKET_SHARE * len(sample):
                continue
            tickers = sorted(p.ticker for p in who)
            out.append(Alert(
                dedup_key=f"market-trend:10-K:{t}:{','.join(tickers)}", kind="market-trend",
                event_date=max(p.filed for p in who), topic=t, form="10-K",
                novelty=25, magnitude=cap(60 * len(who) / len(sample), 30), breadth=cap(4 * len(who), 20),
                facts={"source": "10-K", "companies": tickers, "sample": len(sample),
                       "sectors": sorted({p.sector for p in who})},
            ))
    return out


# --- 8-K alerts -------------------------------------------------------------------------------

def eightk_alerts(events: list[dict], ours: dict[int, tuple[str, str, str]], labels: dict[str, str],
                  today: date) -> list[Alert]:
    """Kind 5. events: rows of risk_events. ours: cik -> (ticker, name, sector)."""
    out = []
    since = today - timedelta(EIGHTK_DAYS)
    for e in events:
        if e["filed_at"] < since:
            continue
        mine = ours.get(e["cik"])
        items = list(e["items"])
        severe = [i for i in items if i in SEVERE_8K]
        if not mine and not severe:
            continue  # routine item at a company outside our list: not worth a notification
        novelty = max(SEVERE_8K.get(i) or OTHER_8K.get(i, 12) for i in items)
        out.append(Alert(
            dedup_key=f"eightk-event:{e['accession_no']}", kind="eightk-event", event_date=e["filed_at"],
            ticker=mine[0] if mine else None, company=mine[1] if mine else e["company"],
            sector=mine[2] if mine else None, form="8-K", accession_no=e["accession_no"], url=e["url"],
            novelty=novelty, magnitude=cap(10 * len(items), 30), breadth=0,
            facts={"items": items, "labels": {i: labels.get(i, i) for i in items},
                   "severe": severe, "in_our_list": bool(mine)},
        ))
    return out


def cluster_alerts(counts: dict[str, tuple[int, int]], days_covered: int, labels: dict[str, str],
                   today: date) -> list[Alert]:
    """Kind 6 from 8-Ks: an item filed far more often in the last 30 days than in the 90 before.

    counts: item -> (events in the last 30 days, events in the 90 days before). Needs 120 days
    of checked history, otherwise the "usual rate" is unknown and nothing is said.
    """
    if days_covered < CLUSTER_RECENT + CLUSTER_BASE:
        return []
    out = []
    week = today - timedelta(today.weekday())  # at most one alert per item per week
    for item, (recent, before) in sorted(counts.items()):
        usual = before * CLUSTER_RECENT / CLUSTER_BASE
        if recent < CLUSTER_MIN or recent < CLUSTER_RATIO * max(usual, 1):
            continue
        ratio = recent / usual if usual else None
        out.append(Alert(
            dedup_key=f"market-trend:8-K:{item}:{week.isoformat()}", kind="market-trend", event_date=today,
            form="8-K", novelty=25, magnitude=cap(10 * (ratio or 3), 30), breadth=cap(recent / 2, 20),
            facts={"source": "8-K", "item": item, "label": labels.get(item, item), "recent": recent,
                   "usual": round(usual, 1), "ratio": round(ratio, 2) if ratio else None,
                   "window_days": CLUSTER_RECENT},
        ))
    return out


# --- Database ---------------------------------------------------------------------------------

def read_pairs(conn) -> list[Pair]:
    """Latest + previous 10-K of every company that has both, with counts and topics."""
    rows = conn.execute("""
        select r.filing_id, r.rank, r.ticker, c.name, c.sector, r.fiscal_year, f.accession_no, f.url, f.filed_at,
               count(distinct p.id) filter (where p.kind = 'body'),
               count(distinct p.id) filter (where p.kind = 'body' and exists (
                   select 1 from paragraph_topics t where t.paragraph_id = p.id)),
               count(distinct p.id) filter (where p.kind = 'body' and dn.status = 'new'),
               count(distinct p.id) filter (where p.kind = 'body' and dn.status = 'changed'),
               count(distinct p.id) filter (where p.kind = 'body' and dold.status = 'removed')
        from filing_rank r
        join filings f on f.id = r.filing_id
        join companies c on c.id = r.company_id
        join paragraphs p on p.filing_id = r.filing_id
        left join paragraph_diff dn on dn.new_paragraph_id = p.id
        left join paragraph_diff dold on dold.old_paragraph_id = p.id
        where r.rank <= 2 and r.n_filings >= 2
        group by r.filing_id, r.rank, r.ticker, c.name, c.sector, r.fiscal_year, f.accession_no, f.url, f.filed_at
    """).fetchall()
    latest = {r[2]: r for r in rows if r[1] == 1}
    prev = {r[2]: r for r in rows if r[1] == 2}
    ids = [r[0] for r in rows]
    topics: dict[int, dict] = {}
    for fid, topic, n, n_new, n_ch in conn.execute("""
        select p.filing_id, t.topic, count(distinct p.id),
               count(distinct p.id) filter (where dn.status = 'new'),
               count(distinct p.id) filter (where dn.status = 'changed')
        from paragraphs p
        join paragraph_topics t on t.paragraph_id = p.id
        left join paragraph_diff dn on dn.new_paragraph_id = p.id
        where p.filing_id = any(%s) and p.kind = 'body' and t.topic <> 'other'
        group by p.filing_id, t.topic""", (ids,)):
        topics.setdefault(fid, {})[topic] = (n, n_new, n_ch)
    quotes: dict[int, dict] = {}
    # One paragraph per (latest filing, topic) for the alert's detail page: new text first,
    # then rewritten, then a readable length, then the order in the report.
    for fid, topic, text in conn.execute("""
        select distinct on (p.filing_id, t.topic) p.filing_id, t.topic, left(p.text, 700)
        from paragraphs p
        join paragraph_topics t on t.paragraph_id = p.id
        left join paragraph_diff dn on dn.new_paragraph_id = p.id
        where p.filing_id = any(%s) and p.kind = 'body' and t.topic <> 'other'
        order by p.filing_id, t.topic,
                 case dn.status when 'new' then 0 when 'changed' then 1 else 2 end,
                 (length(p.text) between 200 and 900) desc, p.position""",
            ([r[0] for r in latest.values()],)):
        quotes.setdefault(fid, {})[topic] = text

    pairs = []
    for ticker, r in sorted(latest.items()):
        o = prev.get(ticker)
        if not o:
            continue
        pairs.append(Pair(
            ticker=ticker, company=r[3], sector=r[4], accession=r[6], url=r[7], filed=r[8], year=r[5],
            old_year=o[5], body=r[9], labelled=r[10], new=r[11], changed=r[12], removed=o[13],
            old_body=o[9], old_labelled=o[10],
            topics=topics.get(r[0], {}), old_topics={t: v[0] for t, v in topics.get(o[0], {}).items()},
            quotes=quotes.get(r[0], {}),
        ))
    return pairs


def read_8k(conn, today: date):
    since = today - timedelta(CLUSTER_RECENT + CLUSTER_BASE)
    cols = ("accession_no", "cik", "company", "filed_at", "items", "url")
    events = [dict(zip(cols, r)) for r in conn.execute(
        f"select {', '.join(cols)} from risk_events where filed_at >= %s order by filed_at, accession_no", (since,))]
    ours = {cik: (t, n, s) for t, n, s, cik in conn.execute(
        "select ticker, name, sector, cik from companies where cik is not null")}
    labels = dict(conn.execute("select item, label from event_types").fetchall())
    first = conn.execute("select min(day) from event_days").fetchone()[0]
    days_covered = (today - first).days if first else 0
    cut = today - timedelta(CLUSTER_RECENT)
    counts: dict[str, list[int]] = {}
    for e in events:
        for i in e["items"]:
            c = counts.setdefault(i, [0, 0])
            c[0 if e["filed_at"] >= cut else 1] += 1
    return events, ours, labels, days_covered, {k: (a, b) for k, (a, b) in counts.items()}


INSERT = """
    insert into alerts (dedup_key, kind, event_date, ticker, company, sector, topic, form, accession_no,
                        url, novelty, magnitude, breadth, facts, run_id)
    values (%(dedup_key)s, %(kind)s, %(event_date)s, %(ticker)s, %(company)s, %(sector)s, %(topic)s,
            %(form)s, %(accession_no)s, %(url)s, %(novelty)s, %(magnitude)s, %(breadth)s, %(facts)s, %(run_id)s)
    on conflict (dedup_key) do nothing
    returning id"""


def build(conn, source: str, today: date) -> tuple[list[Alert], int]:
    """Every alert the current data supports (the database then drops the ones it has)."""
    alerts: list[Alert] = []
    checked = 0
    if source in ("10-K", "all"):
        pairs = read_pairs(conn)
        checked += len(pairs)
        for p in pairs:
            alerts += company_alerts(p)
        alerts += spread_alerts(pairs)
    if source in ("8-K", "all"):
        events, ours, labels, days_covered, counts = read_8k(conn, today)
        checked += len(events)
        alerts += eightk_alerts(events, ours, labels, today)
        alerts += cluster_alerts(counts, days_covered, labels, today)
    return alerts, checked


def main() -> None:
    import psycopg
    from psycopg.types.json import Jsonb

    words = sys.argv[1:]
    source = words[words.index("--source") + 1] if "--source" in words else "all"
    if source not in ("10-K", "8-K", "all"):
        sys.exit("--source must be 10-K, 8-K or all")
    dry_run = "--dry-run" in words
    today = date.today()
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        if dry_run:
            alerts, checked = build(conn, source, today)
            have = {r[0] for r in conn.execute("select dedup_key from alerts where dedup_key = any(%s)",
                                               ([a.dedup_key for a in alerts],))}
            for a in alerts:
                mark = "  (exists)" if a.dedup_key in have else ""
                print(f"{a.event_date} {a.kind:14} {a.ticker or a.sector or '-':12} {a.topic or '':24} "
                      f"{a.novelty}+{a.magnitude}+{a.breadth}{mark}")
            print(f"Dry run: {checked} checked, {len(alerts)} alerts, {len(alerts) - len(have)} would be new.")
            return
        # The run row is saved first (its own small transaction), so even a crash leaves a record.
        run_id = conn.execute("insert into alert_runs (source) values (%s) returning id", (source,)).fetchone()[0]
        try:
            alerts, checked = build(conn, source, today)
            new = 0
            with conn.transaction(), conn.cursor() as cur:  # all alerts of a run, or none
                for a in alerts:
                    row = {**asdict(a), "facts": Jsonb(a.facts), "run_id": run_id}
                    cur.execute(INSERT, row)
                    new += cur.fetchone() is not None
            conn.execute("""update alert_runs set finished_at = now(), n_checked = %s, n_new = %s,
                            n_existing = %s where id = %s""", (checked, new, len(alerts) - new, run_id))
            print(f"Alerts ({source}): {checked} checked, {new} new, {len(alerts) - new} already there.")
        except Exception as e:
            conn.execute("update alert_runs set finished_at = now(), error = %s where id = %s",
                         (f"{type(e).__name__}: {e}"[:1000], run_id))
            raise


if __name__ == "__main__":
    main()
