-- Risk Thermometer: search by meaning (decision 008).
--
-- One vector ("embedding") per risk paragraph of each company's LATEST 10-K, made by
-- pipeline/embed_db.py with the same model as the comparison (all-MiniLM-L6-v2, 384 numbers,
-- length 1). The website turns the visitor's question into a vector IN THEIR BROWSER and asks
-- search_paragraphs() for the closest paragraphs. The question text never reaches us.
--
-- How to run it: Supabase dashboard -> SQL Editor -> paste -> Run (or psycopg as owner).
-- Safe to run again ("if not exists", "create or replace").

-- 1. pgvector: the Postgres add-on for vectors (free, part of Supabase).
create extension if not exists vector with schema extensions;

-- 2. The vectors. "on delete cascade": when load_db.py replaces a company's paragraphs,
--    their vectors go too, and embed_db.py makes new ones.
create table if not exists paragraph_vectors (
    paragraph_id bigint primary key references paragraphs (id) on delete cascade,
    embedding    extensions.vector(384) not null,
    model        text not null,                 -- e.g. 'all-MiniLM-L6-v2@1110a24'
    created_at   timestamptz not null default now()
);

alter table paragraph_vectors enable row level security;
-- Visitors never read the raw vectors: only the function below does (security definer).
revoke all on paragraph_vectors from anon, authenticated;

-- The nightly job user (roles_tenk.sql) writes them.
grant select, insert, update, delete on paragraph_vectors to tenk_loader;
drop policy if exists "tenk loader" on paragraph_vectors;
create policy "tenk loader" on paragraph_vectors for all to tenk_loader using (true) with check (true);

-- 3. The search. ~4,500 vectors today: an exact scan takes a few milliseconds, so no index
--    (an approximate index would only make sense at ~100,000+ rows).
--    "<#>" = negative dot product; vectors have length 1, so dot product = cosine similarity.
--    security definer: it runs as the owner, so visitors can search without reading the table.
--    Inputs are checked: the vector must have 384 numbers, at most 50 results.
create or replace function search_paragraphs(
    query     extensions.vector(384),
    n         int  default 20,
    p_ticker  text default null,
    p_topic   text default null,
    p_sector  text default null
)
returns table (
    paragraph_id bigint, ticker text, name text, sector text, fiscal_year int, url text,
    category text, text text, status text, topics text[], similarity real
)
language sql stable security definer set search_path = public, extensions as $$
  select p.id, c.ticker, c.name, c.sector, f.fiscal_year, f.url, p.category, p.text,
         d.status,
         array(select distinct t.topic from paragraph_topics t
               where t.paragraph_id = p.id and t.topic <> 'other' order by 1),
         (-(v.embedding <#> query))::real as similarity
  from paragraph_vectors v
  join paragraphs p   on p.id = v.paragraph_id
  join filing_rank r  on r.filing_id = p.filing_id and r.rank = 1
  join filings f      on f.id = p.filing_id
  join companies c    on c.id = f.company_id
  left join paragraph_diff d on d.new_paragraph_id = p.id
  where p.kind = 'body'
    and (p_ticker is null or c.ticker = p_ticker)
    and (p_sector is null or c.sector = p_sector)
    and (p_topic  is null or exists (select 1 from paragraph_topics t
                                     where t.paragraph_id = p.id and t.topic = p_topic))
  order by v.embedding <#> query
  limit least(greatest(coalesce(n, 20), 1), 50);
$$;

revoke all on function search_paragraphs(extensions.vector, int, text, text, text) from public;
grant execute on function search_paragraphs(extensions.vector, int, text, text, text) to anon, authenticated;
