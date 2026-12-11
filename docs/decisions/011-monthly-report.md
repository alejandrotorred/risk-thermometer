# Decision 011: Monthly report

Status: ACCEPTED (2026-11-22). Proposed by Claude, approved by the owner ("build the monthly report", MASTER_PLAN growth item 7).

## What

`/reports` (EN + ES) shows the newest monthly report and an archive; `/reports/2026-11` shows one month. Each report has a short summary (headline + 3–6 sentences) on top, then the numbers behind it: new 10-Ks of the month (most rewritten first), big rewrites and new risks, serious 8-K events (by type, the most serious ones, ours), the risks most companies gave new text, and the numbered facts.

## How: count → write → check → save

| Step | Where | Type |
|---|---|---|
| Count the month's facts; each fact = one sentence in EN + ES (F1, F2…) | `pipeline/monthly_report.py` `gather()` + `build_facts()` | [CODE] |
| Write the summary from the facts only, EN + ES, every sentence lists the facts it uses | same file, `ask_json(model=REPORT_MODEL)` | [AI] |
| Check: cited facts exist, every number in a sentence is in the facts it cites, headline numbers are in the facts, 2+ sentences left; else a code-written summary | `check_summary()` / `code_summary()` | [CODE] |
| Save: `monthly_reports` (one row per month, `facts_hash`) | `pipeline/sql/schema_reports.sql` | [CODE] |
| Show it | `web/components/MonthlyReport.tsx`, `web/app/[lang]/reports/` | [CODE] |

## Choices

- **Data sources:** the 10-K list comes from the `tenk-filed` alerts (decision 006), so the report and the alerts always agree. 8-K counts come from `risk_events` and `event_days` (days checked).
- **First month = November 2026.** The 8-K job started then. Older months are not back-filled: the "risks with new text" part is a picture of today, which would be wrong for a past month.
- **Draft and final.** The nightly 10-K job makes this month's report as a `draft` (updated each night) and last month's as `final` on the 1st. A final report written by the AI is never changed again.
- **Few AI calls.** One call per report, and only when the facts changed (`facts_hash`). A code-written summary is retried with the AI the next night.
- **Its own model.** `REPORT_MODEL = gemini-3.1-flash-lite` in `llm_client.py` (Google's free limit is per model), so a day when the labelling used its 500 requests does not block the report.
- **Light job step.** New `report` dependency group (google-genai + psycopg, no PyTorch). The `tenk_loader` user got insert/update on `monthly_reports` and read-only access to the 8-K tables (tested in a rolled-back transaction).
- **Rounding:** percentages round half up in Python too, so the facts and the website's tables show the same number (0.745 → 75%).

## Limits

- The 8-K counts cover all US companies, and only the days the job ran.
- "Risks with new text" depends on the labelling progress (the share read is shown).
- Months with very few 10-Ks (most are filed in February) give a short report.
