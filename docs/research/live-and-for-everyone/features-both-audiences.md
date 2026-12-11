# Features that serve everyday people AND experts (Risk Thermometer)

Scope: concrete feature designs for a free, €0, one-person risk-disclosure site. It covers 100 large US companies with 10-K Item 1A paragraphs for 2 fiscal years, 17 topics, countries, semantic search, a daily risk 8-K feed for all US companies, alerts, an AI analyst and a monthly report. There is special depth on "Which risks affect me?" and on event studies. Nothing here is a buy/sell signal.

Effort scale used below: S = 1 day or less, M = 2–4 days, L = 1–2 weeks (for one person).

---

## 1. "Which risks affect me?": inputs, mappings, outputs, pitfalls

### Takeaway
Job-risk calculators show the pattern works: one input (a job title) leads to one clear score and a shareable result page. The free data to map a job to industries exists (the BLS National Employment Matrix, NAICS-coded). The safest design for us is "topics companies like yours worry about", not "your personal risk score". Keep it to 1–3 inputs: job or industry, companies you use or work for, and "I own an S&P 500 fund". Report how often topics are mentioned, not probabilities.

### Cited Findings
- "Will Robots Take My Job?" (2017, Dimitar Raykov and Mubashar Iqbal) takes one input (an occupation) and shows an "Automation Risk Level". It uses the Oxford Martin study, which scored about 700 occupations from 0 to 1, and its data is US-only. It got wide press coverage ([TNW](https://thenextweb.com/news/automation-robots-lose-job), [Fortune](https://fortune.com/2017/06/04/robot-job-risk-website/), [Yahoo Finance](https://finance.yahoo.com/news/robot-replace-website-tells-185634388.html)).
- Omni Calculator's AI Job Risk Calculator is mainly based on O*NET occupation data plus outside research on AI exposure ([Omni](https://www.omnicalculator.com/other/ai-job-risk)).
- EPFL's 2022 Science Robotics automation-risk index covers about 1,000 occupations. It also suggests "alternative" occupations that cut risk with the least retraining, so it gives the user a next step, not only a score ([EPFL news](https://actu.epfl.ch/news/how-to-compete-with-robots)).
- Andrej Karpathy's US Job Market Visualizer scores 342 BLS Occupational Outlook Handbook occupations for AI exposure. It went viral and he took it down within hours "amid widespread sensationalism", though the site is still accessible. This is a warning about how scary scores spread ([karpathy.ai/jobs](https://karpathy.ai/jobs/), [Analytics India Mag](https://analyticsindiamag.com/ai-news/andrej-karpathy-maps-ai-exposure-of-342-jobs-in-viral-weekend-project), [CSEP evaluation](https://csep.org/blog/which-jobs-are-at-risk-from-ai-evaluating-karpathys-exposure-dashboard/)).
- Other "check your occupation" tools: the Washington Post's searchable charts, a UK dashboard built on the Eloundou et al. "beta" exposure measure, and an Australian map scoring jobs 1–9 ([UK dashboard](https://emily-coding.github.io/uk-ai-job-vulnerability/), [CFOtech AU](https://cfotech.com.au/story/australia-map-shows-ai-risk-for-clerks-telemarketers), [Pew chart](https://www.pewresearch.org/chart/from-medical-assistants-to-financial-managers-people-in-many-occupations-are-exposed-to-ai/)). The maker of one tool says it measures the implied odds of AI *replacing tasks*, not the odds that a job disappears. Tools need this kind of scope note ([AI Job Odds tool](https://aharris-jpg.github.io/ai-job-odds-tool)).
- BLS National Employment Matrix: about 300 detailed industries × about 800 detailed occupations, coded to 2022 NAICS. It has an interactive "occupations in an industry" view and an "industries for an occupation" view, plus a downloadable XLSX of the full matrix. It is built from the OEWS, CES and CPS surveys ([BLS matrix by industry](https://www.bls.gov/emp/tables/industry-occupation-matrix-industry.htm), [by occupation](https://www.bls.gov/emp/tables/industry-occupation-matrix-occupation.htm), [data overview](https://www.bls.gov/emp/documentation/data-overview.htm)). BLS also publishes crosswalks between classification systems ([BLS crosswalks](https://www.bls.gov/emp/documentation/crosswalks.htm)).
- The S&P 500 / SPY is weighted by float-adjusted market capitalisation and holds about 504 positions. State Street publishes fund data on its SPY page ([SSGA SPY](https://www.ssga.com/us/en/individual/etfs/spdr-sp-500-etf-trust-spy)). An old R package points to a downloadable "SPY_All_Holdings.xls" file, but that link is unverified and may have moved ([rdrr.io getHoldings.SPDR](https://rdrr.io/rforge/qmao/src/R/getHoldings.SPDR.R)).
- Shareable results: Spotify Wrapped share cards are static images that summarise a person's data, sized for Instagram, TikTok and Snapchat, and built from a fixed template so friends "know where to look" ([Spotify Engineering](https://engineering.atspotify.com/2022/3/jordan-loeser-web-engineer), [uxdesign.cc](https://uxdesign.cc/why-is-spotify-wrapped-so-popular-5c503e79a3ee)). People share because the card is about *them* (identity) and gives a label ("listening personality") that lets them belong and stand out at the same time ([Fast Company](https://www.fastcompany.com/91453511/spotify-wrapped-genius-marketing), [Fortune](https://fortune.com/2025/12/03/why-spotify-wrapped-marketing-genius-individuality-uniqueness-belonging-psychology/)). Spotify's marketing lead says it works like a quiz that invites people to "react, guess, argue" ([ADMA](https://adma.com.au/resources/personal-shareable-no-strings-attached-the-winning-formula-behind-spotify-wrapped)).
- Risk-communication research: icon arrays help people with low numeracy understand risks. But showing the same risk with an array of 1,000 icons instead of 100 made risks look more serious ([Galesic, Garcia-Retamero & Gigerenzer 2009](https://pure.mpg.de/pubman/item/item_2099767_5/component/file_2562291/MG_Using_2009.pdf)). Randomly scattered icons (instead of grouped icons) made people perceive higher loss probabilities ([JDM 2022](https://dlab.sauder.ubc.ca/sjdm/journal/21/210615/jdm210615.html)). Some research disputes whether natural frequencies alone help lay audiences (Pighin et al. 2016, cited in [Springer](https://link.springer.com/article/10.1007/s00426-018-1041-4)). So framing choices change how scary a number feels.

### Inferences
**Feature 1A: "Risks around my job" (1 input)** — audience: everyday people; effort M.
- Visitor: types a job (autocomplete over BLS occupation titles) OR picks an industry.
- Mapping: occupation → top NAICS industries by employment share (BLS matrix XLSX, one-off download, stored as a static JSON) → our sectors (a hand-made NAICS-2-digit → our ~11 sectors table) → topic shares across the companies in those sectors.
- Output: "People in your job mostly work in Hospitals and Retail. Companies in those sectors talk most about: 1) workers and talent, 2) laws and lawsuits, 3) cyberattacks." Each item gets a 1-sentence plain explanation, one real quoted sentence from a 10-K, and a link to the topic page. Expert layer: the weights, the sector mix and the number of paragraphs behind each topic.
- Honest framing: "what companies in your area write about", never "your risk is 73%". No probabilities, no 0–100 score (Karpathy's takedown shows how scores turn into sensational headlines).

**Feature 1B: "Companies in my life" (pick 1–5 logos)** — audience: everyone; effort S–M.
- Visitor taps logos of companies they use or work for (Apple, Netflix, Walmart...), limited to our 100.
- Output: a merged "your top 3 risks" list, where each topic is "mentioned by 4 of your 5 companies", plus "what changed this year" (new paragraphs) and any recent risk 8-Ks for those companies from the feed. A natural hook into alerts: "Follow these 5".
- Uses existing data only (topics per company, new/changed flags, 8-K feed).

**Feature 1C: "I own an S&P 500 fund"** — audience: everyday savers + experts; effort M.
- One checkbox, or a choice of S&P 500 / Nasdaq-100 / "a tech fund".
- Output: a weighted topic mix, weighting each company's topic share by its index weight, and showing the % of index weight covered by our 100 companies (likely a large share, since we cover the biggest names; verify). Expert layer: equal-weighted vs cap-weighted toggle, and a table of the weights used and the date.
- Data: index weights from the State Street holdings file (link to verify), refreshed monthly by GitHub Actions. If the download is fragile, approximate the weights with market cap from a free price source and shares outstanding from SEC XBRL `dei:EntityCommonStockSharesOutstanding` (inference: needs checking).
- Must say: "This shows what the companies in your fund disclose. It is not advice and does not predict returns."

**Feature 1D: "Where I live" (country)** — audience: everyday people outside the US (the owner is in Ireland); effort S.
- Pick a country → "N of 100 big US companies mention your country in their risk sections, mostly about: tariffs, tax, supply chain", with example sentences. Uses the existing countries page data.

**Shared result card (all of 1A–1D)** — effort S–M.
- A fixed-template OG image (Next.js `ImageResponse` / `@vercel/og`, free on Vercel, inference) with "My top 3 risk topics" and a playful label (e.g. "Supply-chain watcher") to copy the identity-label mechanism from Wrapped. Use a stable URL with no personal data in the query string (only topic or company ids), so the privacy rules are respected.

**Pitfalls to design against:**
- False precision: show ranks and "mentioned by X of Y", not decimals.
- Scaring people: put calm context next to each risk ("almost every company lists this; it is standard"). That links to boilerplate detection in section 3.
- Ecological fallacy: sector-level talk is not *your* employer. Say so in one line.
- Coverage: only 100 companies. Show "based on N companies" on every result.

### Gaps
- I did not verify the current SPY holdings download URL or its terms of use.
- I found no source describing how 16Personalities designs its share output, and no engagement numbers for job-risk calculators.
- I did not confirm the exact share of S&P 500 weight covered by our 100 companies.
- I found no source testing "sector-level topic lists" as a personal-risk device. The framing advice above is my inference from the risk-communication research.

---

## 2. Features for everyday people

### Takeaway
The strongest proven patterns are: "guess first, then reveal" (NYT You Draw It), a calm two-level Simple/Expert design (NN/g: no more than two levels), and visuals for numbers (icon arrays, with care in framing). Engagement mechanics like quizzes and daily games work for news outlets, but NYT says it cannot link them directly to subscriptions.

### Cited Findings
- The NYT "You Draw It" series asks readers to draw how they think a data trend looks, then shows the real data and how their guess compares with other users ([blog summary](https://notawfulandboring.blogspot.com/2017/04/nyts-you-draw-it-series.html?m=0), [TDWI](https://tdwi.org/articles/2017/01/18/data-visualization-games.aspx)).
- NYT's interactive news team builds tools for loyalty. An interactive umpire game was among the most-read pieces on the site, but the team said it had no internal metrics linking interactives to subscriptions ([Digiday](https://digiday.com/media/new-york-times-enlisting-interactive-news-desk-subscription-drive)). I found no engagement figures specific to You Draw It.
- NN/g on progressive disclosure: show the few most important options first and move advanced ones to a secondary screen. This improves learnability, efficiency and error rates, and novices do not form overly limited mental models. Use **two levels**: designs with more than two levels usually have low usability. Label the link to the second level clearly. Choose first-screen items with usage data and usability tests ([NN/g article](https://www.nngroup.com/articles/progressive-disclosure/)).
- NN/g: the mere fact that something is on the first screen tells users it is important ([NN/g](https://www.nngroup.com/articles/progressive-disclosure/)).
- NN/g separates *staged* disclosure (a wizard everyone goes through step by step) from *progressive* disclosure (most people never need layer 2) ([NN/g](https://www.nngroup.com/articles/progressive-disclosure/)).
- Icon arrays help low-numeracy readers, but array size and layout change how risky things feel ([Galesic et al. 2009](https://pure.mpg.de/pubman/item/item_2099767_5/component/file_2562291/MG_Using_2009.pdf), [JDM 2022](https://dlab.sauder.ubc.ca/sjdm/journal/21/210615/jdm210615.html)).
- Investor.gov already has a plain-language bulletin "How to read an 8-K". It is a model for, and could be linked from, our 8-K item explainers ([Investor.gov](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/how-read-8)).

### Inferences
**Feature 2A: "Guess first" cards** — audience: everyday people (experts enjoy them too); effort S per card.
- "How many of the 100 biggest US companies mention AI as a risk? Drag the slider." Then reveal the real number, last year's number and the average guess (anonymous counts stored in Supabase).
- Can sit on topic pages and on the homepage and rotate daily. Uses only existing aggregates.

**Feature 2B: Daily question + streak** — everyday people; effort M.
- One question a day built from yesterday's 8-K feed or from new paragraphs ("Which company filed a cyber-incident 8-K yesterday?" or "Which topic grew most this year?"). The streak is kept in localStorage (no account), with an optional email digest that reuses alerts. A modest version only: NYT itself cannot prove it drives subscriptions.

**Feature 2C: "Compare with things you know"** — everyday people; effort S.
- Turn word counts into familiar units: "Apple's risk section is about N words = about X minutes of reading" (minutes are safer than book-chapter comparisons, which need a sourced word count). Use "the longest and shortest of the 100" as the anchors. Pure computation over our text.

**Feature 2D: Simple / Expert toggle done right** — both audiences; effort M (site-wide).
- Two levels only (NN/g). The Simple view is the default: plain sentence, one number, icon or bar. The Expert view (remembered in localStorage) adds counts, paragraph IDs, sentence diffs, CSV links and method notes.
- Label the switch clearly ("Show the data behind this"). Avoid a third "researcher" level.

**Feature 2E: Plain-language glossary + "what this 8-K item means"** — everyday people; effort S.
- One card per 8-K item (1.05, 4.02, 1.03, 4.01, 3.01, 2.06, 5.02) and per topic: what it is, why it matters, how often it happens (our own counts) and what usually follows (link to the event-study page, section 3). Hover tooltips everywhere.

**Feature 2F: Stories from data** — everyday people; effort M per story.
- The monthly AI report could grow into short scrollytelling stories ("The year AI moved from opportunity to risk"), fully cited to paragraphs. Uses existing data plus the LLM, which must cite the paragraph IDs it uses.

### Gaps
- I found no published engagement numbers for "You Draw It" or for daily-question streak mechanics on finance or education sites.
- I found no study testing Simple/Expert toggles specifically (NN/g covers progressive disclosure in general).
- I did not source a reliable word count for a Harry Potter chapter, so I suggest reading-time comparisons instead.

---

## 3. Features for experts (data access, diffs, boilerplate, event studies)

### Takeaway
There is strong academic backing that risk-factor text carries information: Campbell et al. 2014, Hope–Hu–Lu 2016 on specificity, and Lazy Prices 2020, where risk-factor *changes* were the most informative. 8-K items come with abnormal volume and volatility (Lerman–Livnat 2010), restatements average about −9% over two days (Palmrose et al. 2004), and a small 2025 preprint finds significant negative returns after Item 1.05 cyber 8-Ks. The key honesty point: Lazy Prices finds **no announcement effect** at the 10-K filing date (prices react later). So an event study around 10-K filings will mostly show "nothing happens that day". That is a finding worth explaining, not hiding. Free price data exists (Tiingo free tier) for 100 tickers.

### Cited Findings
**Evidence that risk text / changes matter**
- Lazy Prices (Cohen, Malloy, Nguyen, *Journal of Finance* 2020; NBER w25084): a portfolio that shorts firms whose reports changed and buys "non-changers" earned up to 188 bp/month of alpha. Changes in the **risk factor section** were the most informative, followed by MD&A. Changes about the CEO/CFO and litigation also predicted returns. There was **no announcement effect**: returns built up later, as news, events and earnings revealed the information. Changes also predict future earnings, profitability, news and bankruptcies. The sample covers 1995–2014 ([NBER](https://www.nber.org/papers/w25084), [NBER Digest](https://www.nber.org/digest/nov18/w25084.shtml), [RePEc JF record](https://econpapers.repec.org/RePEc:bla:jfinan:v:75:y:2020:i:3:p:1371-1415)).
- Campbell, Chen, Dhaliwal, Lu & Steele (*Review of Accounting Studies* 2014): firms facing more risk disclose more risk factors, and the type of risk determines how much text goes to it. The disclosures are reflected in systematic risk, idiosyncratic risk, information asymmetry and firm value, which supports the SEC mandate ([RePEc](https://ideas.repec.org/a/spr/reaccs/v19y2014i1d10.1007_s11142-013-9258-3.html), [Arizona](https://experts.arizona.edu/en/publications/the-information-content-of-mandatory-risk-factor-disclosures-in-c/)).
- Hope, Hu & Lu (*RAST* 2016), "The benefits of specific risk-factor disclosures": a "Specificity" measure built with named-entity recognition (counting specific names of places, companies, competitors and so on) and validated against human raters. The market reaction to the 10-K is positively linked to specificity, analysts assess risk better when disclosures are specific, and firms with high proprietary costs disclose less specifically ([Springer](https://link.springer.com/article/10.1007%2Fs11142-016-9371-1), [Kellogg Insight](https://insight.kellogg.northwestern.edu/article/investors-and-sec-risk-disclosure), [SMU full text](https://ink.library.smu.edu.sg/soa_research/1621)).
- Lerman & Livnat (*RAST* 2010), "The new Form 8-K disclosures": all items (old and new) are associated with abnormal volume and return volatility around the event and the SEC filing dates, and some items show return drift after filing. Good news got larger same-day reactions than bad news. The study covers about 120,000 8-Ks from 2005–2006 ([NYU archive](https://archive.nyu.edu/handle/2451/27579), [PDF](https://archive.nyu.edu/bitstream/2451/27579/2/SSRN-id1126816.pdf)).
- Restatements (Item 4.02): Palmrose, Richardson & Scholz (*JAE* 2004) studied 403 restatements from 1995–1999. The average abnormal return was about −9% over a two-day window, and more negative for fraud, more accounts affected and income-decreasing restatements. The figures come from search excerpts, so check them against the paper ([RePEc](https://ideas.repec.org/a/eee/jaecon/v37y2004i1p59-89.html)).
- Cyber incidents (Item 1.05): Block (arXiv, Dec 2025) studied 54 Item 1.05 8-Ks from 36 companies up to Nov 2025. It found a statistically significant negative short-term reaction (t = −2.41, p ≈ 0.01) over a window from day −1 to day +5, larger drops for small firms (< $2B), and no extra effect for tech firms. It is a single-author preprint with a small sample, so treat it as preliminary ([arXiv 2512.06144](https://arxiv.org/abs/2512.06144)). Broader cyber-news studies report an average −0.89% abnormal return for 2012–2022 incidents (via the same search summary; [MMU paper](https://e-space.mmu.ac.uk/642135/1/s10796-025-10639-6.pdf)).
- CEO departures (Item 5.02): a non-peer-reviewed MarketWise study of S&P 500 CEO transitions reports +2.9% on announcement day when the outgoing CEO fully leaves vs −0.2% when they stay in a role. It uses SPY as the benchmark and windows of [−1,+1], [−1,+5], [−1,+20] and [−1,+60]. It is useful as a *presentation* example, weak as evidence ([MarketWise](https://marketwise.com/research-center/the-ceo-handoff-effect/)).
- Auditor changes (4.01): my search found no market-reaction study (gap).

**How an event study works (for the method page)**
- Steps: define the event window, define the estimation window, choose a normal-return model (usually the market model: regress the stock on the market to get α and β), then compute abnormal return (AR) = actual − predicted. CAR is the sum of the ARs. Estimation windows are often 120 trading days (100–300 for daily data), ending before the event with a gap so leaks do not distort the estimate. The confidence interval is CAR ± z·√Var(CAR), with the variance taken from the estimation-window residuals. MacKinlay (1997) is the standard reference ([Notre Dame lecture notes](https://www3.nd.edu/~nmark/FinancialEconometrics/2022Course/CourseNotes/Prepared_10_04.pdf), [arXiv example](https://arxiv.org/pdf/2307.11571)).

**Data access and tools**
- Our World in Data puts its data, charts and code under CC BY, offers a free Chart Data API and downloads, and keeps its software MIT-licensed on GitHub. Third-party data keeps its original licence ([OWID](https://ourworldindata.org/easier-to-reuse-our-data), [FlowingData on OWID API](https://flowingdata.com/2024/11/21/our-world-api)). OpenSecrets reportedly uses CC BY-NC-SA 3.0 (via a third-party guide; [Bellingcat toolkit](https://bellingcat.gitbook.io/toolkit/more/all-tools/opensecrets)).
- Commercial redline tools: LexisNexis Knowledge Mosaic shows added, removed and revised text for 10-K items and Risk Factors, with Word/PDF export ([LexisNexis PDF](https://www.lexisnexis.com/documents/pdf/20131025034059_large.pdf)). V7 Labs highlights added, removed and modified text with a link back to the source sentence ([V7](https://www.v7labs.com/automations/10k-disclosure-analysis)). edgar.tools has a "risk factors YoY diff" recipe that sorts changes into ADDED / REMOVED / EXPANDED-or-TIGHTENED, checks 10-K/A amendments and uses the S-1 as the baseline for new IPOs ([edgar.tools](https://app.edgar.tools/mcp/recipes/risk_factors_yoy_diff)). Nasdaq Lens does AI risk-factor drafting against market practice ([Nasdaq](https://www.nasdaq.com/solutions/nasdaq-lens/risk-factor-drafting)). These are paid or professional, so a free public redline is a real gap we can fill.
- Free prices: Tiingo has free accounts with an EOD endpoint `/tiingo/daily/{ticker}/prices`. Free limits are listed as about 50 requests/hour and 1,000/day with 1 GB/month (seen on the IEX product page and a third-party README), with no batch downloads. Stooq offers bulk zipped CSV downloads, with an undocumented daily request quota ([Tiingo docs](https://api.tiingo.com/documentation), [Tiingo IEX](https://api.tiingo.com/products/iex-api), [QuantStart on Stooq](https://www.quantstart.com/articles/an-introduction-to-stooq-pricing-data), [Wealth-Lab on Stooq limits](https://www2.wealth-lab.com/WL5Wiki/StooqProvider.ashx)).

### Inferences
**Feature 3A: Public data downloads + tiny read-only API** — experts, recruiters; effort S–M.
- Nightly GitHub Action exports CSV/JSON of companies, paragraphs (id, company, FY, text hash, topics, new/changed flag) and 8-K events to a static `/data/` folder. Optionally add a read-only JSON endpoint from Supabase with a row limit.
- Licence: our own labels and aggregates under CC BY 4.0 (the OWID model). SEC text is public-domain US government data. Add a "cite this dataset" box. The LLM labels must carry a "machine-labelled, not human-verified" flag (see section 4).

**Feature 3B: RSS/Atom feeds + webhooks** — experts; effort S.
- Per company, per topic, per 8-K item: `/feeds/8k/1.05.xml`. Cheap, static, very useful to analysts and journalists. Webhooks are optional later.

**Feature 3C: Sentence-level redline (free)** — both audiences (Simple view: "3 new sentences, 1 removed"); effort M.
- A sentence-level diff of FY-1 vs FY Item 1A per company, with categories ADDED / REMOVED / EXPANDED / TIGHTENED (following the edgar.tools taxonomy). Uses data we already have, and Lazy Prices gives the "why it matters" line: changes in risk factors were the most informative section.

**Feature 3D: Boilerplate vs specific badge** — both; effort M.
- Score each paragraph by (a) specificity: the share of named entities, numbers and dates (Hope–Hu–Lu style; spaCy NER is free) and (b) commonness: max cosine similarity to other companies' paragraphs (we already have embeddings). Badge it "Standard wording (most companies say this)" vs "Specific to this company". This helps the everyday view stay calm (pitfall from section 1) and gives experts a filter.

**Feature 3E: Peer comparison** — experts; effort S–M.
- Pick a company → its topic profile vs sector median, and paragraphs that are "unique among peers" (lowest similarity). Uses existing data.

**Feature 3F: Event-study page ("What happened to the price?")** — both; effort M–L.
- Scope: (i) for each risk 8-K in the feed for our 100 companies (and later more), and (ii) pooled by item type ("all 1.05 filings").
- Method: market model vs SPY, estimation window [−150, −30], event windows [−1,+1] and [−1,+5]; show the CAR with a 95% band.
- Simple view: "On average, stocks of companies that reported a cyber incident fell about X% more than the market in the week after. Based on N filings. The grey band shows where the true average plausibly lies; if it crosses zero, we can't tell it apart from normal noise."
- Expert view: the AR/CAR table, t-stat, N, estimation details and downloadable CSV.
- Honesty rules: no single-stock CAR without a band; show "N < 30: treat as anecdote"; show confounders ("earnings released the same day" — check for an 8-K Item 2.02 in the window); say plainly it is about the past and not a prediction or signal. For 10-K filings, show and explain the Lazy Prices finding that prices usually do *not* react on filing day.
- Data: Tiingo free EOD (100 tickers + SPY fits easily in 1,000 requests/day if fetched incrementally). The licence terms for public display of derived returns need checking (gap).

### Gaps
- I did not retrieve Tiingo's own pricing/terms page: whether the free tier allows showing derived data publicly on a website is unconfirmed.
- I found no event study for Item 4.01 auditor changes, 3.01 delistings or 2.06 impairments in this pass.
- I did not verify the exact figures in Palmrose et al. or the cyber preprint beyond the abstracts and search excerpts.
- I did not check CC BY 4.0 compatibility with Gemini output terms (likely fine, but unverified).

---

## 4. Methodology transparency that builds trust

### Takeaway
Model cards (Mitchell et al. 2019) give a ready template: intended use, performance by subgroup, limits. Pair one with a datasheet for the dataset, a public changelog and a "how we know" panel on every number. The site must be honest that its gold set was labelled by Claude, not by a human. Report agreement, not "accuracy".

### Cited Findings
- "Model Cards for Model Reporting" (Mitchell et al., FAT* 2019): short documents that go with trained models. They report benchmarked performance across relevant groups and state the intended use context. They are proposed alongside datasheets for datasets ([arXiv](https://arxiv.org/abs/1810.03993v2), [Google Research](https://research.google/pubs/model-cards-for-model-reporting/)).
- Model cards are only one transparency tool, and their value depends on the integrity of the people who write them ([arXiv 2103.03610](https://arxiv.org/pdf/2103.03610)). Platforms such as Hugging Face now promote them as a standard format ([arXiv 2603.12741](https://arxiv.org/pdf/2603.12741)).
- Our World in Data shows how an open-data site states licences clearly and separates its own licence from third-party data terms ([OWID](https://ourworldindata.org/easier-to-reuse-our-data)).
- Job-risk tools show the value of scope notes ("odds of task replacement, not job loss") ([AI Job Odds tool](https://aharris-jpg.github.io/ai-job-odds-tool)), and the Karpathy takedown shows the cost of missing context ([Analytics India Mag](https://analyticsindiamag.com/ai-news/andrej-karpathy-maps-ai-exposure-of-342-jobs-in-viral-weekend-project)).
- Hope–Hu–Lu validated their automated specificity measure against human raters, which is the standard to aim for when claiming a text measure works ([Springer](https://link.springer.com/article/10.1007%2Fs11142-016-9371-1)).

### Inferences
**Feature 4A: "Model card" page for the topic classifier** — both; effort S.
- Model (Gemini, version), prompt version, 17 topics with definitions, intended use ("show what companies talk about"), not intended for ("predicting returns, investment decisions"), per-topic agreement with the reference set and known failure modes. State clearly that the reference labels are machine-made (Claude) until human labels exist, and call it "agreement", not accuracy.

**Feature 4B: Dataset datasheet** — experts; effort S.
- Which companies and why, fiscal years, how Item 1A is extracted, the paragraph-change rule, refresh schedule, known gaps (e.g. companies with odd 10-K formats).

**Feature 4C: Public changelog + data status** — both; effort S.
- `/changelog` (prompt changes, topic changes, re-labelling runs) and "last nightly run: OK at 03:12 UTC, 14 new 8-Ks". Fits the "live" feel and builds trust.

**Feature 4D: "How we know" panel on every number** — both; effort M.
- A small (i) on each statistic opens: source filings (links to EDGAR), N, method in one sentence, last updated. This is two-level progressive disclosure (NN/g), so it does not clutter the Simple view.

**Feature 4E: "Report a wrong label" button** — both; effort S.
- One click on a paragraph flags a topic as wrong (stored in Supabase). This also collects the missing human labels over time.

### Gaps
- I found no source on methodology pages in data journalism (e.g. ProPublica or FiveThirtyEight methods pages) in this pass, and no evidence measuring whether transparency pages increase user trust on small sites.

---

### Quick priority view (my inference: value ÷ effort, uses existing data)
1. 1B "Companies in my life" + share card (S–M, existing data, both audiences)
2. 3C Sentence redline + 3D boilerplate badge (M, unique free offer, backed by Lazy Prices and Hope–Hu–Lu)
3. 2A "Guess first" cards (S each)
4. 3A/3B CSV + RSS (S, high value for experts and recruiters)
5. 4A/4C model card + changelog (S, trust)
6. 3F event-study page (M–L, needs price data + careful wording; start with pooled 1.05 and 4.02)
7. 1A job mapping (M, BLS data) and 1C fund weighting (M, needs a weights source)
