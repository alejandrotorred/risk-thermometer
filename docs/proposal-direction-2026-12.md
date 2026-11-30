# Proposal: product direction for December 2026

Written 2026-11-30, after the owner said: "the site shows I can build, but I don't feel ordinary
people would need it." No code changed. This is a proposal; the owner decides.

## The short answer

Don't change the data. Change **who the site is for and what question it answers first**.

Most of the "live" ideas the owner asked about **already exist** in the repo, but they are hidden
inside company pages:

| Idea | Already built | Where |
|---|---|---|
| Live 8-K feed | Yes: hourly + daily, all US companies | `pipeline/events_live.py`, `events_daily.py` |
| "Did they warn us?" | Yes: an AI agent reads each risk 8-K of our companies and answers yes / partly / no with exact quotes | `pipeline/event_reader.py`, company timeline |
| Plain summary of a company | Yes: one "In short" line per top risk, EN + ES | `pipeline/risk_summary.py`, risk card |
| Portfolio check | Yes: holdings stay in the browser | `/portfolio` |
| 10-Q and 8-K timeline | Yes: 10-K, 10-Q, 8-K since 2023 | `pipeline/timeline.py`, company page |

So the gap is not features. The gap is that a first-time visitor sees "laws 36/58" and does not
know **why that matters to them**. The fix is a clear first user with a clear question.

---

## 1. Who is the first user?

| Option | Their question | Need is real and frequent? | Fits our data? | Advice risk | Crowded? |
|---|---|---|---|---|---|
| **Owns a few shares** | "Is my company in trouble?" | Medium. They really want prices and "buy or sell". | Partly: 58 companies only | **High**: easy to read as advice | Very (Yahoo, Seeking Alpha, brokers' apps) |
| **Job seeker preparing an interview** | "What worries Intel / Pfizer / Analog Devices right now? What should I ask?" | **High**: every interview, every applicant | **Yes**: the 10-K is the company's own list of worries | **None**: it is career research | **Almost empty** |
| Student or journalist | "Which risks are rising across companies?" | Low and irregular | Yes | Low | Small market, served by AlphaSense in universities |

**Pick: the job seeker.**

- The need is concrete: "I have an interview on Thursday." Glassdoor tells you about salaries and
  culture; nothing free tells you, in plain words, **what the company itself says could go wrong**.
  That is exactly the material for the classic question "Do you have any questions for us?"
- Our list is full of big employers in Ireland: Intel (Leixlip), Apple (Cork), Analog Devices
  (Limerick), Google, Meta, Microsoft, Salesforce, Pfizer, J&J, Abbott, Eli Lilly, Mastercard,
  Accenture, Amazon. That is a real local audience.
- No investment-advice problem at all. It fits the "plain language for everyone" rule.
- It is the owner's own situation. The LinkedIn story writes itself: "I built the tool I needed
  for my own interviews." Recruiters (who read LinkedIn) see a product with a clear user.
- Experts lose nothing: the methodology, trends and data stay where they are.

Shareholders still come and still use `/portfolio`; they are just not the headline.

---

## 2. Can a "live" layer run on free SEC data at €0?

**Yes, and it already runs.** Facts:

- **Freshness.** An 8-K must be filed within **4 business days** of the event (Item 1.05
  cybersecurity: 4 business days after the company decides the attack is material). The SEC
  "latest filings" feed shows a filing within seconds; the daily index is about one working day
  behind. Our hourly job uses the first, the daily job re-checks with the second.
- **10-Q.** Filed every quarter (40–45 days after the quarter ends). Its Item 1A only has to list
  **material changes** to the 10-K risk factors, so many 10-Qs just say "no material changes".
  When there is a change, it is the freshest official risk text we can get between two 10-Ks.
- **SEC rules.** Identify with name + email in the User-Agent, stay under 10 requests per second
  ([SEC: Accessing EDGAR data](https://www.sec.gov/os/accessing-edgar-data)). edgartools does both;
  `timeline.py` uses 5 per second. Already compliant.
- **Volume measured.** All US companies: 81 risk 8-Ks in 5 working days (9–24 a day), out of
  ~400–600 8-Ks a day. For our 58 companies it is a few per week.

**What is missing (small):**
- `events.py` leaves out **5.02 executive changes** and **1.01 / 2.01 deals** on purpose (5.02 is
  ~1 in 4 of all 8-Ks, mostly routine). For our 58 companies only, they are worth showing: a new
  CEO or a big acquisition is exactly what a job candidate should know. The timeline already
  groups them (`web/lib/timeline.ts`: "leaders", "deals"); they just don't get an AI reading.
- **10-Q risk changes** are listed in the timeline but not compared. Reuse `compare.py` (local
  embeddings, free) on the 10-Q Item 1A vs the latest 10-K; send only changed paragraphs to the LLM.

**Gemini free quota for a daily run (per model, per day):**

| Step | Model | Calls a day | Free limit |
|---|---|---|---|
| 8-K reader, today | `gemini-3.1-flash-lite` (shared) | up to 8 × ~4.3 steps ≈ 35 | ~500, shared with report, summaries, Analyst (worst case ~443 measured) |
| + 5.02 / 1.01 / 2.01 for our 58 | same | +2–3 8-Ks ≈ +10–15 | tight: see risk below |
| 10-Q risk changes | `gemini-3.5-flash-lite` (labelling) | 0 most days; peak season ~10–20 batched calls | 500, used only on 10-K nights |

Fits at €0. The one real risk is the shared `3.1-flash-lite` quota: put the new 8-K types on a
separate small cap (for example 3 a night) and run `free-tier-guardian` before adding the step.

---

## 3. "Did they warn us?"

**Possible, and built** (`event_reader.py`, decision 012). For each risk 8-K, an agent searches the
company's last 10-K **before** the event with the same local embeddings, picks the matching
paragraph, and answers yes / partly / no. Code checks that every quote is real text, the paragraph
id came from a search, and every number appears in the source. The auditor (`ai_audit.py`)
re-checks a sample with a stronger model each night.

Topic labels are not even needed for the match: the search is by meaning. Labels help for the
headline ("a cyberattack, a risk they listed under Cybersecurity").

**What is weak:**
- It is **buried** in the company timeline. A visitor must pick a dot to see it.
- No public score yet. The gold set is labelled by Claude, not a human, so we must not call
  anything "accuracy" (memory: gold-set-status). "Checked by a second AI: X ok, Y doubtful" is honest.
- "Warned" is an easy yes: most 10-Ks mention cyberattacks in general. The interesting cases are
  **"partly"** and **"no"**. Show those first.

**Proposal:** a page `/warned` (EN) / `/advirtieron` (ES): a dated list, newest first. Each row:
event in plain words → the earlier 10-K quote → yes / partly / no → link to both filings.
Zero new AI: it shows rows that already exist.

---

## 4. "Company in 60 seconds"

**Possible from existing data, almost no new AI.** One screen per company, built for the job seeker:

1. **What they do** (one line; from the 10-K, code or one cached AI line).
2. **Their 3 biggest risks**: the existing "In short" lines.
3. **What's new this year**: new or rewritten paragraphs vs last year (already counted).
4. **What happened lately**: last 8-Ks in plain words, incl. "did they warn?" (already stored).
5. **Questions you could ask in an interview**: 3 questions, one per risk ("Your report says
   export rules could cut sales to China. How does that affect my team?").

Only item 5 is new AI: one call per company, only when its risks change, with the same checks as
`risk_summary.py` (each question must name a risk we sent; no numbers that are not in the source).
58 companies once, then a few a month. Cheap.

Printable, shareable link: `/company/INTC/brief`. This is the page the LinkedIn post points to.

---

## 5. Ideas to avoid

- **Stock prices and charts.** Licensing: free price data mostly forbids public display, and
  widgets add trackers (we promise "no cookies"). It also pulls the site toward trading.
- **Buy / sell signals, "risk scores" for stocks.** Sounds like investment advice. The owner is
  not licensed; MiFID / Central Bank of Ireland rules make this a real problem, not a style choice.
- **General news feeds.** News APIs are paid or restrict reuse; the space is crowded (Google News,
  Yahoo, brokers); and summarising other people's articles raises copyright questions. Our edge is
  the **company's own official words**, which are public and free.
- **More companies before a clear user.** Scale without a clear question just makes a bigger
  thing nobody needs.

---

## 6. Competitors

| Tool | What it does | Price | How we differ |
|---|---|---|---|
| [Quiver Quant risk factors](https://www.quiverquant.com/riskfactors/CAH) | Highlights changes in new 10-Ks, per ticker | Free page, paid extras | Trader audience, no plain-language reading, no 8-K link |
| SEC EDGAR full-text search + RSS | Raw filings and alerts | Free | Raw legal text, no explanation |
| BamSEC / AlphaSense, Intelligize, Knowledge Mosaic, inFilings | Redlines of 10-K / 8-K, alerts, AI search | Paid, professional (hundreds to thousands €/year) | For analysts and lawyers |
| Hudson Labs, DocDelta, Newsquawk | AI filing alerts and risk highlights | Paid | For investors and traders |
| Apify actors (EDGAR diff, 8-K monitor) | Scrapers you run yourself | Pay per use | Tools for developers, not a page to read |
| Glassdoor, LinkedIn company pages | Culture, salaries, posts | Free | Nothing about the company's own risks |

**Our position:** the only free tool that explains **in plain English and Spanish** what a big
company officially says could go wrong, what changed this year, and whether it warned about what
just happened. Nobody targets job seekers with filings.

---

## Recommendation

**Main user:** a job seeker (and anyone curious about an employer) who wants to understand a
company before an interview. Headline idea for the home page: *"Interview coming up? See what the
company itself says could go wrong."* (goes through `/criterio` and `bilingual-copy-checker` before use).

**Features, in order:**

| # | Feature | New AI? | Effort |
|---|---|---|---|
| 1 | **"Company in 60 seconds"** page (`/company/[ticker]/brief`) with 3 interview questions, linked from the home search and every company page | 1 call per company, cached | ~1 free day (page + copy) + 2 mornings (question step + tests) |
| 2 | **"Did they warn us?"** list page from existing readings, "partly"/"no" first, honest second-AI check line | None | ~1 free day |
| 3 | **Add 5.02 executive changes and 1.01 / 2.01 deals** for our 58 companies to the reader, with its own small nightly cap | Yes, capped | ~1 free day + guardian check |

About **two weeks** at the owner's pace (2 free days + 1 hour on work mornings). 10-Q risk
changes come after, only if the first three get used.

**How to know it works (cheap):** ask 5 people who are job hunting (friends, a careers group) to
use the brief before a real interview; one question afterwards: "did it help?" No tracking tools.

**Risks:**
- **Quota:** the 3.1-flash-lite model is shared and near its limit on busy days. Cap new steps;
  run `free-tier-guardian` first.
- **Coverage:** 58 companies. A job seeker whose employer is missing leaves. Show "not covered
  yet" honestly; later scaling (MASTER_PLAN item 1) has a clear reason.
- **Trust:** AI questions could sound generic or wrong. Same checks as "In short", plus the auditor.
- **Not advice, but say so:** one line on each brief: "Based on the company's own filings. Not
  investment or career advice."
- **Scope:** the home page was just rebuilt (v3). Change the headline and add one link; don't
  rebuild it again.

---

## /criterio review of this recommendation (2026-11-30)

**5 seconds:** partly. The headline is clear to someone with an interview this week: what it is,
what they gain, and what to do (if a company search box sits next to it). For everyone else it
says "not for you", and the v3 home page that just went live works for everyone. Don't swap it yet.

**Changes, by impact:**

1. **Don't build a second company page. Put the brief at the top of the existing company page.**
   Why: two pages per company split the visitors and double the upkeep. The NVDA review already
   found the company page opens with paragraph counts instead of the point. The brief solves that
   problem. Keep `/company/INTC#brief` as the link people share and print.
2. **Drop feature 3 (executive changes and deals) for now.** Why: no visitor is asking for it yet,
   and it uses the AI quota that is closest to its limit. Bring it back only if people who used
   the brief ask "what changed lately?".
3. **Feature 2 becomes a block, not a page.** "Did they warn us?" goes in the brief's
   "What happened lately" part (the newest 1–2 readings). A separate `/warned` list is fine later,
   for LinkedIn and the live feel. It is not what a job seeker opens first. The proposal itself
   says "more pages: not recommended".
4. **Home: one line under the search, not a new headline.** Proposed text:
   *"Interview coming up? Read what the company itself says could go wrong."* (link → search).
   Change the main headline only after the 5-person test says the brief helps.
5. **Fix the summaries before building on them.** The brief stands on the "In short" lines. On
   NVDA, two of them say almost the same thing, and two quotes don't match their summary (AI, Laws).
   If the first thing a candidate reads is repeated or off, trust is gone. Have the AI quality
   auditor (`pipeline/ai_audit.py`) look at these cases first, then build the brief.

**Data that doesn't match (seen, not verified):** the NVDA "In short" overlap and quote mismatches
above. They are still open from the earlier review.

**Resulting order:** (0) fix the summaries → (1) brief at the top of the company page, with 3
interview questions and the latest "did they warn?" → (2) one line on home → test with 5 job
seekers → only then: the `/warned` list, the home headline, and executive changes and deals.
Any proposed text goes through `bilingual-copy-checker`, and the questions step through
`free-tier-guardian` first.

---

## Owner decision (2026-11-30, after talking it through)

- **No change of audience.** The site stays "what big US-listed companies admit could go wrong,
  in plain words", for everyone. Job interviews are **one example of use**, not the new identity.
  Reason (owner): SEC data only covers US-listed companies; Lidl, Aldi, Dunnes are private and have
  no public risk report, and many Irish employers file elsewhere. A "job search tool" would promise
  what the data cannot give.
- **No paying for now.** Paid Gemini for the S&P 500 backfill was estimated at ~€15–40 one time
  (82,000 paragraphs, 3.1-flash-lite at $0.25 / $1.50 per million tokens; half in batch mode).
  Using the Claude chat as the labeller was rejected: too much text for the plan's limits, labels
  from two different models would be mixed, and Claude already made the gold set.
- **Plan, in order (all €0):**

| # | What | Why | Rough time |
|---|---|---|---|
| 1 | Fix the "In short" lines for **all** companies: repeated lines, and quotes that don't match their line | The brief stands on them | In progress in another session (uncommitted changes to `risk_summary.py`, `ai_audit.py`, `RiskSnapshot.tsx`: each line now records its source paragraph, plus a code check for repeated lines) |
| 2 | "Company in 60 seconds" brief at the **top of the company page** (`#brief`): top 3 risks, what changed this year, what happened lately + "did they warn?", 3 questions to ask in an interview | The visible new value | 1 free day + 2 mornings |
| 3 | One line under the home search | People find the brief | 1 morning |
| 4 | Test **label copying by similarity**: a new paragraph that is very close (embeddings) to an already labelled one gets its labels for free; only the rest goes to Gemini. Compare with Gemini's 80% self-agreement baseline | Fewer AI calls; makes growth to 500 companies faster at €0 (and would make a paid backfill ~€4–5 if ever needed) | ½ free day |
| 5 | Grow gradually: 58 → 100 → 200 → 500 with the nightly job | More coverage, free | Automatic, weeks |

Not doing: change of audience, paying, stock prices, news feeds, buy/sell signals.

### Step 4 result (2026-11-30): label copying does not pass the bar

`eval/label_copy_test.py` (no AI calls): each of the 58 companies in turn plays a "new" company
and its 4,653 labelled paragraphs may copy topics only from the other 57. A paragraph copies the
topics of its closest labelled paragraph (meaning vectors) when similarity is above a threshold.

| Similarity ≥ | Paragraphs that could copy | Exactly the same topics as Gemini | At least one shared |
|---|---|---|---|
| 0.85 | 22.7% | 42% | 97% |
| 0.90 | 5.3% | 44% | 97% |
| 0.94 | 1.3% | 50% | 100% |
| 0.98 | 0.4% | 58% | 100% |

The bar is Gemini against itself: **80%** exactly the same. Copying never gets there, and where it
gets closer it would save almost no calls. A vote of the 3 or 5 closest paragraphs was worse.
Why: a sentence that reads the same at two companies is often labelled with different topics,
because the labels depend on details the vector does not weigh (and Gemini itself varies).

**Decision:** keep one AI call per new or rewritten paragraph. Growth to more companies stays
limited by the free 500 labels a day (about 100 new 10-Ks a month), so it is slow but free.
**Useful by-product:** a close neighbour shares at least one topic ~97% of the time, so it can be
a free check: a new label set that shares *nothing* with a near twin (≥ 0.90) is worth an audit.

## Is it useful? And how to show it

The owner's honest doubt: "I'm not sure how useful this is." Notes for every next session:

1. **The site's first job is to get the owner hired, and it already does that job.** Employers
   hiring for AI / automation roles want one skill above all: *turn long, dull documents into
   short, checked, plain answers, automatically and cheaply.* That is exactly what this site does
   with legal filings. The same system works for contracts, policies, tenders, compliance or
   support tickets. **Show the skill, not just the topic.**
2. **Usefulness to the public is measured, not guessed.** After the brief ships: ask 5 people
   (anyone: friends, a careers group, a colleague with a few shares) to read one company brief.
   One question: "Did you learn something you didn't know?" Write the answers down. Even 3 of 5
   is a real result to talk about in interviews.
3. **How to present it (the "pitch"):**
   - One line: *"An AI system that reads what 58 big US companies officially admit could go
     wrong, checks its own answers, and explains it in plain English and Spanish, every day, at €0."*
   - Numbers that impress engineers: paragraphs read, share of AI calls saved by comparing first
     (~79% need no LLM), every AI quote checked by code, a second AI that audits the first,
     nightly automation, €0 running cost. After step 4: "cut AI calls by X% with no loss in quality".
   - A 60-second screen video of the brief for one well-known company (Nvidia, Apple, Intel).
   - A short case study page / README section: problem → how it works → what it costs → limits.
4. **LinkedIn: wait.** Posts #1 and #2 got little engagement, so posts are paused. The next post
   should show the brief (step 2) with the video, written in the owner's honest voice, e.g.
   *"I'm looking for my first job in AI in Ireland. To prepare interviews I wanted to know what a
   company worries about. Its annual report says it, in 40 pages of legal text. So I built this."*
   This is true today; it promises no result. Preview first, as always.

**Rule for future sessions:** when you find a change that makes the site more useful or more
focused, add it here and tell the owner.
