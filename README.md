# Risk Thermometer

> Working name. It may change.

**What risks do large US companies officially admit to, and how are those risks changing?**

Every year, US public companies must list their risks in their annual report (Form 10-K, section *Item 1A. Risk Factors*). Lawyers write these texts carefully: they are not opinions, they are what each company officially admits.

Risk Thermometer reads these texts with AI, classifies each risk by topic (tariffs, AI, cybersecurity, climate…), and turns the results into interactive charts. It will update itself every day.

## Status

**Live: [risk-thermometer.vercel.app](https://risk-thermometer.vercel.app)** (English and Español).

🚧 **Sprint 1, Week 3.** 30 large US companies, their two latest 10-Ks compared paragraph by paragraph, risks labelled by topic with AI, and a website with Risks, Company and Supply chain pages. Next: a live feed of risk events from 8-K filings, and scaling to the S&P 500. Follow the progress in [`docs/learning-log.md`](docs/learning-log.md).

## How it will work

```
SEC EDGAR → download 10-Ks → extract "Risk Factors" → split into paragraphs
  → embeddings: what is new vs. last year? → LLM: classify new paragraphs by topic
  → validate → database → statistics → website
```

Only **new or changed** paragraphs are sent to the LLM, which keeps the project within free tiers.

## Planned stack

| Part | Technology |
|---|---|
| Data pipeline | Python 3.13, `uv`, edgartools |
| AI | sentence-transformers (embeddings), Gemini Flash (classification) |
| Database | Supabase (Postgres + pgvector) |
| Website | Next.js, TypeScript, Tailwind, Recharts, hosted on Vercel |
| Automation | GitHub Actions (daily) |

## Repository structure

```
docs/               learning log, architecture, decisions
pipeline/           Python: download, extraction, embeddings, classification
web/                Next.js website
eval/               hand-labelled test set and accuracy scripts
.github/workflows/  daily automation
```

## Data source

All data comes from [SEC EDGAR](https://www.sec.gov/edgar), the official public database of US company filings, following the [SEC fair access rules](https://www.sec.gov/os/accessing-edgar-data).
