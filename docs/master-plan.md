# Master plan: Risk Thermometer

> Working name. Suggested repository: `risk-thermometer`.
> Project owner: me. Technical copilot: Claude Code.
> Timeline: **public v1 in 4 weeks** (~10 hours/week), with a LinkedIn demo every week. After that, the project keeps growing in short releases (every 2–3 weeks), with no fixed end date.

---

## 1. What it is and why it matters

**In one sentence:** a public, interactive website that shows which risks large US companies officially admit to, how those risks change over time, and which new risks are emerging. It updates itself every day.

**Why it's interesting:** US public companies are legally required to describe their risks every year in their annual report (Form 10-K, section "Item 1A. Risk Factors"). Their lawyers write these texts carefully. They aren't journalists' opinions; they are what the company officially admits. This project reads thousands of these texts with AI, classifies them by topic, and turns everything into charts.

**Who would use it:**
- **A retail investor:** "Are companies really worried about tariffs, or is it just noise?" They see it in data, by sector.
- **A journalist or economics student:** finds emerging topics before they hit the news.
- **A recruiter or bank analyst:** sees a real AI system that is automated and evaluated. This is the portfolio goal.

**What makes it different from Googling or checking the stock market:**
- Counted facts, not opinions: "85% of companies disclose this", with a link to the exact paragraph.
- A view across all companies at once, not just one.
- Detection of new risks ("emerging risks").
- Fully automated, with measured and published accuracy.

**Personal goals (in order of importance):**
1. **Understand.** Learn how every part works while building it: data, AI, code, automation, deployment. If I can't explain it, it isn't finished.
2. **Demonstrate.** A portfolio and LinkedIn project that proves real skills with measured results.
3. **Grow.** Each phase adds automation and usefulness, so the tool keeps getting better over time.
4. **Open doors.** Jobs, knowledge, contacts and opportunities. Built with the quality of a real product, not a toy demo.

It is not a business; the goal is learning, impact and opportunities.

**Starting level:** I am a **complete Python beginner** (as of 2026-11-14). Every step that introduces new code includes a short lesson first (5–10 minutes, tiny examples that we run), and new code is built line by line, with each line explained. Plan time for this: it is part of the goal, not a delay.

**Name:** "Risk Thermometer" is a working name and may change. The display name lives in one config file so it can be renamed easily.

---

## 2. Website pages

| Tab | What it shows |
|---|---|
| **Home** | Daily summary: fastest-growing topics, latest reports processed, highlights. |
| **Topics** | The "thermometer": pick a topic (tariffs, AI, cybersecurity, China, climate…) and see the % of companies disclosing it per year, by sector, with example paragraphs. |
| **Emerging risks** | Risks that were almost absent a year ago and are growing now, plus the companies that mentioned them first. |
| **Sectors** | Heatmap: which sectors disclose which risks. |
| **Company** | One page per company: its risks, and what it added, removed or changed versus last year (side-by-side view). |
| **Monthly report** | Summary written automatically by AI every month ("this month, these risks grew…"). |
| **Methodology** | How the system works, what the AI does, how accurate it is, and its limitations. This page is key for the portfolio. |

---

## 2b. Two audiences: experts and everyone else

Investing is not that complicated; **risks are**. The site should help anyone understand what dangers companies face, while still giving experts the depth they want.

**Design principles:**
- **Plain language first, detail on demand.** Every chart starts with a one-sentence takeaway in simple words ("More companies are worried about tariffs than ever before"). The numbers, method and raw paragraphs are one click away.
- **"What does this mean?" for every topic.** Each topic has a short explainer card: what the risk is, a real-world example, and why it matters to a company and to an ordinary person. AI drafts it and I review it before publishing.
- **Simple / Expert toggle.** Simple mode shows explanations and key takeaways. Expert mode shows full tables, exact percentages, sector breakdowns and links to the original filings.
- **Glossary and tooltips.** Terms like "10-K", "risk factor", "S&P 500" or "sector" have a hover explanation and a glossary page.
- **Guided first visit.** A short optional tour: "Here's what this site does, here's how to read the thermometer, try clicking a topic."
- **Interactive, not static.** Users explore: pick topics, compare sectors, open a company, see what changed.
- **Honest about limits.** The Methodology page explains in simple words what the AI does, how accurate it is, and what it can get wrong.

These ideas are built gradually: plain-language takeaways from week 3, and the explainer cards, glossary, Simple/Expert toggle and guided tour in a later growth release.

> Note: "news" here means **insights generated from the filings themselves**, not newspaper articles. News APIs are usually paid or have licensing restrictions. We can revisit this later.

---

## 3. How it works inside (data flow)

Legend: **[CODE]** = regular programming · **[AI]** = done by an AI model · **[EXTERNAL]** = third-party service

```
1. [EXTERNAL] SEC EDGAR: the official site where filings are published
        ↓
2. [CODE] Download new 10-K filings (edgartools library)
        ↓
3. [CODE] Extract only the "Item 1A. Risk Factors" section
        ↓
4. [CODE] Split it into paragraphs and clean the text
        ↓
5. [AI - embeddings] Turn each paragraph into a vector (its "meaning" as numbers)
        ↓
6. [CODE] Compare with last year's paragraphs → new / removed / changed / unchanged
        ↓
7. [AI - LLM] Classify each new or changed paragraph into a fixed list of topics (JSON output)
        ↓
8. [CODE] Validate the AI's answer (does the topic exist? is the JSON valid?)
        ↓
9. [CODE] Save everything to the database (Postgres)
        ↓
10. [CODE] Compute statistics: % by topic, sector and year, emerging risks
        ↓
11. [CODE] The website reads the database and shows charts
        ↓
12. [AI - LLM] Once a month: write the monthly summary from the statistics
```

**Automation:** GitHub Actions runs steps 2–10 every night. If something fails, GitHub emails me. Nothing needs to be touched day to day.

**Why this design saves money:** the expensive AI (the LLM) only processes **new or changed** paragraphs. The year-over-year comparison is done with embeddings, which can run for free on a laptop or in GitHub Actions. Most paragraphs don't change from one year to the next, so this should save most LLM calls (estimate to verify, likely 70–90%).

---

## 4. Technology (all free)

| Need | Choice | Why | Free-tier limit |
|---|---|---|---|
| Processing language | **Python 3.13** + `uv` | Standard for data and AI. (3.13 = the system Python; a uv-managed 3.12 failed inside the Claude app, see learning log 2026-11-14) | — |
| SEC data | **edgartools** (MIT) | Downloads 10-Ks, extracts Item 1A, and handles SEC rate limits | The SEC requires identification (name + email) and max 10 requests/second |
| Embeddings | **sentence-transformers** (small local model) | Free and unlimited | Runs on CPU |
| LLM | **Gemini Flash** (free tier), behind an `llm_client` module | Generous free tier. The module lets us switch providers (Groq, OpenRouter) by changing one line | Daily limits: process the history gradually |
| Database | **Supabase** (Postgres + pgvector) | Real SQL, free | 500 MB; pauses after 7 days without activity (the daily job keeps it active) |
| Website | **Next.js** + TypeScript + Tailwind + Recharts | Professional standard | — |
| Website hosting | **Vercel** (Hobby plan) | Automatic deploys from GitHub | Non-commercial use only (our case) |
| Automation | **GitHub Actions** (daily cron) | Free for public repositories | — |
| AI monitoring | **Langfuse** (Hobby plan, phase 3) | See every call, its cost and errors | 50,000 units/month |

**Budget rule:** target cost €0. No paid service gets added without first explaining why, what free alternative exists, and how much it would cost.

---

## 5. Database (first design draft)

```
companies        (id, ticker, cik, name, sector, industry, in_sp500)
filings          (id, company_id, form_type, fiscal_year, filed_at, url)
paragraphs       (id, filing_id, position, text, text_hash, embedding vector)
paragraph_diff   (id, paragraph_id, previous_paragraph_id, status: new|removed|changed|unchanged, similarity)
topics           (id, slug, name, description)
paragraph_topics (paragraph_id, topic_id, confidence, model, created_at)
stats_topic_year (topic_id, year, sector, n_companies, pct_companies)
monthly_reports  (id, month, body_markdown, created_at)
pipeline_runs    (id, started_at, finished_at, status, n_filings, n_llm_calls, error)
```

The `pipeline_runs` table tracks the system's health: if something fails, it's recorded.

---

## 6. Plan: ship fast, then keep growing

**Rule:** something visible every week. Each week ends with a working demo and a LinkedIn post. Small and finished beats big and unfinished.

### Sprint 1: Public v1 in 4 weeks

**Week 1: Setup and first demo**
- Install tools, create the repository and folder structure.
- Basics: what an API is, what an LLM is, what tokens are, what an LLM call looks like without frameworks.
- Download Apple's last two 10-Ks with edgartools, extract Item 1A, and show which risk paragraphs are new versus last year.
- First LLM call (Gemini) to label a few paragraphs by topic.
- **Demo:** a short screen recording of the script showing "what Apple added to its risks this year".
- **LinkedIn post #1:** "I'm building a tool that reads what companies admit about their risks. Day 1: here's what Apple added this year."

**Week 2: 30 companies and a first finding**
- Scale to 30 well-known companies from different sectors.
- Embeddings for the year-over-year comparison (new / removed / changed).
- LLM topic classification into ~15 topics, with output validation.
- A simple chart (made in Python) of a real finding, e.g. "how many of these 30 companies added AI or tariff risks this year".
- **LinkedIn post #2:** the chart plus one technical lesson (e.g. "why I use embeddings before the LLM: it cut my AI calls by X%").

**Week 3: Database and first website online**
- Save everything to Supabase (Postgres).
- Next.js website deployed on Vercel with two pages: **Company** (what changed, side by side) and **Topics** (the thermometer for the 30 companies).
- A plain-language takeaway sentence on each chart.
- **LinkedIn post #3:** link to the live website and a 30-second demo video.

**Week 4: Automation and v1 launch**
- GitHub Actions runs the pipeline every night; email alert if it fails.
- First accuracy check: hand-label 50 paragraphs and measure how often the AI picks the right topic.
- README with architecture diagram, screenshots and how it works.
- Simple Methodology page.
- **LinkedIn post #4 (v1 launch):** "It now updates itself every day. Here's how it works and how accurate the AI is."

> Realistic check: this assumes about 10 hours per week. With 5 hours a week, expect around 6 weeks for v1. Scope gets cut before quality does: if a week runs long, drop a feature, not the understanding.

### After v1: growth releases (every 2–3 weeks, no fixed end)

Each release adds one meaningful improvement and gets its own LinkedIn post. Suggested order (flexible):

1. **Scale:** the whole S&P 500 and 5 years of history (batched to respect free limits).
   - **Focus group first (owner's interest): the AI hardware supply chain.** Chips and semiconductors, chip equipment, robotics, data-center cables and connectors, AI. A deeper look at one area, next to the broad view. Note: TSMC and ASML file a 20-F (foreign company), not a 10-K, so they need extra download code.

> **Supply chain lens (owner's main interest, 2026-11-14).** I have supply chain experience and may do a master's in it, so supply chain gets a visible place from Week 2 on: a supply chain chart next to the AI one, a deep Topics page for `supply-chain` (later with sub-topics such as tariffs, single suppliers, shipping, critical materials), and the AI supply chain focus group above.
2. **Emerging risks:** detect topics that are growing fast and show who mentioned them first.
3. **Sectors:** heatmap of risks by sector, and a Home page with the daily summary.
4. **For everyone:** a "What does this mean?" explainer card per topic, glossary with tooltips, Simple / Expert toggle, guided tour.
5. **Serious evaluation:** gold set of ~200 paragraphs, accuracy per topic, comparing 2 models or prompts, published on the Methodology page.
6. **Monitoring:** Langfuse to track AI calls, cost and errors; automated tests.
7. **Monthly report:** written automatically by AI from the statistics.
8. **Polish:** final design, case study, launch post.

## 7. What I'll learn (and demonstrate)

| Skill | Where it appears |
|---|---|
| Python, APIs, error handling | Download and processing |
| SQL and database design | Supabase |
| Embeddings and vector search | Year-over-year comparison, emerging risks |
| Prompting, structured outputs (JSON), validation | LLM classification |
| Controlling AI costs and limits | Only processing what's new, batching |
| AI evaluation (accuracy, errors, hallucinations) | Gold set and Methodology page |
| Automation and scheduled pipelines | GitHub Actions |
| Modern frontend and data visualization | Next.js + Recharts |
| Deployment and basic DevOps | Vercel, GitHub, environment variables |
| Communicating technical results | README, LinkedIn, Methodology page |

---

## 8. Project risks and how to avoid them

- **LLM free-tier limits:** process history gradually and only new paragraphs; `llm_client` module to switch providers.
- **Filings with unusual formats:** edgartools handles most of them. Failures get logged and reviewed without stopping the whole run.
- **Supabase pauses when inactive:** the daily job prevents it.
- **Trying to do too much:** every week ends with something published. If a week runs long, cut scope, not understanding.
- **Depending on generated code:** Claude Code explains before writing, I write some parts myself, and there's a learning log.

---

## 9. Reference sources
- edgartools: https://github.com/dgunning/edgartools
- edgar-crawler (reference for section extraction): https://github.com/lefterisloukas/edgar-crawler
- EDGAR-CORPUS (historical 10-K dataset split by section, useful for experiments): https://huggingface.co/datasets/eloukas/edgar-corpus
- SEC data access rules: https://www.sec.gov/os/accessing-edgar-data
