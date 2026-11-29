-- Risk Thermometer: a READ-ONLY database user for the weekly backup on GitHub
-- (.github/workflows/backup-weekly.yml, pipeline/backup.py --db-only).
--
-- Same idea as roles_events.sql and roles_tenk.sql ("least privilege"): GitHub never logs
-- in as "postgres". backup_reader can read the tables in "public" and change nothing.
-- It can NOT read analyst_config (the analyst's secret token) or analyst_calls (hashed
-- visitor IDs): backup.py skips both (SKIP_TABLES), because the zips are stored on GitHub.
--
-- How to run it (once): Supabase dashboard -> SQL Editor -> New query -> paste -> Run.
-- Then, in a SEPARATE query that you never save in a file, set its password:
--     alter role backup_reader with password 'a-long-random-password';
-- and add the GitHub secret BACKUP_DATABASE_URL: the "Session pooler" string with
-- backup_reader as the user (as for TENK_DATABASE_URL).
--
-- Safe to run again. Since 2026-11-29 new tables are covered automatically (see below),
-- so it should not need re-running after adding a table.

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'backup_reader') then
    create role backup_reader login noinherit;
  end if;
end $$;

grant usage on schema public to backup_reader;
grant select on all tables in schema public to backup_reader;
revoke all on analyst_config, analyst_calls from backup_reader;

-- Self-maintaining (added 2026-11-29, after ai_audits broke the Sunday backup):
-- tables that "postgres" creates LATER get the same read grant automatically, and
-- BYPASSRLS means no per-table policy is needed. BYPASSRLS skips only Row Level
-- Security, not grants: analyst_config / analyst_calls stay unreadable (revoked above).
-- If a future secret table is added, revoke it here and add it to SKIP_TABLES in backup.py.
alter default privileges for role postgres in schema public grant select on tables to backup_reader;
alter role backup_reader bypassrls;

-- Row Level Security also applies to this user: one "read everything" policy per table.
do $$
declare t text;
begin
  for t in select tablename from pg_tables
           where schemaname = 'public' and tablename not in ('analyst_config', 'analyst_calls') loop
    if not exists (select 1 from pg_policies
                   where schemaname = 'public' and tablename = t and policyname = 'backup reader') then
      execute format('create policy "backup reader" on public.%I for select to backup_reader using (true)', t);
    end if;
  end loop;
end $$;
