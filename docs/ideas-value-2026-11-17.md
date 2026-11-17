# Ideas: how to give the website more value

> Draft by Claude, 2026-11-17, written while the owner was away. **Nothing here is decided.** Pick, change or drop ideas, and the chosen ones become decisions (`docs/decisions/`) and steps in `MASTER_PLAN.md`.
> Everything stays on €0. "Ask first" = it needs a new account, a new install or a big download.

## The idea in one line

Today the site answers *"which risks do companies admit?"*. The most valuable next step is to answer **"what does this mean for me?"** (for visitors) and **"what does this show about the builder?"** (for my job search). The ideas below are grouped that way.

## Top 5 recommendations (best value for the effort)

| # | Idea | For visitors | For me (portfolio, jobs, master's) | Effort | Cost / ask first |
|---|---|---|---|---|---|
| 1 | **Search the filings by meaning** ("What does Nvidia say about Taiwan?") | Ask in your own words, get the real paragraphs | Shows embeddings + vector search, a very hired-for AI skill | M | €0. The question is turned into numbers **in the visitor's browser** (`transformers.js`, same model as `compare.py`), so no AI costs and no quota. Ask first: one npm package, and storing vectors in Supabase (latest year only, ~40–75 MB at 500 companies) |
| 2 | **My companies** (watchlist / portfolio heatmap): type 5–10 tickers, see their combined risks and what they added this year | Makes it personal: "my pension fund holds these" | Product thinking, not only data | S–M | €0. Saved in the visitor's browser, no login. Already planned after the S&P 500 |
| 3 | **AI hardware supply chain page** (the focus group, 34 companies, being downloaded now): "Where does the AI chip chain feel pain?" Taiwan, export controls, single suppliers, power for data centers | A clear story about a hot topic | My supply chain interest, a ready story for a master's application and LinkedIn | M | €0, data already coming (decision 004, stage 1) |
| 4 | **Methodology page with measured accuracy** (gold set, batch vs single test, limits in plain words) | Trust | The #1 thing a technical recruiter looks for: "is the AI measured?" | S–M | €0 |
| 5 | **Share cards**: each topic and company page gets a picture made automatically for LinkedIn ("22 of 30 companies added AI risks") | Easy to share | Every post links back to the site, so it grows by itself | S | €0, built into Next.js (`opengraph-image`) |

S = a morning, M = 1–2 free days, L = a week or more.

## More ideas, by goal

### A. Make it useful for ordinary people
- **"In plain words" for each paragraph:** a 1–2 sentence plain-English version of the legal text, made **once** by the LLM when the paragraph is labelled (stored, never generated live), so it fits the free quota. Pairs well with batch labelling (same request).
- **Compare two companies** side by side (Nvidia vs AMD, Coca-Cola vs PepsiCo): which risks one admits and the other doesn't. The data already exists.
- **"Guess the risk" quiz:** show a real paragraph, guess the company or the topic. Fun, teaches how to read risk text, very shareable.
- **What changed this week:** during the filing season (February–March), a feed of new 10-Ks and the risks they added. Plus an **RSS feed** (free, no accounts). Email alerts later (needs an email service account: ask first).
- **Glossary, Simple / Expert toggle, guided tour, explainer cards:** already planned in `MASTER_PLAN.md`, section 2b.

### B. Connect free outside data (more interactive, more "economist")
| Source | Free? | What it adds | Ask first? |
|---|---|---|---|
| **SEC full-text search** (`efts.sec.gov`, same rules as EDGAR) | Yes, no key | "How many 10-Ks mentioned *tariffs* each year since 2001", without downloading every filing. Long history for almost no storage | No (same SEC identity), but keep under 10 requests/second |
| **SEC XBRL "company facts"** (the numbers in the financial statements) | Yes, no key | Put risk words next to real numbers: e.g. inventory and revenue by region for the AI hardware group. "They talk about supply risk; did their inventory jump?" | No |
| **EDGAR-CORPUS** (10-K sections 1993–2020, on Hugging Face) | Yes | Historical Item 1A text for trends ("who mentioned AI first?") without downloading from the SEC | Yes: a large download |
| **FRED** (US Federal Reserve economic data) | Yes, free key | Show risk mentions next to the real economy: tariff mentions vs tariff rates, "interest rates" vs the Fed rate. My economics background is an advantage here | Yes: free account for the key |
| **GDELT** (world news counts) | Yes, no key | "Did companies mention a risk before the news did?" A strong emerging-risk story | No, but check terms |

### C. Grow what the data can say
- **Supply chain sub-topics** (tariffs, single supplier, shipping, critical materials, export controls), already planned.
- **Country map:** which countries companies name in their risks (Taiwan, China, Mexico, Ireland...). Simple word matching, no AI. Very visual, and for the AI hardware group it shows the "Taiwan dependence".
- **Number changes:** decision 001 already notes that "$5 million → $500 million" is invisible today. Flag big number changes in "unchanged" paragraphs.
- **Downloadable data (CSV) and a small public JSON file** per topic, for students and researchers. Gets citations and contacts.

### D. Help my job search directly
- **Ireland angle:** many companies we cover have large Irish operations (Intel in Leixlip, Analog Devices in Limerick, Apple in Cork, Pfizer, Johnson & Johnson, Accenture, Eaton...). A page or post "What the companies that employ Ireland's tech and pharma workers worry about" speaks to Irish recruiters and to the local press.
- **A short research note** (2–3 pages, PDF + LinkedIn article): "AI hardware supply chain risks in 10-K filings". Good for a master's application and for contacts at universities.
- **Visitor numbers:** a free, privacy-friendly analytics tool (Vercel Web Analytics has a free Hobby tier) gives me a real number to show ("X visitors in month 1"). Ask first.
- **Engineering signals:** tests, the nightly GitHub Action with a public "last updated" badge, Langfuse monitoring (already planned).

### E. LIVE data and market prices (added later the same day, after the owner asked)

**E1. "Risk events: live" from 8-K filings (Claude's top pick in this section).**
- **What an 8-K is:** a short report a US public company must file within **4 business days** of an important event. The 10-K says *"this could happen"*; the 8-K says *"this happened"*.
- **The risk-related 8-K items** (the item number is in the filing data, so **no AI is needed** to know the type):

  | Item | Event | In plain words |
  |---|---|---|
  | 1.05 | Material cybersecurity incident (required since December 2023) | "We were hacked, and it matters" |
  | 2.06 | Material impairment | "Something we own is suddenly worth much less" |
  | 4.01 | Change of auditor | "Our accountant left or was replaced" |
  | 4.02 | Non-reliance on past financial statements | "Don't trust numbers we published before" |
  | 1.03 | Bankruptcy or receivership | "We can't pay our debts" |
  | 2.05 | Costs of exit or disposal (restructuring, layoffs) | "We are closing or cutting something" |

- **Where the data comes from [EXTERNAL]:** SEC EDGAR, the same free source and rules we use (name + email, under 10 requests per second). Each company's filing list (`data.sec.gov/submissions/CIK….json`) already includes the 8-K item numbers.
- **How "live" it is:** a GitHub Action can check every hour (free for public repositories). So the site is **near-live, about 1 hour behind the SEC**, not to the second. Honest and good enough for this kind of news.
- **What the visitor sees:** a feed on Home ("3 hours ago: Company X reported a cybersecurity incident (8-K, Item 1.05). Source ↗"), and on each company page a timeline of its risk events.
- **The unique part: "they warned us."** Each event is linked to the same company's 10-K risk factors: *"In its last 10-K, Company X wrote 4 paragraphs about cyberattacks. 5 months later it reported one."* This connects **what companies admit** with **what actually happens**. Nobody else shows this in plain words.
- **Careful with:** (1) since 2024 the SEC asks companies to report cyber incidents that are *not* (yet) material under Item 8.01 instead, so the feed should say "material incident" only for 1.05; (2) one 8-K can be amended later (8-K/A); (3) "warned us" must be shown as a fact ("it had written about X"), not as a claim that the 10-K predicted the event.
- **Effort:** M (1-2 free days for the first version). **Cost:** €0. **Ask first:** nothing new; uses the existing SEC identity.
- **For my portfolio:** a real event-driven pipeline (polling, deduplication, "what is new since the last check"), not only a yearly batch.

**E2. Share prices: an "event study", not a live ticker.**
- **Why not live prices:** our risk data changes once a year, so a price moving every second adds noise, not meaning. And many free price services limit requests and **do not allow showing their data on a public website** on the free plan: read the terms before choosing one.
- **What instead:** the **event study**, a classic method in financial economics. Did the share price move in the few days around (a) the 10-K that added a new risk, or (b) a risk event 8-K (E1)? It compares the stock with the market on the same days ("abnormal return"), using **daily closing prices only**.
- **Why it is valuable:** it plays to my economics background, and the result is interesting either way ("markets ignore new risk paragraphs" is a finding too).
- **Careful with:** this must never look like a buy/sell signal. Show averages across many companies, not tips about one stock.
- **Effort:** M-L. **Cost:** €0 if a price source with suitable terms exists. **Ask first:** the price source (account / terms).
- **When:** after the S&P 500 (needs many events to say anything) and after E1.

## What I would NOT build (and why)

- **"Buy/sell" signals or risk scores per stock:** they would look like investment advice and would mean inventing numbers. The site shows what companies *say*, with proof.
- **A live chatbot that calls the LLM per visitor:** the free quota (500 requests/day) would run out with a few visitors, and it could be abused. Idea #1 (search by meaning in the browser) gives most of the value at €0.
- **User accounts and logins:** more security work, more personal data to protect. The browser's own storage is enough for "My companies".

## Suggested order

1. Finish the S&P 500 path's stage 1 (decision 004) → **AI hardware page** (#3) + **share cards** (#5).
2. **Methodology with accuracy** (#4), together with the gold set (Week 4 plan).
3. **My companies** (#2) after the website queries are fixed (decision 004, stage 2).
4. **Search by meaning** (#1): the "wow" demo for LinkedIn and interviews.
5. Then pick from B–E, one idea per growth release. **E1 (live 8-K risk events) is a strong candidate to move up**: it is cheap, live and unique. E2 (event study with prices) comes after the S&P 500.
