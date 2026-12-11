-- Risk Thermometer: views and functions that COUNT inside the database (decision 004, stage 2).
--
-- Why: the website used to download every paragraph (or every label) and count in
-- JavaScript. At 500 companies that is ~150 MB per refresh, more than Supabase's free
-- monthly download allowance. Now the database counts and sends a few hundred small rows.
--
-- Views, not tables: a view is a saved question, answered fresh each time. So the numbers
-- can never be out of date and no pipeline step has to remember to refresh them.
-- "security_invoker = true" = the view runs with the VISITOR's rights, so Row Level
-- Security still applies (without it, a view runs with the owner's rights).
--
-- How to run it: Supabase dashboard -> SQL Editor -> paste -> Run (or psycopg as owner).
-- Safe to run again ("create or replace", "if not exists").

-- Indexes: "find the comparison row of this paragraph" happens in every view below (and in
-- load_db's clean slate). Without these, Postgres reads the whole paragraph_diff table.
create index if not exists paragraph_diff_new on paragraph_diff (new_paragraph_id);
create index if not exists paragraph_diff_old on paragraph_diff (old_paragraph_id);

-- 1. Every filing with its place in the company's history.
--    rank 1 = the company's latest 10-K, rank 2 = the one before ("is_latest" = rank 1).
--    n_filings = how many 10-Ks of this company we have (2 = a fair before/after exists).
create or replace view filing_rank with (security_invoker = true) as
select f.id as filing_id, f.company_id, c.ticker, f.fiscal_year, f.url,
       (row_number() over (partition by f.company_id order by f.fiscal_year desc))::int as rank,
       (count(*) over (partition by f.company_id))::int as n_filings
from filings f
join companies c on c.id = f.company_id;

-- 2. Per filing: body paragraphs, how many have an AI label, and the comparison results.
create or replace view filing_stats with (security_invoker = true) as
select r.filing_id, r.ticker, r.fiscal_year, r.rank,
       count(*)::int as body,
       count(*) filter (where exists (
           select 1 from paragraph_topics t where t.paragraph_id = p.id))::int as labelled,
       count(*) filter (where d.status = 'unchanged')::int as unchanged,
       count(*) filter (where d.status = 'minor')::int as minor,
       count(*) filter (where d.status = 'changed')::int as changed,
       count(*) filter (where d.status = 'new')::int as new
from filing_rank r
join paragraphs p on p.filing_id = r.filing_id and p.kind = 'body'
left join paragraph_diff d on d.new_paragraph_id = p.id
group by r.filing_id, r.ticker, r.fiscal_year, r.rank;

-- 3. Per filing and topic: how many body paragraphs are about it, and how many of those are
--    NEW this year. The base for the Topics grid, the heat, Company comparison and Trends.
--    "other" is internal only (decision 002). distinct: two models may label one paragraph.
create or replace view filing_topics with (security_invoker = true) as
select r.filing_id, r.ticker, r.fiscal_year, r.rank, t.topic,
       count(distinct p.id)::int as paragraphs,
       (count(distinct p.id) filter (where d.status = 'new'))::int as added
from filing_rank r
join paragraphs p on p.filing_id = r.filing_id and p.kind = 'body'
join paragraph_topics t on t.paragraph_id = p.id
left join paragraph_diff d on d.new_paragraph_id = p.id
where t.topic <> 'other'
group by r.filing_id, r.ticker, r.fiscal_year, r.rank, t.topic;

-- 4. Up to `per_topic` example paragraphs per topic from the latest 10-Ks, each from a
--    different company. Readable length (250-900 characters) first, then focus (fewest
--    topic labels), then fresh (new, then rewritten), then paragraph id,
--    so the page never shuffles.
-- quote_hint (from pipeline/topics.py QUOTE_HINTS, written by load_db.py): words that name
-- the topic. Named in the first 250 characters = best; later = +3; not at all = +6.
alter table topics add column if not exists quote_hint text;

create or replace function topic_examples(per_topic int default 3)
returns table (topic text, ticker text, fiscal_year int, url text, text text, status text)
language sql stable security invoker set search_path = public as $$
  with candidates as (
    -- focus: a paragraph with fewer topic labels is more ABOUT this topic (a supply paragraph
    -- that only mentions pandemics in passing should not be the pandemic example). Each extra
    -- label costs 3, more than freshness (0-2), less than a bad length (10).
    select t.topic, r.ticker, r.fiscal_year, r.url, p.id, p.text, d.status,
           (case when length(p.text) between 250 and 900 then 0 else 10 end)
           + (case d.status when 'new' then 0 when 'changed' then 1 else 2 end)
           + 3 * (n.topics - 1)
           + (case when tp.quote_hint is null or left(p.text, 250) ~* tp.quote_hint then 0
                   when p.text ~* tp.quote_hint then 3 else 6 end) as score
    from filing_rank r
    join paragraphs p on p.filing_id = r.filing_id and p.kind = 'body'
    join paragraph_topics t on t.paragraph_id = p.id
    join topics tp on tp.slug = t.topic
    join lateral (
      select count(distinct x.topic)::int as topics from paragraph_topics x
      where x.paragraph_id = p.id and x.topic <> 'other'
    ) n on true
    left join paragraph_diff d on d.new_paragraph_id = p.id
    where r.rank = 1 and t.topic <> 'other'
  ),
  best_per_company as (
    select distinct on (topic, ticker) * from candidates order by topic, ticker, score, id
  ),
  ranked as (
    select *, row_number() over (partition by topic order by score, id) as n from best_per_company
  )
  select topic, ticker, fiscal_year, url, text, status
  from ranked where n <= least(per_topic, 10)
  order by topic, n
$$;

-- 5. Word-pattern themes (Supply chain and Emerging pages). The patterns stay in ONE place,
--    the website's TypeScript files, and are sent here as a list; theme = position in the
--    list (1, 2, 3...). Only the latest and previous 10-K of companies that have both.
--    Anyone with the public key can call these, so patterns are checked first (below), and
--    Supabase stops any visitor query after 3 seconds.

-- The check both functions run first (security review 2026-11-19): at most 40 patterns of at
-- most 300 characters, and no backreferences (, \k<name>) or quantified groups ("(...)*",
-- "(...)+", "(...){n}"): the regex features that can make matching slow. Our themes use none.
create or replace function check_theme_patterns(patterns text[])
returns void language plpgsql immutable set search_path = public as $$
begin
  if cardinality(patterns) > 40
     or exists (select 1 from unnest(patterns) x
                where length(x) > 300 or x ~ '\\[1-9k]' or x ~ '\)[*+{]') then
    raise exception 'pattern not allowed (too many, too long, backreference or quantified group)';
  end if;
end $$;

-- 5a. Mentions per theme and filing (only rows with at least one mention).
create or replace function theme_counts(patterns text[], body_only boolean default true)
returns table (theme int, filing_id bigint, ticker text, rank int, mentions int)
language plpgsql stable security invoker set search_path = public as $$
begin
  perform check_theme_patterns(patterns);
  return query
    select u.i::int, r.filing_id, r.ticker, r.rank,
           sum(regexp_count(p.text, u.pat, 1, 'i'))::int
    from unnest(patterns) with ordinality as u(pat, i)
    cross join filing_rank r
    join paragraphs p on p.filing_id = r.filing_id and (not body_only or p.kind = 'body')
    where r.rank <= 2 and r.n_filings >= 2
    group by u.i, r.filing_id, r.ticker, r.rank
    having sum(regexp_count(p.text, u.pat, 1, 'i')) > 0
    order by u.i, r.filing_id;
end $$;

-- 5b. The matching body paragraphs of the LATEST 10-Ks, without their text (the website
--     picks the best few, then asks for only those texts). topics = the AI labels.
create or replace function theme_paragraphs(patterns text[])
returns table (theme int, paragraph_id bigint, filing_id bigint, ticker text, fiscal_year int,
               url text, n_filings int, chars int, status text, topics text[])
language plpgsql stable security invoker set search_path = public as $$
begin
  perform check_theme_patterns(patterns);
  return query
    select u.i::int, p.id, r.filing_id, r.ticker, r.fiscal_year, r.url, r.n_filings,
           length(p.text)::int, d.status,
           array(select distinct t.topic from paragraph_topics t where t.paragraph_id = p.id)
    from unnest(patterns) with ordinality as u(pat, i)
    cross join filing_rank r
    join paragraphs p on p.filing_id = r.filing_id and p.kind = 'body'
    left join paragraph_diff d on d.new_paragraph_id = p.id
    where r.rank = 1 and p.text ~* u.pat
    order by u.i, p.id;
end $$;

-- 6. Historical trends (Trends page, web/lib/trends.ts). Per filing and topic, every signal the
--    page needs, so the website downloads ~1,500 small rows instead of every paragraph:
--      paragraphs = body paragraphs about the topic       added   = of those, NEW vs the 10-K before
--      changed    = of those, rewritten vs the 10-K before
--      removed    = of those, GONE from the 10-K after (only known when a later 10-K exists)
--      strong     = of those, using strong-severity words ("material adverse", "severe",
--                   "catastrophic", "going concern"...). [CODE] a word list, no AI. Measured
--                   2026-11-19: ~20% of all body paragraphs match, so a change is visible.
--    It describes LANGUAGE, not real business risk: the page says so next to every number.
create or replace view filing_topic_trends with (security_invoker = true) as
select p.filing_id, t.topic,
       count(distinct p.id)::int as paragraphs,
       (count(distinct p.id) filter (where dn.status = 'new'))::int as added,
       (count(distinct p.id) filter (where dn.status = 'changed'))::int as changed,
       (count(distinct p.id) filter (where dold.status = 'removed'))::int as removed,
       (count(distinct p.id) filter (where p.text ~* '(material(ly)? adverse|\ysevere(ly)?\y|catastroph|dramatic(ally)?\y|irreparabl|unprecedented|drastic|devastat|existential|\ycris[ie]s\y|going concern|substantial doubt)'))::int as strong
from paragraphs p
join paragraph_topics t on t.paragraph_id = p.id
left join paragraph_diff dn on dn.new_paragraph_id = p.id
left join paragraph_diff dold on dold.old_paragraph_id = p.id
where p.kind = 'body' and t.topic <> 'other'
group by p.filing_id, t.topic;

-- Visitors may read the views and call the functions; nothing else.
grant select on filing_topic_trends to anon, authenticated;
grant select on filing_rank, filing_stats, filing_topics to anon, authenticated;
revoke execute on function topic_examples(int), theme_counts(text[], boolean),
                           theme_paragraphs(text[]),
                           check_theme_patterns(text[]) from public;
grant execute on function topic_examples(int), theme_counts(text[], boolean),
                          theme_paragraphs(text[]),
                          check_theme_patterns(text[]) to anon, authenticated;
