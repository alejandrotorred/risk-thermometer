-- Risk Thermometer: a database user just for the daily 8-K job (security review, item 1).
--
-- Why: the GitHub job used to log in as "postgres", the database owner, who can do
-- ANYTHING (drop tables, change the rules). If that password ever leaked, the whole
-- database would be lost. "Least privilege" = each part gets only the access it needs.
-- events_loader can only read and upsert the three 8-K tables. Nothing else.
--
-- How to run it (once): Supabase dashboard -> SQL Editor -> New query -> paste -> Run.
-- Then, in a SEPARATE query that you never save in a file, set its password:
--     alter role events_loader with password 'a-long-random-password';
-- (No password lives in this file, so it is safe to commit.)

-- 1. The user. "login" = it may connect. No other powers (it cannot create roles,
--    databases or skip Row Level Security).
create role events_loader login noinherit;

-- 2. Exactly what events_daily.py needs:
--    select = "which days are done?" (event_days) and the upserts' conflict checks,
--    insert + update = the upserts ("insert ... on conflict do update").
grant usage on schema public to events_loader;
grant select, insert, update on event_types, risk_events, event_days to events_loader;
grant usage on sequence risk_events_id_seq to events_loader;  -- risk_events.id numbers

-- 3. Row Level Security also applies to this user, so it needs its own policies.
--    No "delete" policy and no delete grant: the job never deletes.
create policy "loader can read"   on event_types for select to events_loader using (true);
create policy "loader can add"    on event_types for insert to events_loader with check (true);
create policy "loader can change" on event_types for update to events_loader using (true) with check (true);

create policy "loader can read"   on risk_events for select to events_loader using (true);
create policy "loader can add"    on risk_events for insert to events_loader with check (true);
create policy "loader can change" on risk_events for update to events_loader using (true) with check (true);

create policy "loader can read"   on event_days  for select to events_loader using (true);
create policy "loader can add"    on event_days  for insert to events_loader with check (true);
create policy "loader can change" on event_days  for update to events_loader using (true) with check (true);
