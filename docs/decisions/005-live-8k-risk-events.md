# 005. A live feed of risk events from 8-K filings

- **Status:** **Accepted** (2026-11-17). Scope chosen by the owner: **all US public companies**.
- **Idea:** E1 in `docs/research/ideas-value-2026-11-17.md`.
- **Built so far:** `pipeline/events.py` (step 1) and the Supabase tables + loader (step 2: `pipeline/sql/schema_events.sql`, `pipeline/load_events.py`). The Home feed (step 3, first part: `web/components/EventFeed.tsx`).

## In one paragraph

The 10-K says *"this could happen to us"* once a year. The **8-K** says *"this happened"*, within 4 business days of the event. Each 8-K lists its **items** (1.05 = material cyberattack, 4.02 = "don't trust our old numbers", 1.03 = bankruptcy...), so **no AI is needed** to know what kind of event it is. We watch every 8-K from every US public company, keep the risk items, and show them as a near-live feed. When the company is one we cover, we link the event to what its 10-K had written about that risk ("they warned us").

## Why all companies, not only ours (measured)

- **Our 30 companies, last 2 years** (from each company's filing list): **0** cyber incidents (1.05), **0** non-reliance (4.02), **0** impairments (2.06), **0** auditor changes (4.01); only 11 events of any risk type (5 restructurings, 4 contracts ended, 2 exchange notices). Big healthy companies rarely have these events, so a feed of only our companies would show ~5 events a year.
- **All companies, 10-16 Nov 2026** (4 working days; 11 Nov was Veterans Day, SEC closed): **1,647** 8-Ks, **71 risk events (~18 per working day)**:

  | Item | Count | | Item | Count |
  |---|---|---|---|---|
  | 3.01 listing problem / move | 27 | | 2.05 restructuring | 6 |
  | 1.02 contract ended | 18 | | 1.03 bankruptcy | 2 |
  | 4.02 non-reliance | 9 | | 2.04 debt due early | 2 |
  | 4.01 auditor change | 7 | | 1.05 cyber, 2.06 impairment | 0 that week |

- For comparison, the most common items are routine: 9.01 exhibits (1,382), 2.02 results (670), 7.01 Reg FD (414), 8.01 other events (355), 1.01 new agreement (205), 5.02 officers (179).

## How it works

```
[EXTERNAL] SEC daily index: all 8-Ks of the day (~300-600)
     ↓ edgartools, our name + email identity, one request at a time (~2 per second, limit is 10)
[EXTERNAL] each 8-K's header: its items, BY NAME ("ITEM INFORMATION: Material Cybersecurity Incidents")
     ↓
[CODE] keep the risk items (RISK_ITEMS in events.py) → data/processed/events/<day>.json
     ↓ (next steps)
[CODE] Supabase table risk_events → website feed + company timeline + "they warned us"
     ↓
[CODE] GitHub Action every hour → near-live (about 1 hour behind the SEC)
```

Choices:
- **Items left out:** 5.02 (officer changes: very common, mostly routine) and 8.01 ("other events": anything at all, would need AI to read). Can be added later with AI, one paragraph per request.
- **Names, not numbers:** the header has names only. Matching is forgiving (lower case, no plural "s"), because the header says "**Cost** Associated with Exit..." while the official name says "Costs". This was caught by checking every name in the measured week.
- **Never twice:** a saved day is skipped; a day with 0 8-Ks is not saved (holiday, or not published yet), so it is tried again.
- **Cost:** ~550 small requests per working day to the SEC, ~5 minutes. €0. No Gemini quota.

## To be honest about (show on the site)

- **Near-live:** about 1 hour behind the SEC, not to the second.
- **1.05 means "material":** since 2024 the SEC asks companies to report cyber incidents that are not (yet) material under 8.01 instead. The feed says "material cyberattack" only for 1.05.
- **3.01 is not always trouble:** it includes moving to another exchange (for example NYSE → Nasdaq). Label: "listing problem or move".
- **"They warned us" is a fact, not a prediction:** "its last 10-K had 4 paragraphs about cyberattacks", never "the 10-K predicted it".
- **Amendments (8-K/A)** can change or add details later.

## Next steps

1. ~~`pipeline/events.py`: find and save the risk events per day~~ (done, 2026-11-17).
2. ~~Supabase tables `event_types`, `risk_events` (one row per 8-K, items as an array), `event_days` (8-Ks checked per day) + loader~~ (done, 2026-11-17: 70 events, 4 days). No ticker column: the site joins `risk_events.cik` to `companies.cik`, so it never goes stale.
3. Website: ~~feed on Home~~ (done, 2026-11-17: "Risk events: what just happened", filter chips by type, our companies linked by CIK, EN + ES), timeline on company pages, "they warned us" link for covered companies (needs a CIK for each of our companies: `companies.csv` has a `cik` column, mostly empty today).
4. GitHub Action: ~~every day~~ (built 2026-11-17: `.github/workflows/events-daily.yml` runs `pipeline/events_daily.py` at 09:00 UTC, logged in as `events_loader`, a database user that can only read and upsert the 8-K tables, see `pipeline/sql/roles_events.sql`). Every hour later: the SEC index used by edgartools is about 1 working day behind, so hourly needs `get_current_filings()` instead.
5. Later: 8.01 with AI, and the event study with share prices (idea E2).
