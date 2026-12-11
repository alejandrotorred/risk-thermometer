-- Risk Thermometer: AI Risk Analyst rate limits (decision 010).
--
-- Every question to /analyst costs one or two calls to Gemini's FREE tier, which has a daily
-- limit. So the website asks analyst_take_slot() before each question:
--   - per visitor: at most `per_hour` questions in the last hour;
--   - whole site:  at most `per_day` questions in the last 24 hours (protects the free quota).
-- The visitor is a HASH of their IP address made on our server (HMAC with a secret and the date),
-- so the database never sees an IP, and the same person cannot be followed from one day to the next.
-- Questions themselves are NEVER stored: only the hash and the time.
--
-- Only our server can take a slot: it must send the token kept in analyst_config (and in the
-- ANALYST_RATE_TOKEN setting on Vercel). Without it, anyone holding the public key could call
-- the function directly and use up the whole site's daily limit.
--
-- How to run it: Supabase SQL editor, or psycopg as owner. Safe to run again.
-- Then set the token ONCE in a separate query (never saved in a file):
--     insert into analyst_config (id, token) values (1, '<long random text>')
--     on conflict (id) do update set token = excluded.token;

create table if not exists analyst_calls (
    id      bigint generated always as identity primary key,
    visitor text        not null,              -- HMAC hash, never an IP
    at      timestamptz not null default now()
);
create index if not exists analyst_calls_at on analyst_calls (at);
create index if not exists analyst_calls_visitor on analyst_calls (visitor, at);

create table if not exists analyst_config (
    id    int primary key check (id = 1),     -- exactly one row
    token text not null
);

-- Visitors can read neither table: only the function below (security definer) uses them.
alter table analyst_calls  enable row level security;
alter table analyst_config enable row level security;
revoke all on analyst_calls, analyst_config from anon, authenticated;

-- Returns 'ok' (slot taken), 'visitor' (this visitor is over the hourly limit),
-- 'global' (the site is over the daily limit) or 'token' (wrong or missing token).
create or replace function analyst_take_slot(
    p_visitor  text,
    p_token    text,
    per_hour   int default 10,
    per_day    int default 150
)
returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  ok_token boolean;
begin
  select exists (select 1 from analyst_config c where c.id = 1 and c.token = p_token and length(p_token) >= 24)
    into ok_token;
  if not ok_token then return 'token'; end if;
  if p_visitor is null or p_visitor !~ '^[0-9a-f]{16,64}$' then return 'token'; end if;

  -- Old rows are useless after a day: delete them as we go (keeps the table tiny).
  delete from analyst_calls where at < now() - interval '2 days';

  if (select count(*) from analyst_calls where at > now() - interval '24 hours')
       >= least(greatest(per_day, 1), 1000) then
    return 'global';
  end if;
  if (select count(*) from analyst_calls where visitor = p_visitor and at > now() - interval '1 hour')
       >= least(greatest(per_hour, 1), 60) then
    return 'visitor';
  end if;
  insert into analyst_calls (visitor) values (p_visitor);
  return 'ok';
end;
$$;

revoke all on function analyst_take_slot(text, text, int, int) from public;
grant execute on function analyst_take_slot(text, text, int, int) to anon, authenticated;
