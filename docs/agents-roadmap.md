# Agents: what we have and what we could build

Written 2026-11-25. An **agent** = an AI that decides its own steps and tools until the job is done
(not a fixed "call the AI once" step). Two kinds:

- **Product agents**: run in the pipeline or on the site; visitors see the result.
- **Specialist agents** (Claude Code, `.claude/agents/`): help build the project and catch mistakes
  before they ship. Visitors never see them.

## What we have today

| Part | Agent? | Why |
|---|---|---|
| 8-K reader (`pipeline/event_reader.py`) | **Yes** | Picks its own tools (read documents, search the 10-K), self-corrects when code rejects its answer |
| AI Analyst (`/api/analyst`) | No | Fixed steps: plan → search → write |
| Topic labelling, "In short" lines, monthly report | No | One AI call each, then code checks |

## Product agents (value for visitors)

| # | Agent | What it does | Value | AI quota | Size |
|---|---|---|---|---|---|
| P1 | **AI quality auditor** | Every night, picks a sample of AI outputs (labels, summaries, 8-K readings), re-checks each against the source with a second model, flags doubtful ones on an internal list and on the methodology page ("x% re-checked, y flagged") | Trust: catches AI mistakes before visitors do; feeds the human gold set | Low (~20 a night) | M |
| P2 | **Supply-chain mapper** | Reads 10-K and 8-K text for named suppliers, customers and places (TSMC, Taiwan, "single source"), builds a "who depends on whom" map with quotes | Owner's focus (supply chain + AI hardware); unique on free sites | Medium, once per new 10-K | L |
| P3 | **8-K reader for every company** | Same agent for the homepage "Right now" feed (all US companies, risk items only) | Live value for everyone | ~10 8-Ks a day: needs a model with more quota | S (reuse P0) |
| P4 | **Analyst as an agent** | `/analyst` picks tools itself (search paragraphs, compare years, events, timeline) | Visible, interactive demo | High (3-6 calls per question) | M |
| P5 | **New 10-K explainer** | When a new 10-K arrives, investigates the biggest changes (new risks, removed risks, links to 8-Ks of the year) and writes a short "what changed" brief | Clearer company pages, alert text | Low | M |

## Specialist agents (fewer mistakes when building)

| # | Agent | When it runs | What it checks |
|---|---|---|---|
| S1 | **Pre-push reviewer** | Before every push | Bugs, CLAUDE.md technical rules (secrets only in `.env`, all LLM calls in `llm_client`, SEC identity and speed, validate AI output) |
| S2 | **Bilingual copy checker** | After any page or text change | EN and ES say the same thing, plain words for non-experts, no AI-sounding phrases, neutral Latin American Spanish |
| S3 | **Free-tier guardian** | Weekly, or before adding a job | Vercel storage and builds, Gemini daily quotas per model, GitHub Actions minutes, Supabase size: warns before a limit (like the 10 GB storage on 2026-11-24) |
| S4 | **Site verifier** | After a page change | Opens the pages in a browser, EN + ES, phone width, console errors, overflow, screenshots |
| S5 | **Data & security reviewer** | When SQL, tables or grants change | Row Level Security, least-privilege users, no public writes, safe queries |
| S6 | **AI eval runner** | When a prompt or model changes | Runs the eval set (`eval/`, `web/scripts/analyst-eval.mjs`) and compares with the last result, so a change never makes the AI worse unnoticed |

## Built

- **P1 AI quality auditor** (2026-11-25): `pipeline/ai_audit.py`, methodology page "AI checks AI".
- **S1 `pre-push-reviewer`** and **S2 `bilingual-copy-checker`** (2026-11-25): `.claude/agents/`. First test on
  the 8-K reader commit: S1 found 1 rule issue (nightly full install even with nothing to read) and 4 minor
  ones; S2 found the AI text used a plain hyphen in "8-K". All fixed the same day except the retry
  of always-failing 8-Ks (in `docs/to-review.md`).

## Next up: S3 free-tier guardian (brief, ready to start)

Make `.claude/agents/free-tier-guardian.md` (read-only, model sonnet, tools Bash/Read/Grep/Glob), same
style as the two reviewers. It checks, and reports in plain English with numbers and a verdict:
- **Vercel**: size of one deployment (`web/.next/server` + `static` + `public`) vs the 10 GB storage
  (filled on 2026-11-24, see `web/lib/prebuild.ts`), and pushes per day.
- **Gemini**: free requests a day per model (MODEL, REPORT_MODEL/SUMMARY_MODEL/AGENT_MODEL =
  gemini-3.1-flash-lite, AUDIT_MODEL = gemini-3.5-flash with only 20 a day) vs what the nightly steps
  use (`pipeline/llm_client.py` comments, `.github/workflows/*.yml`).
- **GitHub Actions**: minutes used this month vs 2,000 (`gh run list` durations; the repo is private).
- **Supabase**: database size vs the free 500 MB (`select pg_database_size(current_database())`).
Then test it once, add it to CLAUDE.md's agent rule ("before adding a job or weekly"), update this file.

## Suggested order

1. **S1 Pre-push reviewer** and **S2 Bilingual checker**: cheap, protect every change from now on.
2. **P1 AI quality auditor**: the most important product agent for trust (and a strong CV point:
   "AI that checks AI").
3. **S3 Free-tier guardian**: avoids surprises like the Vercel storage email.
4. **P2 Supply-chain mapper**: the big feature for the owner's focus.
