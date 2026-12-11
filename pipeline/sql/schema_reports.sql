-- Risk Thermometer: Monthly report (MASTER_PLAN growth item 7, decision 011).
--
-- One row per month, written by pipeline/monthly_report.py in the nightly 10-K job:
--   facts   = the numbers, counted by code (10-Ks filed, 8-K events, rewrites, top risks)
--   summary = a short text in English and Spanish, written by the AI from those facts only,
--             every sentence citing a fact (F1, F2...). Code checks it; without the AI the
--             summary is written by code (writer = 'code').
-- The current month is a 'draft' (updated each night); a past month is 'final'.
--
-- How to run it: Supabase dashboard -> SQL Editor -> paste -> Run (or psycopg as owner).
-- Safe to run again.

create table if not exists monthly_reports (
    month        date        primary key check (extract(day from month) = 1),  -- first day
    status       text        not null check (status in ('draft', 'final')),
    generated_at timestamptz not null default now(),
    facts        jsonb       not null,
    summary      jsonb       not null,       -- {"en": {...}, "es": {...}}
    writer       text        not null check (writer in ('ai', 'code')),
    model        text,                        -- the LLM, when writer = 'ai'
    facts_hash   text        not null         -- same facts -> no new AI call
);

alter table monthly_reports enable row level security;
drop policy if exists "anyone can read" on monthly_reports;
create policy "anyone can read" on monthly_reports for select to anon, authenticated using (true);
revoke all on monthly_reports from anon, authenticated;
grant select on monthly_reports to anon, authenticated;

-- The nightly 10-K job writes it with its own least-privilege user (no delete).
grant select, insert, update on monthly_reports to tenk_loader;
drop policy if exists "tenk loader" on monthly_reports;
create policy "tenk loader" on monthly_reports for all to tenk_loader using (true) with check (true);

-- ...and needs to READ the 8-K tables and the alerts (read only).
grant select on event_types, risk_events, event_days to tenk_loader;
drop policy if exists "tenk loader reads" on event_types;
drop policy if exists "tenk loader reads" on risk_events;
drop policy if exists "tenk loader reads" on event_days;
create policy "tenk loader reads" on event_types for select to tenk_loader using (true);
create policy "tenk loader reads" on risk_events for select to tenk_loader using (true);
create policy "tenk loader reads" on event_days  for select to tenk_loader using (true);
