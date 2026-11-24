-- Risk Thermometer: a cache for the word-pattern counts (theme_counts, schema_views.sql).
--
-- Why: theme_counts scans every paragraph of the latest two 10-Ks with a regular expression.
-- It takes several seconds, and on 2026-11-23 it hit Supabase's statement timeout during a
-- Vercel build (the Emerging page), which failed the deploy. The answer only changes when
-- new 10-K paragraphs are loaded, so we keep it:
--
--   theme_cache_keys   one row per pattern list the website asked for (the patterns stay in
--                      the TypeScript theme files; the website sends them, we remember them)
--                      + the data "version" its rows were computed for.
--   theme_cache        the counted rows, per key.
--
--   theme_counts_cached(patterns, body_only)  what the website calls: same columns as
--                      theme_counts. Cached rows when the version still matches, otherwise
--                      it counts once and stores the result.
--   warm_theme_cache() the nightly 10-K job calls it after loading: it recounts every stale
--                      key with no visitor timeout, so builds and visitors always hit the cache.
--
-- Version = highest paragraph id + number of filings: both change whenever a 10-K is loaded,
-- replaced or deleted. Topic labels do not matter here (theme_counts never reads them).
--
-- Safety: visitors cannot touch the tables. The functions run as the owner (security
-- definer), check the patterns (check_theme_patterns) and store at most 40 pattern lists,
-- so nobody can fill the database by sending random patterns.
--
-- How to run it (once): Supabase dashboard -> SQL Editor -> paste -> Run, or from Python with
-- the owner DATABASE_URL (as on 2026-11-24).

create table if not exists theme_cache_keys (
    key       text primary key,                  -- md5 of the patterns + body_only
    patterns  text[]  not null,
    body_only boolean not null,
    version   text,                              -- data version of the stored rows (null = none yet)
    used_at   timestamptz not null default now()
);

create table if not exists theme_cache (
    key       text   not null references theme_cache_keys (key) on delete cascade,
    theme     int    not null,
    filing_id bigint not null,
    ticker    text   not null,
    rank      int    not null,
    mentions  int    not null
);
create index if not exists theme_cache_key on theme_cache (key, theme, filing_id);

alter table theme_cache_keys enable row level security;
alter table theme_cache      enable row level security;
revoke all on theme_cache_keys, theme_cache from anon, authenticated;

create or replace function theme_data_version() returns text
language sql stable security definer set search_path = public as $$
  select (select coalesce(max(id), 0) from paragraphs)::text || '-' || (select count(*) from filings)::text
$$;

-- Counts one key again and stores the rows. Internal: only the two functions below call it.
create or replace function theme_cache_fill(k text, v text) returns void
language plpgsql security definer set search_path = public as $$
declare pats text[]; body boolean;
begin
  select patterns, body_only into pats, body from theme_cache_keys where key = k;
  delete from theme_cache where key = k;
  insert into theme_cache (key, theme, filing_id, ticker, rank, mentions)
    select k, c.theme, c.filing_id, c.ticker, c.rank, c.mentions from theme_counts(pats, body) c;
  update theme_cache_keys set version = v where key = k;
end $$;

create or replace function theme_counts_cached(patterns text[], body_only boolean default true)
returns table (theme int, filing_id bigint, ticker text, rank int, mentions int)
language plpgsql volatile security definer set search_path = public as $$
declare
  k text := md5(array_to_string(patterns, chr(1)) || body_only::text);
  v text := theme_data_version();
  stored text;
begin
  perform check_theme_patterns(patterns);
  select t.version into stored from theme_cache_keys t where t.key = k;

  if not found then
    if (select count(*) from theme_cache_keys) >= 40 then
      -- Full: answer without storing (should never happen, the site uses ~10 lists).
      return query select * from theme_counts(patterns, body_only);
      return;
    end if;
    insert into theme_cache_keys (key, patterns, body_only) values (k, patterns, body_only)
      on conflict (key) do nothing;
  end if;

  if stored is distinct from v then
    -- Two builds at once: the second waits for the first, then finds the rows ready.
    perform pg_advisory_xact_lock(hashtext('theme_cache:' || k));
    select t.version into stored from theme_cache_keys t where t.key = k;
    if stored is distinct from v then
      perform theme_cache_fill(k, v);
    end if;
  end if;

  update theme_cache_keys t set used_at = now() where t.key = k and t.used_at < now() - interval '1 hour';
  return query
    select c.theme, c.filing_id, c.ticker, c.rank, c.mentions
    from theme_cache c where c.key = k order by c.theme, c.filing_id;
end $$;

-- For the nightly job: recount stale keys, forget keys unused for 30 days. Returns how many
-- keys it recounted.
create or replace function warm_theme_cache() returns int
language plpgsql security definer set search_path = public as $$
declare v text := theme_data_version(); r record; n int := 0;
begin
  delete from theme_cache_keys where used_at < now() - interval '30 days';
  for r in select key from theme_cache_keys where version is distinct from v loop
    perform theme_cache_fill(r.key, v);
    n := n + 1;
  end loop;
  return n;
end $$;

revoke execute on function theme_data_version(), theme_cache_fill(text, text),
                           theme_counts_cached(text[], boolean), warm_theme_cache() from public;
grant execute on function theme_counts_cached(text[], boolean) to anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'tenk_loader') then
    grant execute on function warm_theme_cache() to tenk_loader;
  end if;
end $$;
