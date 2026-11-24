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
-- Safe to run again. Run it again after adding a new table: otherwise the backup job fails
-- with "permission denied" for that table (and GitHub emails you, so you will notice).

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'backup_reader') then
    create role backup_reader login noinherit;
  end if;
end $$;

grant usage on schema public to backup_reader;
grant select on all tables in schema public to backup_reader;
revoke all on analyst_config, analyst_calls from backup_reader;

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
