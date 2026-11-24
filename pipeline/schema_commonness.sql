-- Risk Thermometer: "common wording vs specific" per risk paragraph
-- (docs/research-live-and-for-everyone.md, idea 8; filled by pipeline/commonness.py).
--
-- For every body paragraph of each company's LATEST 10-K (the ones with a meaning vector,
-- paragraph_vectors): how many OTHER companies have a paragraph that says almost the same
-- (cosine similarity >= 0.80), and the closest match at any other company.
--   label 'common'   = 10 or more other companies say almost the same (13% of paragraphs,
--                      measured 2026-11-24; e.g. the standard cybersecurity paragraph: 52)
--   label 'specific' = no other company has anything close (best match < 0.75; ~1 in 3)
--   label null       = in between, or too short to judge: no badge
-- It describes WORDING, not how serious a risk is. The website says so next to the badge.
--
-- How to run it (once): Supabase SQL Editor, or psycopg as owner. Safe to run again.

create table if not exists paragraph_commonness (
    paragraph_id bigint primary key references paragraphs (id) on delete cascade,
    n_similar    int  not null,          -- other companies with a paragraph at similarity >= 0.80
    max_sim      real not null,          -- closest paragraph at any other company
    label        text check (label in ('common', 'specific')),
    computed_at  timestamptz not null default now()
);

alter table paragraph_commonness enable row level security;
-- Visitors may read it (public facts about public filings), never write.
drop policy if exists "anyone can read" on paragraph_commonness;
create policy "anyone can read" on paragraph_commonness for select to anon, authenticated using (true);
revoke all on paragraph_commonness from anon, authenticated;
grant select on paragraph_commonness to anon, authenticated;

-- The nightly job user (roles_tenk.sql) rewrites it after new 10-Ks.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'tenk_loader') then
    grant select, insert, update, delete on paragraph_commonness to tenk_loader;
    drop policy if exists "tenk loader" on paragraph_commonness;
    create policy "tenk loader" on paragraph_commonness for all to tenk_loader using (true) with check (true);
  end if;
  if exists (select 1 from pg_roles where rolname = 'backup_reader') then
    grant select on paragraph_commonness to backup_reader;
    drop policy if exists "backup reader" on paragraph_commonness;
    create policy "backup reader" on paragraph_commonness for select to backup_reader using (true);
  end if;
end $$;
