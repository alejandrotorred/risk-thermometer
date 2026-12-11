-- REMOVED FEATURE (owner decision, 2026-12-02): the site no longer shows interview questions and
-- nothing writes this table. Kept only to document the table still in the database.

-- Risk Thermometer: "Questions to ask in an interview" in the company brief
-- (web/components/CompanyBrief.tsx, docs/proposals/2026-12-product-direction.md step 2).
--
-- Up to 3 rows per 10-K: one question in English and Spanish, each about a different risk.
-- Written by the AI ONLY from the company's checked "In short" lines (risk_summaries), by
-- pipeline/interview_questions.py; code checks it (question form, allowed topics, numbers from the
-- source, no share or salary talk). inputs_hash: same lines -> no new AI call.
--
-- How to run it: Supabase dashboard -> SQL Editor -> paste -> Run (or psycopg as owner).
-- Safe to run again.

create table if not exists interview_questions (
    filing_id    bigint      not null references filings (id) on delete cascade,
    position     smallint    not null check (position between 1 and 3),
    topic        text        not null references topics (slug),
    en           text        not null,
    es           text        not null,
    model        text        not null,
    inputs_hash  text        not null,
    generated_at timestamptz not null default now(),
    primary key (filing_id, position)
);

alter table interview_questions enable row level security;
drop policy if exists "anyone can read" on interview_questions;
create policy "anyone can read" on interview_questions for select to anon, authenticated using (true);
revoke all on interview_questions from anon, authenticated;
grant select on interview_questions to anon, authenticated;

-- The nightly 10-K job writes it with its own least-privilege user (a new set replaces the old one).
grant select, insert, update, delete on interview_questions to tenk_loader;
drop policy if exists "tenk loader" on interview_questions;
create policy "tenk loader" on interview_questions for all to tenk_loader using (true) with check (true);

-- 2026-11-30 (pre-push review): failed tries. When the AI's questions fail the code checks, nothing
-- is saved; this row remembers the try so the same inputs are not asked again for RETRY_DAYS (else
-- one failing company would use a call of the nightly cap every night).
create table if not exists interview_question_tries (
    filing_id   bigint      primary key references filings (id) on delete cascade,
    inputs_hash text        not null,
    tried_at    timestamptz not null default now()
);

alter table interview_question_tries enable row level security;
revoke all on interview_question_tries from anon, authenticated;
grant select, insert, update, delete on interview_question_tries to tenk_loader;
drop policy if exists "tenk loader" on interview_question_tries;
create policy "tenk loader" on interview_question_tries for all to tenk_loader using (true) with check (true);
