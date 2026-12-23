# Risk Thermometer

> Working name. It may change.

**What risks do large US companies officially admit to, and how are those risks changing?**

**Live: [risk-thermometer.vercel.app](https://risk-thermometer.vercel.app)** (English and Español)

Every year, US public companies must list their risks in their annual report (Form 10-K, section *Item 1A. Risk Factors*). Lawyers write these texts carefully: they are not opinions, they are what each company officially admits. Between annual reports, companies announce sudden events (a cyberattack, a CEO leaving, a lost lawsuit) in short reports called **8-Ks**.

Risk Thermometer reads both with code and AI, finds what changed since last year, labels each risk by topic (tariffs, AI, cybersecurity, supply chain…) and explains it in plain language on a website. It updates itself every day, for €0.

## Architecture

```mermaid
flowchart LR
    SEC[("SEC EDGAR<br/>public filings")]

    subgraph GH["GitHub Actions (every day, free)"]
        direction TB
        E8["8-K job · 09:00 UTC<br/>yesterday's risk events"]
        CHK["10-K check · 10:30 UTC<br/>any new annual report?"]
        subgraph NEW["only when a 10-K is new"]
            direction TB
            DL["Download Item 1A<br/>split into paragraphs"]
            CMP["Compare with last year<br/>hash → word match → embeddings"]
            HC["Health check<br/>strange result = not loaded"]
            LAB["Labels<br/>unchanged: reused · new/changed: LLM"]
            DL --> CMP --> HC --> LAB
        end
        CHK -- "new filing" --> DL
    end

    LLM["Gemini Flash-Lite<br/>(free tier, via llm_client)"]
    DB[("Supabase Postgres<br/>companies · filings · paragraphs<br/>labels · risk events")]
    WEB["Next.js website on Vercel<br/>refreshes data every hour"]
    U(["Visitors"])

    SEC --> E8
    SEC --> CHK
    SEC --> DL
    LAB <--> LLM
    LAB -- "one transaction<br/>per company" --> DB
    E8 --> DB
    DB --> WEB --> U
```

**Why it costs nothing to run:**

- Only **new or changed** paragraphs go to the LLM. A paragraph with the same text (or the same meaning, measured with embeddings) keeps last year's labels. Disney's 2026 10-K: 65 paragraphs, 40 labels reused, 25 sent to the LLM.
- The heavy step (PyTorch for embeddings) only installs on GitHub when a company actually filed something new. Most nights the job takes about a minute.
- Every daily run also keeps the free Supabase database awake.

**Why it is safe to run unattended:**

- Each company is saved in **one database transaction**: all of it, or nothing. A failure, a strange health check, or the LLM's daily limit leaves the database as it was, GitHub emails the owner, and the next night tries again.
- Every LLM answer is **validated**: valid JSON, 1–3 topics, only topics from the fixed list. Invalid twice = saved as an error, never guessed.
- The GitHub jobs log in as **limited database users** (`events_loader`, `tenk_loader`) that can only touch their own tables, never as the database owner. Actions are pinned to exact commits. Secrets live only in `.env` (never committed) and GitHub secrets.
- SEC EDGAR: every request identifies the project (name + email) and stays under 10 requests per second.

## What the website shows

| Page | For whom | What |
|---|---|---|
| **Home** | everyone | One company's report as a grid (one square = one paragraph: same, rewritten, new), the hottest risks, risk of the day, newest filings |
| **Risks** | everyone | All 17 risk topics, hottest to coldest: how many companies added new text about each, with real quotes. One page per risk, plus a supply-chain deep dive |
| **Companies** | everyone | One company's two latest 10-Ks compared paragraph by paragraph (new, rewritten, removed), a plain-language summary, and a link to the original SEC filing |
| **Compare** | everyone | Two companies side by side |
| **Bank market risk** | everyone, analysts | Six big banks (JPM, GS, BAC, WFC, MS, C): the VaR tables from their 10-Ks (average, low, high, period-end by risk type), how each bank's average VaR changed, the sentence where it explains why, and new / rewritten / removed text in the market risk section. Numbers are read by code and checked against each table's own sums |
| **Right now** | everyone | Serious events companies must announce (8-K filings), checked every hour |
| **Search** | everyone | Ask in your own words; finds the closest real paragraphs by meaning. The question becomes numbers in your browser, so the text never reaches the server |
| **Monthly report** | everyone | What moved this month; an AI summary where code checks every sentence against counted facts |
| **Analyst, sectors, trends, emerging, countries, portfolio, alerts** | analysts | Deeper views: ask the filings a question with cited answers, sector heatmap, themes rising or fading, country mentions, your own holdings, alerts |
| **How it works** | technical readers | How every number is made, and what is **not** measured yet |

## Today's data (2026-12-09)

| | |
|---|---|
| Companies | 64 large US companies, across 11 sectors |
| Annual reports | 130 10-Ks, the two latest per company |
| Paragraphs | ~13,500, each compared with last year |
| AI labels | ~6,800 paragraphs labelled on a fixed list of 17 risk topics (+ "other") |
| 8-K risk events | 328 since 2026-11-09, updated every hour |

## Measuring quality, honestly

A 50-paragraph test set lives in [`eval/`](eval/). It was labelled by **Claude, a second AI model**, not yet by a human, so the results are **agreement between two models, not accuracy**:

- same main risk: **84%** of paragraphs
- Claude's main risk is somewhere in Gemini's labels: **94%**

Two AIs agreeing is not proof: they can share blind spots. Human labels are the next step. Details on the website's Methodology page.

## Stack

| Part | Technology |
|---|---|
| Data pipeline | Python 3.13, [`uv`](https://docs.astral.sh/uv/), edgartools, psycopg |
| AI | sentence-transformers `all-MiniLM-L6-v2` (local embeddings), Gemini Flash-Lite (topic labels), behind one `llm_client` module so the provider can change in one file |
| Database | Supabase (Postgres) with Row Level Security: the website can only read |
| Website | Next.js 16, React 19, TypeScript, Tailwind CSS 4, hosted on Vercel |
| Automation | GitHub Actions ([workflows](.github/workflows/): daily 8-Ks, hourly 8-Ks, nightly 10-Ks, weekly backup), started on time by a Cloudflare Worker ([`timer/`](timer/README.md)); a watchdog emails when a job is late |

## Repository structure

```
pipeline/           Python: download, paragraphs, compare, classify, load, daily jobs
  tenk_nightly.py   the nightly 10-K job (check → compare → label → load)
  market_risk.py    bank VaR tables and market risk text → web/lib/market-risk.json (code only, no AI; `--fetch` downloads from SEC EDGAR)
  events_daily.py   the daily 8-K job
  llm_client.py     the ONLY place that talks to an LLM
  sql/              database tables (schema*.sql) and limited job users (roles_*.sql)
  tests/            unit tests
web/                Next.js website (EN + ES)
eval/               test set and scoring scripts
timer/              Cloudflare Worker that starts the GitHub jobs on time
docs/               plan, learning log, decisions, design, research (see docs/README.md)
.github/workflows/  daily automation
```

## Run it yourself

```bash
cp .env.example .env          # fill in EDGAR_IDENTITY, GEMINI_API_KEY, DATABASE_URL
uv sync                       # Python packages, exact versions from uv.lock
uv run --env-file .env python pipeline/tenk_nightly.py --check     # who has a new 10-K?
uv run --env-file .env python pipeline/tenk_nightly.py AAPL --dry-run
cd web && npm install && npm run dev
```

## How it was built

I'm an economist learning to code, and I built this project with **[Claude Code](https://claude.com/claude-code)** (an AI coding assistant) as my pair programmer. Much of the code was written with it; commits it helped with say "Co-Authored-By: Claude". My part: choosing what to build and why, the decisions and trade-offs in [`docs/decisions/`](docs/decisions/), checking the results against the real filings, and keeping the numbers honest. In the first weeks I typed the code line by line to learn how each part works; [`docs/lessons/`](docs/lessons/) and the [learning log](docs/learning-log.md) record that.

## Status

**Live since 2026-11-17** and updating itself every day. Now growing: more companies ([decision 004](docs/decisions/004-scale-to-sp500.md)), human labels for the test set, and a monthly report. Progress: [`docs/learning-log.md`](docs/learning-log.md). Decisions and their reasons: [`docs/decisions/`](docs/decisions/).

## Data source

All data comes from [SEC EDGAR](https://www.sec.gov/edgar), the official public database of US company filings, following the [SEC fair access rules](https://www.sec.gov/os/accessing-edgar-data).

## License

Code: [MIT](LICENSE). The filings themselves are public US government data from SEC EDGAR.
