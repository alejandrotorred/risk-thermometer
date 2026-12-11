-- Risk Thermometer: the AI quality auditor (pipeline/ai_audit.py, docs/operations/agents-roadmap.md P1).
--
-- Every night a stronger, different model re-checks a small random sample of what the other AI
-- steps wrote, against the same source text:
--   label    topic labels of one 10-K paragraph            (paragraph_topics)
--   summary  one "In short" line of a company risk card     (risk_summaries)
--   reading  the "did they warn before?" answer of an 8-K   (event_readings, yes / partly only)
-- verdict: ok / doubtful / wrong, with a short reason. output_hash = what was checked, so the same
-- output is never checked twice, but a rewritten one is checked again.
-- The site shows the totals on the methodology page; doubtful and wrong rows are the owner's
-- review list (and good candidates for the human gold set).
--
-- How to run it: Supabase dashboard -> SQL Editor -> paste -> Run (or psycopg as owner).
-- Safe to run again.

create table if not exists ai_audits (
    id          bigint      generated always as identity primary key,
    kind        text        not null check (kind in ('label', 'summary', 'reading')),
    ref         text        not null,     -- paragraph id / "filing_id:topic" / accession_no
    output_hash text        not null,
    verdict     text        not null check (verdict in ('ok', 'doubtful', 'wrong')),
    reason      text        not null,
    model       text        not null,     -- the auditor model
    checked_at  timestamptz not null default now(),
    unique (kind, ref, output_hash)
);
create index if not exists ai_audits_checked on ai_audits (checked_at desc);

-- 2026-11-30: two more kinds. quote = [AI] is the card's quote about the same risk as its
-- "In short" line? duplicate = [CODE] two "In short" lines of one 10-K say almost the same
-- (model = 'code'). The site's methodology totals only count label / summary / reading.
alter table ai_audits drop constraint if exists ai_audits_kind_check;
alter table ai_audits add constraint ai_audits_kind_check
    check (kind in ('label', 'summary', 'reading', 'quote', 'duplicate'));

alter table ai_audits enable row level security;
drop policy if exists "anyone can read" on ai_audits;
create policy "anyone can read" on ai_audits for select to anon, authenticated using (true);
revoke all on ai_audits from anon, authenticated;
grant select on ai_audits to anon, authenticated;

-- The nightly 10-K job writes it with its own least-privilege user (insert only).
grant select, insert on ai_audits to tenk_loader;
drop policy if exists "tenk loader" on ai_audits;
create policy "tenk loader" on ai_audits for all to tenk_loader using (true) with check (true);
