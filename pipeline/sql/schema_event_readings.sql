-- Risk Thermometer: the 8-K reader agent (pipeline/event_reader.py).
--
-- One row per risk 8-K of a company we follow: what happened and why it matters (plain words,
-- English + Spanish), one exact quote from the 8-K, and whether the company's last 10-K BEFORE
-- the event already warned about it (with one exact quote from that 10-K paragraph).
-- Written by the AI; code checks every quote is real text and every id came from a tool result.
-- steps = which tools the agent used, in order (shown on the site as "how this was read").
--
-- How to run it: Supabase dashboard -> SQL Editor -> paste -> Run (or psycopg as owner).
-- Safe to run again.

create table if not exists event_readings (
    accession_no      text        primary key,          -- company_filings.accession_no
    ticker            text        not null,
    filed_at          date        not null,
    items             text[]      not null,
    what_en           text        not null,
    what_es           text        not null,
    why_en            text        not null,
    why_es            text        not null,
    event_quote       text        not null,             -- exact text from the 8-K
    event_doc_url     text        not null,             -- the document the quote is from
    warned            text        check (warned in ('yes', 'partly', 'no')),  -- null: no earlier 10-K
    warned_en         text,
    warned_es         text,
    tenk_paragraph_id bigint      references paragraphs (id) on delete set null,
    tenk_quote        text,                             -- exact text from that 10-K paragraph
    tenk_year         int,
    tenk_url          text,
    steps             jsonb       not null,
    model             text        not null,
    generated_at      timestamptz not null default now()
);
create index if not exists event_readings_ticker on event_readings (ticker, filed_at desc);

alter table event_readings enable row level security;
drop policy if exists "anyone can read" on event_readings;
create policy "anyone can read" on event_readings for select to anon, authenticated using (true);
revoke all on event_readings from anon, authenticated;
grant select on event_readings to anon, authenticated;

-- The nightly 10-K job writes it with its own least-privilege user (no delete).
grant select, insert, update on event_readings to tenk_loader;
drop policy if exists "tenk loader" on event_readings;
create policy "tenk loader" on event_readings for all to tenk_loader using (true) with check (true);

-- Failed tries per 8-K: after MAX_TRIES rejected answers (event_reader.MAX_TRIES) the reader
-- stops asking the AI about that 8-K, so one hard filing does not fail the job every night.
-- To try one again: delete its row here.
create table if not exists event_read_failures (
    accession_no text        primary key,               -- company_filings.accession_no
    tries        int         not null default 1,
    last_error   text        not null,
    last_try     timestamptz not null default now()
);
alter table event_read_failures enable row level security;
revoke all on event_read_failures from anon, authenticated;
grant select, insert, update on event_read_failures to tenk_loader;
drop policy if exists "tenk loader" on event_read_failures;
create policy "tenk loader" on event_read_failures for all to tenk_loader using (true) with check (true);
