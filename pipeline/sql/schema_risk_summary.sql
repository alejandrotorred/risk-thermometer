-- Risk Thermometer: "In short" lines on the company risk cards (web/components/RiskSnapshot.tsx).
--
-- One row per (10-K, topic): one plain-language sentence in English and Spanish that says
-- what could go wrong for THIS company on this risk. Written by the AI from the company's
-- own paragraphs only (pipeline/risk_summary.py); code checks it (length, numbers must come
-- from the source text). inputs_hash: same paragraphs -> no new AI call.
--
-- How to run it: Supabase dashboard -> SQL Editor -> paste -> Run (or psycopg as owner).
-- Safe to run again.

create table if not exists risk_summaries (
    filing_id    bigint      not null references filings (id) on delete cascade,
    topic        text        not null references topics (slug),
    en           text        not null,
    es           text        not null,
    model        text        not null,
    inputs_hash  text        not null,
    generated_at timestamptz not null default now(),
    primary key (filing_id, topic)
);

alter table risk_summaries enable row level security;
drop policy if exists "anyone can read" on risk_summaries;
create policy "anyone can read" on risk_summaries for select to anon, authenticated using (true);
revoke all on risk_summaries from anon, authenticated;
grant select on risk_summaries to anon, authenticated;

-- The nightly 10-K job writes it with its own least-privilege user. Delete (2026-11-27): lines for
-- topics a company no longer has among its top topics are removed (risk_summary.py run_company).
grant select, insert, update, delete on risk_summaries to tenk_loader;
drop policy if exists "tenk loader" on risk_summaries;
create policy "tenk loader" on risk_summaries for all to tenk_loader using (true) with check (true);

-- 2026-11-30: which paragraph (its position in the 10-K) each line is based on, named by the AI.
-- The card quotes that paragraph, so quote and line match (the AI audit found 4 of 6 cards quoting
-- another one). Older lines: `python pipeline/risk_summary.py --sources` fills it.
alter table risk_summaries add column if not exists source_position int;

-- One row per topic: what is happening across companies, written by the AI ONLY from the
-- checked company lines above plus counts made by code (pipeline/risk_summary.py --topics).
create table if not exists topic_summaries (
    topic        text        primary key references topics (slug),
    en           text        not null,
    es           text        not null,
    model        text        not null,
    inputs_hash  text        not null,
    generated_at timestamptz not null default now()
);

alter table topic_summaries enable row level security;
drop policy if exists "anyone can read" on topic_summaries;
create policy "anyone can read" on topic_summaries for select to anon, authenticated using (true);
revoke all on topic_summaries from anon, authenticated;
grant select on topic_summaries to anon, authenticated;
grant select, insert, update on topic_summaries to tenk_loader;
drop policy if exists "tenk loader" on topic_summaries;
create policy "tenk loader" on topic_summaries for all to tenk_loader using (true) with check (true);
