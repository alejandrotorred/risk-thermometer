-- Risk Thermometer: a database user just for the nightly 10-K job (tenk_nightly.py).
--
-- Same idea as roles_events.sql ("least privilege"): the GitHub job never logs in as
-- "postgres", the owner who can do anything. tenk_loader can read and change the six
-- 10-K tables, and nothing else (no 8-K tables, no schema changes, no other users).
-- Unlike events_loader it needs DELETE: load_db.py gives each company a clean slate
-- (old paragraphs, their labels and comparison rows are replaced, in one transaction).
--
-- How to run it (once): Supabase dashboard -> SQL Editor -> New query -> paste -> Run.
-- Then, in a SEPARATE query that you never save in a file, set its password:
--     alter role tenk_loader with password 'a-long-random-password';
-- (No password lives in this file, so it is safe to commit.)

-- 1. The user. "login" = it may connect. No other powers.
create role tenk_loader login noinherit;

-- 2. Exactly what tenk_nightly.py + load_db.py need. The id columns are "identity"
--    columns, which need no separate sequence grant.
grant usage on schema public to tenk_loader;
grant select, insert, update, delete
    on companies, filings, paragraphs, paragraph_diff, topics, paragraph_topics
    to tenk_loader;

-- 3. Row Level Security also applies to this user, so it needs its own policies.
--    "for all" = select, insert, update and delete, only for tenk_loader.
create policy "tenk loader" on companies        for all to tenk_loader using (true) with check (true);
create policy "tenk loader" on filings          for all to tenk_loader using (true) with check (true);
create policy "tenk loader" on paragraphs       for all to tenk_loader using (true) with check (true);
create policy "tenk loader" on paragraph_diff   for all to tenk_loader using (true) with check (true);
create policy "tenk loader" on topics           for all to tenk_loader using (true) with check (true);
create policy "tenk loader" on paragraph_topics for all to tenk_loader using (true) with check (true);

-- 4. The search step (embed_db.py) writes meaning vectors, whose type ("vector") lives in the
--    "extensions" schema. Without this, the step fails with "permission denied for schema
--    extensions" (nightly run of 2026-11-25). Run by Claude on 2026-11-29 with the owner's OK.
grant usage on schema extensions to tenk_loader;
