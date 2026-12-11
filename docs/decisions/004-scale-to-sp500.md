# 004. Scale from 30 companies to the S&P 500

- **Status:** **Accepted** (2026-11-17, owner's answers below). Draft by Claude, same day.
- **Phase:** after Sprint 1 (growth release 1 in `docs/master-plan.md`)

## In one paragraph

Going from 30 to ~500 companies is possible on €0, but **not by just running the same scripts 17 times longer**. Three things break first: (1) the **Gemini free limit** (500 requests a day) would need about **3 months** to label 500 companies the way we label today; (2) the **website** downloads every paragraph on each refresh, which becomes ~150 MB per refresh and would use up Supabase's free monthly download allowance; (3) **files we have never seen** (new formats, missing Item 1A) will break extraction for some companies. The database itself is fine: 500 companies with 2 years fit in about **40% of the free 500 MB**. The plan: go **30 → 100 → 500**, and fix the LLM cost and the website queries *before* the big jump.

## What we measured today (2026-11-17)

| What | Today (30 companies, 2 years each) | Where it comes from |
|---|---|---|
| Paragraphs | 5,529 rows (2,778 in the latest 10-Ks, about **93 per company per year**) | Supabase `paragraphs` |
| Comparison rows | 2,925 | Supabase `paragraph_diff` |
| AI labels | 2,430 rows on 1,292 paragraphs (labelling of unchanged paragraphs is not finished) | Supabase `paragraph_topics` |
| Our data in the database | **~10.5 MB** (paragraph texts are most of it; average paragraph = 809 characters) | `pg_total_relation_size` |
| Supabase's own system tables | ~11 MB (fixed, does not grow with companies) | same |
| Whole database | **21 MB of 500 MB** | `pg_database_size` |
| Paragraphs that need the LLM (new + changed) | 591 of 2,778 = **21%**, about **20 per company** | `data/processed/summary/` |
| Paragraphs to label for "% of companies" (all of the latest 10-K) | about **93 per company** (a bit less: equal texts share one label) | same |
| Retries | 0 errors in the last runs; earlier ~2% needed a second try | learning log |
| Gemini free limit | **500 requests per day** for `gemini-3.5-flash-lite`, resets 08:00 Irish time (winter) | learning log, 15–16 Nov |
| Pipeline time per company (download + split + compare) | ~30 s (one measurement: 28 s) | `batch_log.txt` |
| Files on my laptop | `data/raw` 4.6 MB, `data/processed` 7.3 MB | `du` |

## Estimates for ~500 companies

The S&P 500 has ~503 shares; our 30 are all in it, so about **470 are new**.

| | 100 companies (stage 1) | 500 companies (stage 2) |
|---|---|---|
| Database (2 years) | ~40 MB + 11 MB = **~50 MB (10%)** | ~200 MB + 11 MB = **~210 MB (42%)** |
| Each extra year of history | +20 MB | **+100 MB** (so 5 years ≈ 510 MB: **too much**) |
| LLM calls, today's method (1 paragraph = 1 call, all paragraphs) | 70 × 95 ≈ 6,700 → **13 days** | 470 × 95 ≈ 45,000 → **~90 days** |
| LLM calls, **10 paragraphs per call** (to test, see step 1) | ~700 → **2 days** | ~4,500 → **~9 days** |
| LLM calls, only new/changed (no "% of companies") | 70 × 20 = 1,400 → 3 days | 9,400 → 19 days |
| Pipeline run (download + compare) | ~35 min | **~4–8 hours** (overnight, in groups of 50) |
| Laptop disk | ~40 MB | ~200 MB |
| Website data per refresh (today's queries) | ~30 MB | **~150 MB** |

How the numbers were made: database = 10.5 MB ÷ 30 ≈ 0.35 MB per company for 2 years, plus ~0.05 MB once all labels exist. LLM days = calls ÷ 500. These are estimates: big banks (JPMorgan 208 paragraphs) and small ones (Chevron 30) vary a lot.

**After the first big load, the yearly cost is small:** each company files one 10-K a year, and only ~20 paragraphs per company change. 500 × 20 = 10,000 calls a year, mostly in February–March (about 150–250 a day in the busy weeks), which fits in the free limit.

## What has to change

### 1. `pipeline/` (Python)

- **[CODE] Company list as a data file.** Today the 30 companies are typed inside `companies.py`. For 500 we need a file (for example `pipeline/companies.csv`: ticker, name, sector, CIK, `in_sp500`, `focus_group`). The list and sectors (called "GICS sectors", the official S&P sector names) can come from a public source such as Wikipedia's S&P 500 page. Our sector names ("Consumer") must be mapped to GICS names ("Consumer Discretionary").
- **[EXTERNAL] EDGAR download, under 10 requests per second.** One company needs only a few requests (company info, list of filings, 2 documents), and parsing takes ~30 s, so one process stays far below the limit. **Rule: keep it one company at a time.** If we ever run several processes in parallel, each one would have its own speed limit, and together they could pass 10 per second. We keep the name + email identity (`EDGAR_IDENTITY`).
- **[CODE] A "health check" per company** before anything goes to the database: did we find 2 years? Is Item 1A between, say, 5,000 and 300,000 characters? Between 15 and 400 paragraphs? Companies that fail go to a "needs a look" list instead of breaking the run. Today 1 of 31 failed (Dow), so expect **15–25 failures** among 500.
- **[CODE] Paragraph splitting (`paragraphs.py`)** was tuned on 30 companies. New layouts will appear. The health check above catches the worst cases; we look at a few by hand at each stage.
- **[AI – embeddings] Compare (`compare.py`)** runs on the laptop, free. ~500 companies is fine overnight. We do **not** store the vectors (embeddings) in Supabase: at 500 companies they would add ~150 MB.
- **[AI] Labelling through `llm_client`:** the biggest change. Options, cheapest first:
  1. **Several paragraphs in one request** (for example 10). Gemini counts *requests* per day, not paragraphs. 10× fewer requests turns 90 days into ~9. Risk: the model may be less accurate, or mix up which answer belongs to which paragraph. **We must measure this** against the labels we already have before using it (step 1 below). Also check the per-minute *token* limit (a token is a piece of a word).
  2. **Label in order of importance:** new/changed paragraphs first (needed for "what changed"), the rest later.
  3. **A second free provider** (for example Groq) behind `llm_client`, used when Gemini's daily limit is reached. Needs a new account: **I would ask first.**
- **[CODE] `load_db.py`** works per company in one transaction, so it scales. It needs the new company list and the `in_sp500` column.

### 2. Supabase database

- **Size is OK** for 500 companies × 2 years (~42%). It is **not** OK for 5 years of history for all 500 (~100%). Decision: 2 years for everyone; more history only for the focus group, or later with a paid plan or an archive outside the database.
- **New columns:** `companies.in_sp500`, `companies.focus_group`, `companies.cik` already exists; `filings.is_latest` (true for each company's newest 10-K), so the website can ask "latest filings" without sending 500 ids.
- **New small summary tables, filled by the pipeline** (the `stats_topic_year` idea in `docs/master-plan.md`): for example "per topic: companies that mention it / added it", "3 example paragraphs per topic", "theme word counts per year". The website then reads a few hundred rows instead of every paragraph.
- **Free-tier limits to watch:** 500 MB storage, about **5 GB of data downloads per month** (called "egress"), and the project pauses after 7 days without activity. Check the exact numbers on the Supabase dashboard before stage 2.

### 3. `web/lib/data.ts` (only planned here: another session is editing `web/` now)

| Function | What it loads today | At 500 companies | Fix |
|---|---|---|---|
| `getSupplyShift` | **every paragraph text of both years** (~4.5 MB) | ~75 MB per refresh | the counting moves to the database (summary table or SQL function) |
| `getSupplyQuotes` | every body paragraph of the latest 10-Ks (~2 MB) | ~37 MB | pipeline picks the quotes and saves ~10 rows |
| `getTopicExamples` | every labelled paragraph with its text | ~70 MB | pipeline picks 3 per topic, saves ~50 rows |
| `getTopicGrid` | every label (no text), 1,000 rows per page | ~85 page requests, slow (10–20 s) | summary table "topic × company" |
| all of the above | `.in("filing_id", [all latest ids])` | 500 ids make very long web addresses (URLs) | `filings.is_latest = true` |
| `getCompanyReport`, company pages | one company at a time | fine (500 static pages at build time) | none |

With the cache refreshing every hour, ~150 MB × 24 refreshes ≈ **3.6 GB a day**, which is more than the free monthly allowance in two days. So the website fix is **required before stage 2**, not optional.

Watch out: the theme patterns live in `web/lib/supply-themes.ts` (JavaScript) and in `pipeline/chart_supply_shift.py` (Python). If the database counts them, the patterns must be written in Postgres style (for example JavaScript `\b` = Postgres `\y`). Keep **one** source of the patterns.

The pages also need a new **design** for 500: a grid of 30 company dots works, 500 does not. Show by sector, with search, and keep the plain-language takeaway first.

## Staged path

| Stage | Companies | Main work | Time (my 2 days a week + mornings) |
|---|---|---|---|
| **0. Finish the 30** | 30 | finish labelling unchanged paragraphs (already running); test batch labelling (step 1) | ~1 week |
| **1. The focus group + big names** | **~100** | company list file, health check, batch labelling; add the **AI hardware supply chain** group that files 10-Ks (for example AMD, Broadcom, Qualcomm, Micron, Applied Materials, Lam Research, KLA, Texas Instruments, Arista, Amphenol, Corning, Vertiv) + the largest S&P names. A LinkedIn post: "the AI chip supply chain, in its own words" | ~2 weeks |
| **2. Website ready for scale** | 100 | summary tables, `is_latest`, rewrite the 4 heavy queries; check Supabase egress in the dashboard | ~1–2 weeks |
| **3. The S&P 500** | **~500** | overnight runs in groups of 50, ~9 days of labelling, fix the "needs a look" list | ~3 weeks |
| Later | + TSMC, ASML | 20-F forms (foreign companies): different section name ("Item 3.D Risk Factors"), new download code | separate decision |

## Main risks

1. **Batch labelling is less accurate.** Then we fall back to 1 paragraph per call and accept ~90 days, or label only new/changed paragraphs at first. We decide with numbers from step 1.
2. **Google changes the free limits** (it has happened: some models closed to new keys). `llm_client` lets us switch provider; the Week 4 gold set lets us check the new model.
3. **Supabase egress** runs out if the website goes live with today's queries at 500 companies.
4. **Unknown filing formats** (like Dow). Health check + "needs a look" list; never stop the whole run.
5. **Different fiscal years.** We compare each company's two latest 10-Ks, so "this year" can mean 2025 for one company and 2026 for another. With 500 companies the website must say this clearly.
6. **My time.** 500 companies is a lot of checking. Stage 1 (100) already gives a strong portfolio story; stage 3 can wait if a stage runs long.

## First small step (proposed)

**[AI] A batch labelling test, with no new companies.** Take 50 paragraphs that already have labels, send them to Gemini in 5 requests of 10, and compare the answers with the labels we have. Result: "the batch answer agrees with the single answer for X% of paragraphs". It uses **5 requests** (of 500 a day), touches no database and no website, and its answer decides whether stage 3 takes 9 days or 90. It is also a good lesson: lists in a prompt, matching answers back to paragraphs, and measuring agreement.

## Progress (2026-11-17, built by Claude while the owner was away; to review)

Choices Claude made, all easy to change:

- **Company list as a file:** `pipeline/companies.csv` (100 lines: the 30 + 34 `ai-hardware` + 36 `large`). `COMPANIES` in `companies.py` still means only the 30 that are live on the website, so charts, `label_all.py` and `load_db.py` behave exactly as before unless a ticker or group is named on purpose. New: `batch.py --group ai-hardware`.
- **The AI hardware group (34):** chips (AMD, Broadcom, Qualcomm, Micron, Texas Instruments, Analog Devices, NXP, ON Semi, Microchip, Monolithic Power), chip equipment (Applied Materials, Lam Research, KLA, Teradyne), chip design software (Synopsys, Cadence), networking, cables and connectors (Arista, Cisco, Amphenol, Corning, TE Connectivity), servers and assembly (Jabil, Super Micro, Dell, HPE), cloud (Oracle), data-center power and cooling (Vertiv, Eaton, GE Vernova), robotics and automation (Rockwell, Zebra, Intuitive Surgical), data-center buildings (Equinix, Digital Realty). Only companies that file a 10-K.
- **The `large` group (36):** the biggest other S&P 500 names, plus Prologis and Duke Energy so real estate and utilities have more than one company each.
- **Health check:** `pipeline/health.py` (limits set from the 30; all 30 pass, Dow is flagged as expected).
- **Batch labelling:** `classify_many()` in `pipeline/classify.py` (answers are matched back to paragraphs by id, never by position) and the test `eval/batch_test.py`.
- **Nothing was loaded into Supabase** and nothing in `web/` changed. The new companies exist only on the laptop (`data/`).

### Stage 1 downloads: results (2026-11-17, laptop only, nothing in Supabase)

| | ai-hardware (34) | large (36) |
|---|---|---|
| Downloaded and compared | 34, 0 errors | 36, 0 errors |
| Paragraphs (latest 10-K) | 4,295 (avg 126: chip companies write long risk sections) | 3,373 (avg 94) |
| New + changed (need the LLM) | 1,043 (24%) | 730 (22%) |
| Mention AI more than the year before | 28 of 34 | 30 of 36 |

- **Time:** ~70 minutes for 70 companies (~1 minute each, one at a time, SEC limit never close). So 400 more ≈ 7 hours overnight.
- **Disk:** `data/raw` 17 MB + `data/processed` 23 MB for all 100 companies.
- **LLM work for the 70 new companies:** 1,773 new/changed paragraphs (~4 days single, <1 day in batches of 10); all 7,668 paragraphs for "% of companies" ≈ 15 days single, ~2 days in batches.
- **Health check (`pipeline/health.py`): 97 of 101 healthy.** Needs a look:
  - **WFC (Wells Fargo):** its 10-K only says the risks are "incorporated by reference" from the *Annual Report to Shareholders* (exhibit 13). Needs extra download code (read the exhibit). Some other banks do the same, so expect a few more at 500.
  - **ETN (Eaton), UNP (Union Pacific):** more than half the paragraphs are "new"; the risk section about doubled (ETN 14k → 27k characters, UNP 33k → 60k). Maybe real (UNP: merger risks), maybe the older year was cut short. Read both before loading them.
  - **DOW:** known failure from Week 2.

### Batch labelling test: first result (incomplete)

50 already-labelled paragraphs from 16 companies, labelled again in 5 requests of 10 (`eval/results/batch_test.json`):

| | batch of 10 vs stored labels |
|---|---|
| Exact same topics | 60% |
| Main (first) topic kept | **90%** |
| At least one topic shared | 98% |
| Average Jaccard (shared ÷ all topics, 1 = identical) | 0.80 |
| Missing answer | 1 of 50 |
| Topics per paragraph | 1.8 (stored: 2.0) |

What it means: in a batch the model keeps the main topic but **drops secondary topics** more often, most of all `regulation-legal` (6 times) and `supply-chain` / `financial` (3 each). Fewer secondary labels would lower "% of companies that mention X" a little, so this matters for our charts.

**Not decided yet:** the same model, asked twice the normal way, does not always agree with itself either. The "single" re-run measures that, but today's free quota ran out during the test (it had been mostly used before the test started). Next run: after 08:00 Irish time, `uv run --env-file .env python eval/batch_test.py` (~57 requests). Rule proposed: **use batches if batch-vs-stored is within ~5 points of single-vs-stored** on "exact" and "main kept".

Also learned: when Google answers 429, `llm_client` waits and retries up to 4 times, and those failed tries probably also count against the daily 500. **Fixed:** `llm_client` now stops at the first 429 whose message names the *daily* limit (`PerDay`); per-minute 429s still wait and retry.

## Questions for me (the owner)

1. Accept the order 30 → 100 → 500, with the website fix before 500?
2. For stage 1, which mix: the AI hardware group first, or the largest S&P companies first?
3. History: 2 years for everyone (fits for free), or more years only for the focus group?
4. If batch labelling is not accurate enough: wait longer (~90 days), or allow a second free provider (needs an account)?

## Owner's decisions (2026-11-17)

1. **Order:** accepted. 30 → 100 → 500, and the website's heavy queries are fixed before the jump to 500.
2. **Stage 1:** the **AI hardware group (34) goes into the database and website first**; the `large` group follows.
3. **History:** **2 years for every company** (fits the free 500 MB).
4. **If batch labelling is not accurate enough:** **add a second free provider** (for example Groq) behind `llm_client`, used when Gemini's daily limit is reached. Creating that account is still a separate step: Claude asks first and walks me through it.

## Batch labelling test: final result (2026-11-17, after the quota reset)

Same 50 paragraphs, compared with the stored labels (`eval/results/batch_test.json`):

| run | exact | main kept | shared | Jaccard | missing |
|---|---|---|---|---|---|
| **single** (today's method, asked again) | **80%** | **100%** | 100% | 0.91 | 0 |
| batch10 | 58% | 90% | 96% | 0.79 | 1 |
| batch25 | 52% | 92% | 96% | 0.74 | 1 |

- **Baseline:** the model agrees with itself on the exact topics only 80% of the time.
- **Rule (within ~5 points of single): batches FAIL** (−22 points exact, −10 points main kept). They mostly drop secondary topics, which would lower "% of companies" on the charts.
- **So, per decision 4 above:** keep 1 paragraph per request, label new/changed paragraphs first, and add a **second free provider** behind `llm_client` for when Gemini's daily limit runs out (account: ask first).
- 503 errors ("Google is busy") appeared 5 times; `llm_client`'s wait-and-retry handled them all.

## Stage 1 run (2026-11-19)

- **ETN checked by hand:** both years start at "Item 1A" and end at the litigation paragraph, so neither is cut short. Eaton really rewrote and expanded its risk section (new acquisitions section, "we" instead of "Eaton"). OK to load.
- Labelling the `ai-hardware` group started: `label_all.py --group ai-hardware` (new + changed, 1,043 paragraphs, 1 per request ≈ 2–3 days of free quota). Each company is loaded into Supabase once its new/changed paragraphs are all labelled.
- Website texts that said "30 companies" now say "the companies we follow", so they stay true at 64 and 100.
- **Watch:** the heavy website queries (table above) grow ~2× at 64 companies. Fine for now (cache refreshes only when someone visits), but stage 2 must happen before the `large` group or soon after.

## Stage 2 done (2026-11-19): the database counts, the website reads small answers

- `pipeline/sql/schema_views.sql`: views `filing_rank` (rank 1 = latest 10-K, so no `is_latest` column to keep up to date), `filing_stats`, `filing_topics`, and functions `topic_examples`, `theme_counts`, `theme_paragraphs` (Postgres `regexp_count`). Views instead of summary tables: always fresh, no pipeline step to forget. Theme patterns stay in ONE place (the TypeScript theme files) and are sent as parameters; the functions refuse more than 40 patterns or patterns over 300 characters (anyone with the public key can call them; Supabase also stops visitor queries after 3 s).
- `web/lib/data.ts`: `getTopicGrid`, `getPipelineStats`, `getTopicExamples`, `getSupplyShift`, `getSupplyQuotes`, `getEmerging` rewritten; no more long `.in(filing ids)` lists. Texts are fetched only for the few quotes shown.
- **Measured:** ~13.5 MB → **~225 KB** per full refresh at 30 companies (~60× less). Every page text identical to the live site, except the Methodology label count (now also counts paragraphs labelled only "other": 1,003 → 1,057).
- Two indexes on `paragraph_diff` (old/new paragraph id).
