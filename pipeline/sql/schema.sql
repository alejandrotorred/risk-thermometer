-- Risk Thermometer: database tables (PostgreSQL, hosted on Supabase).
--
-- How to run it (once): Supabase dashboard -> SQL Editor -> New query ->
-- paste this whole file -> Run. Design explained in docs/lessons/04-databases-sql.md.
-- The 8-K risk events tables are in schema_events.sql.
--
--   companies --< filings --< paragraphs --< paragraph_topics >-- topics
--                                  |
--                            paragraph_diff  (last year's paragraph <-> this year's)
--
-- "bigint generated always as identity" = a whole number ID the database gives out
-- (1, 2, 3...), like INTEGER PRIMARY KEY in the SQLite lesson.

-- One row per company.
create table companies (
    id      bigint generated always as identity primary key,
    ticker  text    not null unique,          -- e.g. 'NKE'
    name    text    not null,                 -- display name, e.g. 'Nike'
    sector  text    not null,
    cik     integer unique                    -- the SEC's ID for the company
);

-- One row per annual report (10-K).
create table filings (
    id               bigint generated always as identity primary key,
    company_id       bigint  not null references companies (id),
    form             text    not null default '10-K',
    fiscal_year      integer not null,
    period_of_report date,
    filed_at         date,
    accession_no     text    not null unique, -- the SEC's ID for the filing
    url              text,
    unique (company_id, fiscal_year)          -- one 10-K per company per year
);

-- One row per paragraph of the Risk Factors section of one filing.
create table paragraphs (
    id         bigint generated always as identity primary key,
    filing_id  bigint  not null references filings (id),
    position   integer not null,              -- order inside the section
    kind       text    not null check (kind in ('title', 'body')),
    category   text,                          -- the heading it sits under
    text       text    not null,
    text_hash  text    not null,              -- fingerprint of the text (normalize.py)
    unique (filing_id, position)
);

-- One row per result of the year-over-year comparison (compare.py).
-- 'new' has only a new paragraph, 'removed' only an old one, the others both.
create table paragraph_diff (
    id               bigint generated always as identity primary key,
    old_paragraph_id bigint references paragraphs (id),
    new_paragraph_id bigint references paragraphs (id),
    status           text not null
                     check (status in ('unchanged', 'minor', 'changed', 'new', 'removed')),
    method           text check (method in ('hash', 'words', 'embeddings', 'sentences')),
    similarity       real,                    -- 1.0 = same meaning
    coverage         real,                    -- only for some 'changed' rows
    check (old_paragraph_id is not null or new_paragraph_id is not null)
);

-- The fixed list of topics (filled from pipeline/topics.py, never typed here).
create table topics (
    slug        text primary key,             -- e.g. 'supply-chain'
    name        text not null,                -- e.g. 'Supply chain'
    description text not null
);

-- One row per label: "this paragraph is about this topic, said this model".
-- Option C from the lesson: 1-3 rows per paragraph, no fixed limit.
create table paragraph_topics (
    paragraph_id bigint      not null references paragraphs (id),
    topic        text        not null references topics (slug),  -- only real topics
    model        text        not null,        -- e.g. 'gemini-3.5-flash-lite'
    created_at   timestamptz not null default now(),
    primary key (paragraph_id, topic, model)  -- 2 models can label the same paragraph
);

-- Row Level Security (RLS). Supabase lets websites read tables directly over the
-- internet with a PUBLIC key. With RLS on and only a "read" rule, that public key
-- can read but never change or delete. Our Python loader connects with the
-- database password instead, which is allowed to write.
alter table companies        enable row level security;
alter table filings          enable row level security;
alter table paragraphs       enable row level security;
alter table paragraph_diff   enable row level security;
alter table topics           enable row level security;
alter table paragraph_topics enable row level security;

create policy "anyone can read" on companies        for select to anon, authenticated using (true);
create policy "anyone can read" on filings          for select to anon, authenticated using (true);
create policy "anyone can read" on paragraphs       for select to anon, authenticated using (true);
create policy "anyone can read" on paragraph_diff   for select to anon, authenticated using (true);
create policy "anyone can read" on topics           for select to anon, authenticated using (true);
create policy "anyone can read" on paragraph_topics for select to anon, authenticated using (true);
