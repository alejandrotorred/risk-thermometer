-- Risk Thermometer: the supply-chain mapper agent (pipeline/supply_mapper.py).
--
-- supply_links: one row per NAMED dependency a company writes about in its latest 10-K risk
-- section: a supplier, a contract manufacturer, a customer, a critical material or a place, with
-- how strong the dependency is (sole source / key / only named), a short role in plain words
-- (English + Spanish) and one exact quote. Written by the AI; code checks every quote is real text
-- of a paragraph the agent was shown, and the name appears in that quote.
-- supply_maps: one row per mapped 10-K (also when nothing was found), with the agent's steps.
--
-- How to run it: Supabase dashboard -> SQL Editor -> paste -> Run (or psycopg as owner).
-- Safe to run again.

create table if not exists supply_maps (
    filing_id    bigint      primary key references filings (id) on delete cascade,
    ticker       text        not null,
    fiscal_year  int         not null,
    n_links      int         not null,
    n_dropped    int         not null default 0,   -- links the code rejected (bad quote, generic name...)
    steps        jsonb       not null,
    model        text        not null,
    generated_at timestamptz not null default now()
);

create table if not exists supply_links (
    id           bigint      generated always as identity primary key,
    filing_id    bigint      not null references supply_maps (filing_id) on delete cascade,
    ticker       text        not null,
    fiscal_year  int         not null,
    kind         text        not null check (kind in ('supplier', 'manufacturer', 'customer', 'material', 'place')),
    entity       text        not null,              -- display name, normalised by code ("TSMC", "Samsung")
    as_written   text        not null,              -- the name exactly as in the quote
    dependency   text        not null check (dependency in ('sole', 'key', 'named')),
    role_en      text        not null,
    role_es      text        not null,
    paragraph_id bigint      references paragraphs (id) on delete set null,
    quote        text        not null,              -- exact text from that paragraph
    unique (filing_id, kind, entity)
);
create index if not exists supply_links_entity on supply_links (entity);
create index if not exists supply_links_ticker on supply_links (ticker);

alter table supply_maps enable row level security;
alter table supply_links enable row level security;
drop policy if exists "anyone can read" on supply_maps;
create policy "anyone can read" on supply_maps for select to anon, authenticated using (true);
drop policy if exists "anyone can read" on supply_links;
create policy "anyone can read" on supply_links for select to anon, authenticated using (true);
revoke all on supply_maps, supply_links from anon, authenticated;
grant select on supply_maps, supply_links to anon, authenticated;

-- The nightly 10-K job writes them with its own least-privilege user. Delete is needed on
-- supply_links only: a re-mapped 10-K replaces its old links.
grant select, insert, update on supply_maps to tenk_loader;
grant select, insert, delete on supply_links to tenk_loader;
drop policy if exists "tenk loader" on supply_maps;
create policy "tenk loader" on supply_maps for all to tenk_loader using (true) with check (true);
drop policy if exists "tenk loader" on supply_links;
create policy "tenk loader" on supply_links for all to tenk_loader using (true) with check (true);
