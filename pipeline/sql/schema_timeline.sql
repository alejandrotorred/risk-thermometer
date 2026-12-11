-- Risk Thermometer: every 10-K, 10-Q and 8-K of OUR companies, for the event timeline on
-- company pages (docs/research/live-and-for-everyone.md, idea 11; filled by pipeline/timeline.py).
--
-- Source: the SEC's free "submissions" file per company (data.sec.gov/submissions/CIK##########.json),
-- which lists each filing with its date and, for 8-Ks, the item numbers (e.g. {2.02,9.01}).
-- risk_events (schema_events.sql) is different: risk 8-Ks of ALL US companies, only since the feed started.
--
-- How to run it (once): Supabase SQL Editor, or psycopg as owner. Safe to run again.

create table if not exists company_filings (
    accession_no text primary key,                       -- the SEC's ID for the filing
    ticker       text not null references companies (ticker) on delete cascade,
    form         text not null check (form in ('10-K', '10-Q', '8-K')),
    filed_at     date not null,
    items        text[] not null default '{}',           -- 8-K item numbers; empty for 10-K / 10-Q
    url          text not null                           -- the filing's main document on sec.gov
);
create index if not exists company_filings_ticker on company_filings (ticker, filed_at desc);

alter table company_filings enable row level security;
-- Visitors may read it (public facts about public filings), never write.
drop policy if exists "anyone can read" on company_filings;
create policy "anyone can read" on company_filings for select to anon, authenticated using (true);
revoke all on company_filings from anon, authenticated;
grant select on company_filings to anon, authenticated;

-- The nightly job user (roles_tenk.sql) refreshes it; the backup user reads it.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'tenk_loader') then
    grant select, insert, update, delete on company_filings to tenk_loader;
    drop policy if exists "tenk loader" on company_filings;
    create policy "tenk loader" on company_filings for all to tenk_loader using (true) with check (true);
  end if;
  if exists (select 1 from pg_roles where rolname = 'backup_reader') then
    grant select on company_filings to backup_reader;
    drop policy if exists "backup reader" on company_filings;
    create policy "backup reader" on company_filings for select to backup_reader using (true);
  end if;
end $$;
