-- Risk Thermometer: Smart Risk Alerts (decision 006).
--
-- An alert = "something meaningful changed in the real filings", written by pipeline/alerts.py
-- right after the nightly jobs load new data. One row per change, never twice (dedup_key).
-- The website reads them; WHO follows WHAT stays in each visitor's browser (no accounts yet).
--
-- How to run it: Supabase dashboard -> SQL Editor -> paste -> Run (or psycopg as owner).
-- Safe to run again ("if not exists", "create or replace", drop policy if exists).
--
-- No foreign keys to paragraphs/filings on purpose: load_db.py gives a company a clean slate
-- (new paragraph ids) on every reload, and an alert must survive that. It keeps the SEC's
-- accession number and the URL instead, which never change.

create table if not exists alerts (
    id           bigint generated always as identity primary key,
    dedup_key    text        not null unique,   -- e.g. 'new-topic:0000320193-25-000079:tax'
    kind         text        not null check (kind in (
                     'new-topic',       -- 1. a risk category the company did not cover last year
                     'topic-rewrite',   -- 2. big rewrite of an existing risk
                     'sector-spread',   -- 3. a risk spreading across more companies in a sector
                     'tenk-filed',      -- 4. a new 10-K with its main changes
                     'eightk-event',    -- 5. a relevant new 8-K risk event
                     'market-trend')),  -- 6. a market-wide shift across many companies
    created_at   timestamptz not null default now(),  -- when WE generated it
    event_date   date        not null,      -- when it happened at the SEC (filing date)
    ticker       text,                      -- null for sector / market alerts, or 8-Ks of
    company      text,                      --   companies outside our list
    sector       text,
    topic        text references topics (slug),
    form         text check (form in ('10-K', '8-K')),
    accession_no text,                      -- the source filing (null for sector / market)
    url          text,                      -- the original document at the SEC
    -- Transparent priority (decision 006): base points per factor, no AI score. The website
    -- adds "relevance to your watchlist" and "recency" in the browser, and shows the sum.
    novelty      smallint    not null check (novelty   between 0 and 40),
    magnitude    smallint    not null check (magnitude between 0 and 30),
    breadth      smallint    not null check (breadth   between 0 and 20),
    facts        jsonb       not null,      -- the numbers behind the alert (for "why")
    run_id       bigint                     -- alert_runs.id that made it
);
create index if not exists alerts_event_date on alerts (event_date desc, id desc);
create index if not exists alerts_ticker     on alerts (ticker);

-- One row per generation run: the record of what was checked and made, also when 0 alerts.
create table if not exists alert_runs (
    id          bigint generated always as identity primary key,
    source      text        not null check (source in ('10-K', '8-K', 'all')),
    started_at  timestamptz not null default now(),
    finished_at timestamptz,
    n_checked   integer,                    -- filings / events looked at
    n_new       integer,                    -- alerts inserted
    n_existing  integer,                    -- found again, skipped (dedup)
    error       text
);

-- Visitors read; nothing else (same two locks as every other table).
alter table alerts     enable row level security;
alter table alert_runs enable row level security;
drop policy if exists "anyone can read" on alerts;
drop policy if exists "anyone can read" on alert_runs;
create policy "anyone can read" on alerts     for select to anon, authenticated using (true);
create policy "anyone can read" on alert_runs for select to anon, authenticated using (true);
revoke all on alerts, alert_runs from anon, authenticated;
grant select on alerts to anon, authenticated;
-- alert_runs: every column EXCEPT `error` (security review 2026-11-19). A database error can
-- quote internal details (host, query parts); only our jobs and the owner may read it.
-- A good run = n_new is set (a failed run leaves it empty).
grant select (id, source, started_at, finished_at, n_checked, n_new, n_existing)
    on alert_runs to anon, authenticated;

-- The two nightly jobs write alerts with their own least-privilege users. Insert + select
-- only (no update, no delete): an alert, once made, is a record.
grant select, insert on alerts, alert_runs to tenk_loader, events_loader;
grant update (finished_at, n_checked, n_new, n_existing, error) on alert_runs to tenk_loader, events_loader;
drop policy if exists "loaders read"   on alerts;
drop policy if exists "loaders add"    on alerts;
drop policy if exists "loaders read"   on alert_runs;
drop policy if exists "loaders add"    on alert_runs;
drop policy if exists "loaders finish" on alert_runs;
create policy "loaders read"   on alerts     for select to tenk_loader, events_loader using (true);
create policy "loaders add"    on alerts     for insert to tenk_loader, events_loader with check (true);
create policy "loaders read"   on alert_runs for select to tenk_loader, events_loader using (true);
create policy "loaders add"    on alert_runs for insert to tenk_loader, events_loader with check (true);
create policy "loaders finish" on alert_runs for update to tenk_loader, events_loader using (true) with check (true);

-- The 10-K job reads the counting views (schema_views.sql). They run with the caller's rights
-- (security_invoker), so tenk_loader's own table rights + policies still apply.
grant select on filing_rank, filing_stats, filing_topics to tenk_loader;

-- The 8-K job needs to know which 8-K companies are ours (ticker, sector) and the topic list
-- (foreign key check). Read only.
grant select on companies, topics to events_loader;
drop policy if exists "events loader reads" on companies;
drop policy if exists "events loader reads" on topics;
create policy "events loader reads" on companies for select to events_loader using (true);
create policy "events loader reads" on topics    for select to events_loader using (true);
