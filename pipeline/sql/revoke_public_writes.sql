-- Risk Thermometer: the public roles may only READ (security review 2026-11-17, fix A).
--
-- Who is who:
--   anon          = any website visitor (the publishable key)
--   authenticated = a logged-in user (we have none, but Supabase creates the role)
--
-- Why: Supabase gives these roles ALL rights on new tables by default. Row Level
-- Security (RLS) already blocks their writes, but that is a single lock. And RLS
-- does NOT cover TRUNCATE (empty a whole table), so for that the grant was the only
-- rule. With this file the grants become a second lock behind RLS.
--
-- The website only reads, so nothing breaks. Our own jobs log in as "postgres" or
-- "events_loader", which this file does not touch.
--
-- How to run it: Supabase dashboard -> SQL Editor -> paste -> Run. It is safe to run
-- again (revoking a right that is already gone does nothing).

-- 1. Today's tables: take everything away, then give back only "read".
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to anon, authenticated;

-- 2. Today's sequences (the counters that hand out id numbers 1, 2, 3...).
--    Visitors never add rows, so they need no counter at all.
revoke all on all sequences in schema public from anon, authenticated;

-- 3. Future tables and sequences made by "postgres" (that is us): start read-only.
--    A new table still needs RLS switched on and an "anyone can read" policy
--    before visitors can see any row, like in schema_events.sql.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  grant select on tables to anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
