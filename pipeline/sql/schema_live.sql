-- Risk Thermometer: tables for the near-live 8-K feed and the "last checked" badge
-- (docs/research/live-and-for-everyone.md, ideas 1 and 3).
--
-- How to run it (once): Supabase dashboard -> SQL Editor -> New query -> paste -> Run.
-- (Or from Python with the owner DATABASE_URL, as we did on 2026-11-24.)
--
--   pipeline_status   one row per automatic job: when it last finished well. The website
--                     shows it as "checked 12 min ago" (honest freshness, no fake motion).
--   live_checked      8-Ks the hourly job already read today, so it never asks the SEC for
--                     the same header twice. Rows older than a few days are deleted.

create table pipeline_status (
    job        text primary key,                 -- '8k-live', '8k-daily', '10k-nightly'
    last_ok_at timestamptz not null,             -- when the job last finished without error
    detail     jsonb not null default '{}'       -- small numbers for the badge, e.g. {"checked": 212}
);

create table live_checked (
    accession_no text primary key,               -- the SEC's ID for the filing
    filed_at     date not null,
    checked_at   timestamptz not null default now()
);

-- Row Level Security: visitors may read the status (never live_checked), never write.
alter table pipeline_status enable row level security;
alter table live_checked    enable row level security;
create policy "anyone can read" on pipeline_status for select to anon, authenticated using (true);
revoke all on pipeline_status, live_checked from anon, authenticated;
grant select on pipeline_status to anon, authenticated;

-- The 8-K job user (pipeline/sql/roles_events.sql) writes both tables and deletes old live_checked rows.
grant select, insert, update on pipeline_status to events_loader;
grant select, insert, update, delete on live_checked to events_loader;
create policy "loader can read"   on pipeline_status for select to events_loader using (true);
create policy "loader can add"    on pipeline_status for insert to events_loader with check (true);
create policy "loader can change" on pipeline_status for update to events_loader using (true) with check (true);
create policy "loader can do all" on live_checked for all to events_loader using (true) with check (true);

-- The 10-K job user (pipeline/sql/roles_tenk.sql) only writes its own status row.
grant select, insert, update on pipeline_status to tenk_loader;
create policy "tenk can read"   on pipeline_status for select to tenk_loader using (true);
create policy "tenk can add"    on pipeline_status for insert to tenk_loader with check (job = '10k-nightly');
create policy "tenk can change" on pipeline_status for update to tenk_loader using (job = '10k-nightly') with check (job = '10k-nightly');
