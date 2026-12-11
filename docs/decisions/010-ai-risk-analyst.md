# Decision 010: AI Risk Analyst

Status: ACCEPTED (2026-11-20). Architecture proposed by Claude, approved by the owner ("Feature 5").

## What

`/analyst` (EN + ES): ask a question about company risks in plain words ("Compare Apple's and Microsoft's risk disclosures", "Which companies recently introduced AI-related risks?") and get a short answer built from our database, with citations to the counted facts and the real 10-K paragraphs, charts and tables drawn by code, the limits of the data, and the dataset analysed. Follow-up questions keep the context.

## How: plan → retrieve → write → check

| Step | Where | Type |
|---|---|---|
| Question → 384 numbers (for paragraph search) | visitor's browser, `lib/embed-browser.ts` (same model as /search) | [AI - embeddings] |
| Plan: intent, companies, topics, sectors, years | `lib/analyst/plan.ts`, Gemini returns JSON | [AI] |
| Check the plan against our lists; company names also found by code; fallback planner without AI | `lib/analyst/plan.ts` | [CODE] |
| Evidence pack: facts counted from the database (F1…), closest real paragraphs (E1…), limits | `lib/analyst/evidence.ts` + `search_paragraphs()` | [CODE] |
| Write the answer from the evidence ONLY | `lib/analyst/answer.ts`, Gemini returns JSON | [AI] |
| Check every finding: cited ids exist, its numbers appear in what it cites; anything else is dropped | `lib/analyst/answer.ts` | [CODE] |
| API: validation, rate limit, errors | `app/api/analyst/route.ts` | [CODE] |

- The LLM never sees the database, never computes a number, and cannot add a citation: the evidence pack has at most 18 facts and 10 paragraphs, and code removes claims that do not match it (shown as "N AI statements were removed").
- Findings (checked facts) and the AI's interpretation are shown apart; interpretation is labelled "not a fact from the filings, not investment advice".
- Honesty rules written into the facts by code: each company fact states how much of its 10-K the AI has labelled (on average 42% of the latest 10-Ks on 2026-11-20; new and rewritten paragraphs are always labelled); "rising/declining" only with ≥ 3 companies that have two 10-Ks labelled ≥ 70% (same rules as `lib/trends.ts`); the database years (FY2024–2026) are stated when a question asks for longer periods; "disclosure is not risk" is in the prompt and on the page.
- If Gemini is busy or out of quota, the code planner and a code-only answer (the counted facts as they are) take over. The page says so.

## Model and quota

`lib/llm-client.ts` is the website's single LLM module (the pipeline's twin is `pipeline/llm_client.py`). Model: `gemini-3.1-flash-lite` (~1 s), on purpose different from the pipeline's `gemini-3.5-flash-lite`: Google counts the free limit per model (500 requests/day each, ~15/minute), so visitors and the nightly labelling never use up each other's quota. A per-minute 429 waits (≤ 8 s) and retries once; a daily 429 stops at once.

## Security and privacy

- Keys stay on the server (`GEMINI_API_KEY`, `ANALYST_RATE_TOKEN`, no `NEXT_PUBLIC_`).
- Rate limit (`pipeline/sql/schema_analyst.sql`, applied): `analyst_take_slot()` allows 10 questions per visitor per hour and 150 per day for the whole site. The visitor is an HMAC of IP + date (never the IP); rows are deleted after 2 days. Only our server can take a slot (secret token in `analyst_config`), so nobody can use up the daily limit by calling the database function directly. The eval script sends the token in `x-analyst-eval` to get 60/hour (still counted in the daily limit).
- Requests are refused, never "fixed": question 3–500 characters without control characters, vector 384 finite numbers of length ~1, ≤ 6 earlier questions, scope and portfolio tickers by strict patterns, body ≤ 30 KB.
- The question and the 10-K paragraphs are treated as data in both prompts (prompt-injection test in the eval passes).
- Questions are not stored or logged (server logs keep only Google's error messages). The question goes to Google Gemini (free tier: Google may use it to improve its products): said on the page and on the Privacy page. The conversation stays in the browser (localStorage). Portfolio: only tickers, only when the visitor ticks "Use my portfolio".

## Testing

- `lib/analyst.test.mts`: 16 tests (plan checks, fallback planner, follow-ups, request validation, evidence for company / compare / emerging / portfolio, citation and number checks, code-only answer).
- `web/scripts/analyst-eval.mjs` + `eval/analyst_questions.json`: 18 questions + 1 follow-up against a running server, automatic checks only (intent, scope, citations exist, numbers appear in the cited evidence, limits stated, no advice words). 2026-11-20 on a local production build: **19/19 passed**, 0 planner fallbacks, 1 writer fallback, 3 AI claims dropped by the checks. Results: `eval/results/analyst_eval.json`.

## Limits (shown on the page)

Knows only our database (Risk Factors of the companies we cover; no news, prices or results); topic counts depend on label coverage; trends need two comparable reports; the AI may still word things imperfectly, so the evidence is one click away; not investment advice. The industry groups (semiconductors, Big Tech, banks, pharma, oil) are our own lists in `lib/analyst/plan.ts`, since the database has only broad sectors.
