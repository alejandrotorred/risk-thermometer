# Make Risk Thermometer feel live, honestly

> Research report, 2026-11-24. Built from the six notes in `docs/research/live-and-for-everyone/`. Not legal advice.
> **Built 2026-11-24 (session 41):** the top 5. #1 freshness badge (`components/LiveStatus.tsx`, table `pipeline_status`), #2 "Which risks affect me?" v1 (`/affects-me`: sector + up to 5 companies + optional country; no share card yet), #3 near-live 8-K feed **every hour, not every 15 minutes** (`pipeline/events_live.py`, `.github/workflows/events-live.yml`: the repo is private, so Actions minutes count against the free 2,000/month), #4 "Since your last visit" + Follow button (reuses the alerts watchlist), #6 "Guess first" cards on the homepage. **Built 2026-11-24 (session 42):** #5 "Risk of the day" (`lib/daily.ts`, `components/RiskOfDay.tsx`, top of "Right now"; template text, no AI, no archive page yet) and #7 Atom feeds (`/feeds` page; `/feeds/alerts.xml`, `/feeds/company/<TICKER>.xml`, `/feeds/topic/<slug>.xml`, `/feeds/8k/<item>.xml` for every US company; English only) and #8 "common wording vs specific" badges on company pages (`pipeline/commonness.py`, table `paragraph_commonness`; meaning-vector similarity only, the names/numbers count was dropped as unreliable). The other ideas are still open.
> Numbers in square brackets like **[12]** point to `docs/research/ideas-from-similar-sites.md`. "NS rank" points to `docs/proposals/2026-11-24-next-suggestions.md`.
> Effort: **S** = one short session · **M** = one or two sessions · **L** = several sessions.

## 1. Intro

The site already has rare data: every US risk 8-K each day, plus a year-on-year diff of 10-K risk sections. What it is missing is mostly **presentation**: it does not show how fresh the data is, it does not invite the visitor to take part, and it has no simple "what does this mean for me?" door. The best "live" feeling comes from **real SEC timestamps and new items arriving**, not from moving numbers. The biggest single new feature is **"Which risks affect me?"**, built as "topics companies like yours write about", never as a personal risk score.

## 2. Who we looked at

| Product | What it does | What we can adapt |
|---|---|---|
| [USGS earthquake feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) | Static JSON files "updated every minute"; maps just re-fetch them | Our model for live: a small cached JSON, refreshed on a schedule, polled by the browser |
| [NYT election needle](https://www.cjr.org/cjr_outbox/new-york-times-public-editor-retire-the-election-needles.php) | Gauge that jittered with no new data in 2016; by 2020 it [moved only when data changed](https://www.nbcmiami.com/news/politics/the-needle-goes-away-as-probability-experts-assess-2020-race/2311348/) | The rule "motion = new information" |
| [Worldometers](https://worldometers.info/faq) | Ticking counters that are, by its own FAQ, estimates, not live data | What NOT to copy for our data |
| [Quiver Quantitative](https://www.quiverquant.com/) | "Trending Now" bar, dated insight feed; alerts and watchlists are paid | A free trending block and a free follow list |
| [Stocktwits trending bar](https://help.stocktwits.com/trending-bar) | Top 10 symbols, updated every 5 minutes | "Trending risks this week" |
| [BamSEC](https://help.bamsec.com/docs/getting-started) | Watchlist, email alert on each new filing, document feed, redline | Follow list + RSS instead of paid alerts |
| [Google Finance](https://blog.google/products-and-platforms/products/search/new-google-finance-ai-deep-search/) | AI answers with sources; banner when a watched company has a live event | "Since your last visit" banner |
| [Finviz maps](https://finviz.com/blog/new-stock-market-maps-for-market-cap-52-week-highs-lows-themes-and-insider-trading) | Colour maps; "the deeper the color, the larger the activity" | A risk-change treemap of our 100 companies |
| [TradingView events](https://in.tradingview.com/support/solutions/43000494799-how-can-i-enable-disable-colored-circles-of-earnings-splits-or-dividends-on-a-chart/) | Small letter markers (E, D, S) on a chart, can be switched on/off | Event markers on a company timeline |
| [edgar.tools YoY diff](https://app.edgar.tools/mcp/recipes/risk_factors_yoy_diff) | Sorts risk changes into added / removed / expanded-or-tightened | Sentence-level redline |
| [Will Robots Take My Job?](https://fortune.com/2017/06/04/robot-job-risk-website/) and [Karpathy's jobs map](https://analyticsindiamag.com/ai-news/andrej-karpathy-maps-ai-exposure-of-342-jobs-in-viral-weekend-project) | One input (a job) gives one score; Karpathy took his down within hours because of sensational sharing | One-input door is powerful; a scary single number is dangerous |
| [Washington Post "Find your job" (2026)](https://flowingdata.com/2026/03/17/jobs-vulnerable-to-ai/) | Moved from one number to two axes (exposure and adaptability) | Show "how much companies talk about it" next to "rising or cooling" |
| [AirNow AQI](https://www.airnow.gov/aqi/aqi-basics/) and [FEMA Risk Index](https://hazards.fema.gov/nri/understanding-scores-ratings) | Named levels with colours; FEMA scores are relative and say so | Word levels, relative to other sectors, with a calm "what this means" line |
| [NYT "You Draw It"](https://flowingdata.com/2015/05/28/compare-your-curve-to-reality-for-income-percentile-versus-college-attendance/) + [CHI 2017 study](https://mucollective.northwestern.edu/files/2017-ExplainingTheGap-CHI.pdf) | Guess first, then see the real data; predicting improved recall | "Guess first" cards |
| [NYT dialect quiz](https://knightlab.northwestern.edu/2014/01/20/behind-the-dialect-map-interactive-how-an-intern-created-the-new-york-times-most-popular-piece-of-content-in-2013/) | Short multiple-choice quiz, personal result; NYT's most popular piece of 2013 | Tap-to-pick inputs, no typing |
| [OWID Data Insights](https://ourworldindata.org/launching-data-insights) | One chart + short text, now every weekday, CC BY | "Risk of the day" rhythm |
| [Spotify Wrapped](https://engineering.atspotify.com/2022/3/jordan-loeser-web-engineer) | Fixed-template share cards about *you* | A share card for "my top 3 risk topics" |
| [Model cards (Mitchell et al.)](https://arxiv.org/abs/1810.03993v2) | Short page: intended use, performance, limits | A model card for our topic labels |

## 3. Key facts that shape the ideas

**Free data and its terms**
- **No free price API we checked clearly allows public display.** Alpha Vantage is "personal, non-commercial use", and letting others see data counts as commercial use ([terms](https://www.alphavantage.co/terms_of_service/)). Finnhub bans sharing data "or derived results" ([terms](https://finnhub.io/terms-of-service)). Tiingo free "may not display or share the data with another person" ([pricing](https://www.tiingo.com/about/pricing)). Twelve Data needs an add-on for external display ([terms](https://twelvedata.com/terms)). yfinance says Yahoo data is "for personal use only" ([README](https://raw.githubusercontent.com/ranaroussi/yfinance/main/README.md)). IEX Cloud closed in 2024 ([WatersTechnology](https://waterstechnology.com/data-management/7951882/iex-cloud-closure-forces-fintech-clients-to-seek-data-alternatives)).
  - Note: one research note suggested Tiingo free for an event study. Tiingo's own pricing page says no public display, so that idea is blocked for now.
  - Alpha Vantage's support page reportedly mentions free extra access for educational projects ([support](https://alphavantage.co/support/), seen only in a search summary). A written OK would be the cleanest path to price analysis.
- **TradingView widgets with attribution are the safe option for showing prices.** Attribution must stay "as originally designed"; commercial use is not allowed ([ToS](https://www.tradingview.com/policies/)). Widgets set no cookies, but TradingView sees the page URL, symbol and visitor IP ([widget FAQ](https://www.tradingview.com/widget-docs/faq/general/)). The data never touches our servers.
- **Do not show the S&P 500 index from FRED.** Reproduction needs S&P DJI written permission ([FRED SP500](https://fred.stlouisfed.org/series/SP500)).
- **SEC EDGAR is public.** Content "may be copied or further distributed"; cite the SEC ([SEC policy](https://www.sec.gov/privacy)). Max 10 requests/second, a User-Agent with contact email ([Accessing EDGAR](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data)). The submissions API updates in "less than a second"; data.sec.gov has **no CORS**, so calls must run server-side ([EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)).
- **GDELT for news.** Free for any use, may republish; must cite GDELT and link to it ([GDELT About](https://www.gdeltproject.org/about.html)). NewsAPI free is development-only ([pricing](https://newsapi.org/pricing)).
- Other free context, with attribution: Eurostat ([notice](https://ec.europa.eu/eurostat/help/copyright-notice)), USGS ([FAQ](https://www.usgs.gov/faqs/what-usgs-policy-release-scientific-data-are-any-usgs-products-restricted)), OpenFEMA ([terms](https://fema.gov/about/openfema/terms-conditions)), CISA KEV ([catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog), licence text not yet read), BLS industry-occupation matrix ([BLS](https://www.bls.gov/emp/tables/industry-occupation-matrix-occupation.htm)).

**Honest "live" rules**
- EDGAR takes filings **Mon–Fri, 6:00–22:00 ET** only ([SEC](https://www.sec.gov/page/edgar-how-do-i-determine-status-my-filing)). Nights and weekends are quiet. Say so; do not fake motion.
- **Motion = new information.** Nothing moves if no new data came in (NYT needle lesson above).
- No extrapolated counters (Worldometers style). No "X people viewing now": the FTC lists false activity messages as a dark pattern ([FTC report](https://www.ftc.gov/system/files/ftc_gov/pdf/P214800%20Dark%20Patterns%20Report%209.14.2022%20-%20FINAL.pdf)).
- A "live" dot must turn grey when the pipeline is late.
- Risk 8-Ks are a small share of all 8-Ks, so expect only a handful per day. Show "N today, last one at 13:42 ET", not a busy fake ticker.

**Free-tier technical limits**
- Vercel Hobby cron: **once per day**, ±59 min ([Vercel](https://vercel.com/docs/cron-jobs/usage-and-pricing)). Vercel Schedules (beta): every 15 min, 5,000 runs per period, blocked not billed ([Vercel](https://vercel.com/docs/schedules/limits)). Functions max 300 s; 1M invocations/month ([limits](https://vercel.com/docs/limits), [fair use](https://vercel.com/docs/limits/fair-use-guidelines)).
- GitHub Actions schedule: every **5 min** minimum, can be delayed; in public repos, schedules **stop after 60 days with no repo activity** ([GitHub Docs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)).
- Cloudflare Workers free: 100k requests/day, 5 cron triggers ([limits](https://developers.cloudflare.com/workers/platform/limits/)).
- Supabase Realtime free: **200 concurrent connections** ([limits](https://supabase.com/docs/guides/realtime/limits)). A LinkedIn spike could hit it, so use polling of a CDN-cached JSON, not Realtime.

**Legal limits (EU/Ireland first, US second)**
- MiFID II "investment advice" = a *personal* recommendation on a particular instrument. MAR "investment recommendation" is wider: any public opinion on buying/selling or on a price ([MAR text](https://eur-lex.europa.eu/eli/reg/2014/596/oj/eng), [ESMA warning](https://www.esma.europa.eu/sites/default/files/2024-02/ESMA74-1103241886-912_Warnings_on_Social_Media_and_Investment_Recommendations.pdf)).
- ESMA's 2026 Irish factsheet: "Disclaimers such as 'This is not investment advice' will not protect you" ([factsheet](https://www.esma.europa.eu/sites/default/files/2026-01/IE_Ireland_en_-_Finfluencers_factsheet.pdf)). The content itself must be non-advice.
- ESMA: educational content should use historical data and avoid price views ([ESMA warning](https://www.esma.europa.eu/sites/default/files/2024-02/ESMA74-1103241886-912_Warnings_on_Social_Media_and_Investment_Recommendations.pdf)).
- US: impersonal, regular publications are outside adviser rules ([Lowe v. SEC](https://www.law.cornell.edu/supremecourt/text/472/181)); email alerts did not make Seeking Alpha "personal" ([Greenberg Traurig](https://www.gtlaw.com/en/insights/2024/8/no-need-for-seeking-alpha-to-seek-registration)).
- EU AI Act Art. 50 applies **since 2 Aug 2026**: chatbots must say they are AI; AI text for the public must be labelled unless a named human really reviews it ([Goodwin](https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force), [Art. 50](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50)).
- Price data from exchanges carries delay and attribution rules ([Nasdaq policy](https://www.nasdaq.com/content/AdministrationSupport/Policy/DisplayRequirementsPolicy)).

## 4. Ranked ideas (23)

Ranked by value for both audiences, live feel, and low effort. Ideas already in our lists keep their number.

### 1. Freshness badge and pipeline status
- **What:** On every changing block: "Updated 14:05 ET · checked every N min during SEC hours · last new event 13:42 ET". A small dot is green when fresh, amber when late, grey at night/weekends ("SEC closed until Mon 06:00 ET"). Overlaps [15] (changelog).
- **Who:** both.
- **Live:** the single best honest live signal ([USGS model](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php)).
- **Data:** our own pipeline timestamps + SEC acceptance times.
- **Effort:** S.
- **Risks:** none; must turn amber when a run fails, or it lies.

### 2. "Which risks affect me?" [12] (NS rank 7)
- **What:** Visitor taps 1–3 choices (their work area, companies in their life, their country) and gets "topics companies like these write about". Full design in section 5.
- **Who:** everyday first; expert layer shows the method and counts.
- **Live:** interactive; results include the latest 8-Ks for picked companies.
- **Data:** our topics, sectors, countries, 8-K feed.
- **Effort:** M (a companies-only v1 is S).
- **Risks:** scaring people; drifting into personal advice. Rules in section 5.

### 3. Risk 8-K feed every 15 minutes (instead of daily)
- **What:** Poll EDGAR's latest-filings feed every 15 min, 06:00–22:00 ET weekdays. Write new risk 8-Ks to Supabase, revalidate one cached `/api/live.json`. The browser polls it every 1–2 min and slides in only new rows.
- **Who:** both.
- **Live:** real filings arrive within about 15 min of SEC acceptance.
- **Data:** SEC EDGAR (submissions API under 1 s delay).
- **Effort:** M.
- **Risks:** needs a scheduler (GitHub Actions every 15 min, Vercel Schedules beta, or a Cloudflare Worker); keep User-Agent and the 10 req/s rule. Public-repo schedules stop after 60 days of no activity.

### 4. "Since your last visit" banner + follow list (no account)
- **What:** Visitor taps "Follow" on companies (stored in the browser only). Next visit: "2 companies you follow filed risk 8-Ks since Tuesday." Copies Google Finance's watchlist banner. Hooks into existing alerts.
- **Who:** both.
- **Live:** personal "what's new" on arrival.
- **Data:** our 8-K feed + new 10-K paragraphs; localStorage.
- **Effort:** S.
- **Risks:** call it "companies you follow", never "portfolio" or "holdings".

### 5. "Risk of the day" card (daily version of [11], NS rank 1)
- **What:** One chart + takeaway headline + 2–3 sentences, every SEC business day, with an archive page. Drafted from numbers (e.g. "Yesterday 3 companies filed cyber-incident 8-Ks"). OWID format.
- **Who:** everyday; experts get the link to the data.
- **Live:** a visible daily rhythm.
- **Data:** our data; text via `llm_client` or a template.
- **Effort:** S per card type; automating it is S–M.
- **Risks:** AI text must be labelled "AI-drafted" unless the owner reviews each one (AI Act Art. 50).

### 6. "Guess first" cards
- **What:** "How many of the 100 biggest US companies mention AI as a risk? Drag the slider." Then reveal the real number and last year's.
- **Who:** everyday (experts enjoy them too).
- **Live:** interactive; rotate daily.
- **Data:** our aggregates. Average guess optional (anonymous counts in Supabase).
- **Effort:** S each.
- **Risks:** none for guess vs reality. Storing guesses needs the owner's OK.

### 7. RSS/Atom feeds per company, topic and 8-K item
- **What:** `/feeds/8k/1.05.xml`, `/feeds/company/AAPL.xml`, `/feeds/topic/cyber.xml`. The free version of what Quiver, Finviz and BamSEC charge for (alerts). EDGAR search itself [has no alert option](https://www.sec.gov/edgar/search/).
- **Who:** experts, journalists.
- **Live:** feed readers get new items as they land.
- **Data:** our DB.
- **Effort:** S.
- **Risks:** none; no emails collected, so no GDPR work.

### 8. "Standard wording vs specific" badge
- **What:** Badge each paragraph: "Most companies say this" vs "Specific to this company". Score = named entities/numbers (Hope–Hu–Lu specificity, [Springer](https://link.springer.com/article/10.1007%2Fs11142-016-9371-1)) + similarity to other companies (embeddings we already have).
- **Who:** both. Calms beginners ("this is standard"); gives experts a filter.
- **Live:** no.
- **Data:** our text + embeddings.
- **Effort:** M.
- **Risks:** it is a heuristic; explain the method.

### 9. Sentence-level redline [3]
- **What:** Show this year vs last year inside each paragraph, labelled added / removed / expanded / tightened (edgar.tools taxonomy). Simple view: "3 new sentences, 1 removed". Lazy Prices found risk-section changes were the most informative part of reports ([NBER](https://www.nber.org/papers/w25084)).
- **Who:** both.
- **Live:** no.
- **Data:** our text.
- **Effort:** M.
- **Risks:** do not quote Lazy Prices returns as a promise; it is background only.

### 10. 8-K explainer cards + glossary tooltips [14] (NS rank 6)
- **What:** One card per risk 8-K item (1.05 cyber, 4.02 restatement, 4.01 auditor change...): what it is, why it matters, how often we see it. Link to [Investor.gov's 8-K bulletin](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/how-read-8).
- **Who:** everyday.
- **Live:** counts update with the feed.
- **Data:** our counts.
- **Effort:** S.
- **Risks:** none.

### 11. Company event timeline (no prices)
- **What:** A line of time per company with markers: K = 10-K filed, coloured dots = risk 8-Ks by type, big risk-section changes. Toggle markers like TradingView.
- **Who:** both.
- **Live:** new markers appear as filings arrive.
- **Data:** our filings.
- **Effort:** M.
- **Risks:** without prices, no licensing problem. Label "filed on", never "caused".

### 12. "Trending risks this week"
- **What:** Topics ranked by new 8-K events + new/changed paragraphs in the last 7 days, like the Stocktwits trending bar. Different from Emerging (yearly) and Cooling down [2].
- **Who:** both.
- **Live:** changes every day.
- **Data:** our data.
- **Effort:** S.
- **Risks:** small numbers; show counts.

### 13. Downloads, CC BY licence and a tiny API [9] (NS rank 2)
- **What:** CSV/JSON of companies, paragraphs (with topics, flags) and 8-K events; PNG/CSV under each chart; "cite this dataset" box. Our labels under CC BY 4.0 like [OWID](https://ourworldindata.org/easier-to-reuse-our-data).
- **Who:** experts, recruiters.
- **Live:** nightly export with a date.
- **Data:** our DB; SEC text is free to reuse.
- **Effort:** S–M.
- **Risks:** mark labels "machine-labelled, not human-verified".

### 14. "How we know" panel + Simple/Expert switch
- **What:** A small (i) on each number: source filings, N, method in one line, last updated. One site-wide switch "Show the data behind this" (two levels only, per [NN/g](https://www.nngroup.com/articles/progressive-disclosure/)).
- **Who:** both.
- **Live:** shows "last updated".
- **Data:** our metadata.
- **Effort:** M.
- **Risks:** none.

### 15. Model card, datasheet and public changelog [15]
- **What:** Model, prompt version, 17 topic definitions, intended use, not intended for (returns, investing), agreement with the reference set, known failures. Say the reference labels are by Claude, and call it "agreement", not accuracy.
- **Who:** experts, recruiters.
- **Live:** changelog shows steady work.
- **Data:** our eval files.
- **Effort:** S.
- **Risks:** honesty about the gold set (already a project rule).

### 16. "X of 100" icon arrays
- **What:** "73 of 100 big companies mention cyberattacks": 100 icons, one or two colours. Use 100, not 1,000, which makes risks [look more serious](https://pure.mpg.de/pubman/item/item_2099767_5/component/file_2562291/MG_Using_2009.pdf).
- **Who:** everyday.
- **Live:** no.
- **Data:** our counts.
- **Effort:** S.
- **Risks:** framing changes fear; keep it simple.

### 17. "Coming up" filing calendar
- **What:** Expected 10-K windows for our 100 companies, from fiscal year end + the SEC deadline. "Next week: 4 companies are due." Gives a reason to come back.
- **Who:** both.
- **Live:** countdown to real dates.
- **Data:** SEC submissions (fiscal year end).
- **Effort:** S–M.
- **Risks:** label as "estimated"; deadlines are rules we must verify before showing.

### 18. "Report a wrong label" button
- **What:** One click on a paragraph flags a wrong topic (anonymous, in Supabase). Over time it gives the human labels the project lacks.
- **Who:** both.
- **Live:** no.
- **Data:** visitors.
- **Effort:** S.
- **Risks:** spam; rate-limit it.

### 19. Live context next to the cyber topic (CISA KEV)
- **What:** On the cyber topic page: "This week the US government added N actively exploited software flaws" next to what companies write about cyber risk.
- **Who:** everyday.
- **Live:** real outside data, daily.
- **Data:** CISA KEV CSV/JSON.
- **Effort:** S–M.
- **Risks:** read the KEV licence link first.

### 20. Risk-change treemap of the 100 companies
- **What:** Finviz-style map: box size = company size, colour = share of risk text new or rewritten this year (or risk 8-Ks in 6 months). Different from the fingerprint [7], which is per company.
- **Who:** everyday at a glance; experts hover for numbers.
- **Live:** colour changes when 8-Ks arrive (if using 8-K colour).
- **Data:** our data; size from SEC XBRL public float.
- **Effort:** M.
- **Risks:** no red = "dangerous company" wording.

### 21. "News around this filing" with GDELT
- **What:** Under an 8-K or 10-K: headlines from the same days (headline, source, link out), credited "Data: The GDELT Project".
- **Who:** both.
- **Live:** fresh news.
- **Data:** GDELT (free, cite + link).
- **Effort:** M.
- **Risks:** headline + link only; matching by company name can be noisy. New external service: owner's OK.

### 22. TradingView price widget on company pages
- **What:** A small "Symbol Overview" widget with attribution left untouched.
- **Who:** everyday (people expect a price).
- **Live:** yes, the provider's own feed.
- **Data:** TradingView widget.
- **Effort:** S.
- **Risks:** sends visitor IP to TradingView (add a privacy note); visual link between price and risk can suggest cause; label delay as TradingView shows it. Third-party script: owner's OK.

### 23. Price reaction around filings (event study) — on hold
- **What:** Pooled "what happened to prices after cyber 8-Ks", vs a benchmark, with a band and N. Academic base: [Lerman–Livnat](https://archive.nyu.edu/handle/2451/27579), a small [2025 cyber preprint](https://arxiv.org/abs/2512.06144).
- **Who:** experts (simple view possible).
- **Live:** no.
- **Data:** **no free source allows it today** (section 3).
- **Effort:** L.
- **Risks:** price-data terms; causal reading. Only after written permission from a provider. Lazy Prices found no reaction on 10-K filing day ([NBER Digest](https://www.nber.org/digest/nov18/w25084.shtml)), so any 10-K version would mostly show "nothing that day".

Still valid from earlier lists, not repeated here: peer comparison [4], five years of history [5], monthly headline number [6], risk fingerprint [7], "In short" box [8], embed code [10], step-by-step film [13].

## 5. Top 5 recommendation

| Pick | Idea | Why |
|---|---|---|
| 1 | **#2 "Which risks affect me?"** | The friendliest door for non-experts; nothing like it in filing tools |
| 2 | **#1 Freshness badge + status** | Small; makes everything else feel live and honest |
| 3 | **#3 15-minute 8-K feed** | Turns "daily" into real near-live, from public data |
| 4 | **#4 Since your last visit + follow list** | The return loop competitors charge for, at €0, no accounts |
| 5 | **#6 Guess first cards** | Small, playful, research-backed; good LinkedIn material |

Order to build: 1 (#1 badge, S) → 4 (#4, S) → 2 (#2 v1, S) → 5 (#6, S) → 3 (#3, M, needs a scheduler decision).

### "Which risks affect me?" in detail

**How to build it with our data**
- At build time, export one small JSON: topic shares per sector, per company, per country; rising/cooling flag per topic; one short real 10-K quote per topic and sector; latest risk 8-Ks per company.
- All matching runs **in the browser**. Inputs never go to the server, logs or analytics. Choices are kept in localStorage.
- The mapping is the same for everyone and shown openly: "We match your choices to these sectors and companies, then count which topics they write about."
- Later (optional): job title → industries via the [BLS matrix](https://www.bls.gov/emp/tables/industry-occupation-matrix-occupation.htm) → our sectors (needs a download, see section 7).

**Inputs (1–3, tap to pick, no typing needed)**
1. **"Where do you work?"** Pick one of our sectors (or "not sure").
2. **"Companies in your life"** (optional): tap up to 5 logos from our 100 (shops, apps, your employer).
3. **"Where do you live?"** (optional): a country, using the countries page data. Useful for Ireland and other non-US visitors.

**What they get back**
- A headline: "Companies like these write most about: 1) workers and talent, 2) cyberattacks, 3) laws and lawsuits."
- For each topic (3–5 topics): a word level relative to other sectors ("Very common / Common / Less common"), "mentioned by 8 of 10 companies in this sector", a rising/steady/cooling arrow, one real quoted sentence with a link to the filing, and one calm plain line on what the topic means in everyday terms.
- For picked companies: any risk 8-Ks in the last 30 days, and "Follow these" (links to idea #4 and existing alerts).
- For a country: "N of 100 companies mention Ireland, mostly about tax and supply chain."
- Footer of the result: "Based on N companies · updated [date] · how we match".
- Expert layer: sector weights, paragraph counts, CSV link.
- Optional share card (fixed template image with topic names and a light label like "Supply-chain watcher"). The share URL holds only topic ids, nothing about the person.

**Wording rules**
- Always next to the result (not only in the footer): "This shows what big companies **say worries them** in official filings. It is not the chance that something happens to you."
- Use "companies you know" or "companies you follow", never "portfolio", "holdings" or "your exposure".
- Facts and counts, not probabilities. Relative words, and say they are relative.
- Calm by default; strongest colour only for "new this year".

**Effort:** v1 with sector + companies: S. Full version with country, share card and the expert layer: M.

**What NOT to do**
- No personal risk score, no 0–100, no percent "risk to you" (the Karpathy takedown shows how fast scores turn sensational).
- No holdings, amounts or weights as input, and no "I own an S&P 500 fund" weighting in v1. ESMA names "how to compose a portfolio" as possible recommendation content ([ESMA](https://www.esma.europa.eu/sites/default/files/2024-02/ESMA74-1103241886-912_Warnings_on_Social_Media_and_Investment_Recommendations.pdf)).
- No action verbs about shares: sell, reduce, avoid, rebalance, hedge.
- No ranking of companies as "safer" or "riskier".
- No free-text AI answer inside this tool. If AI text is ever added, label it and cite paragraphs.
- No inputs in URLs, server logs or analytics events.

## 6. Legal and honesty rules

**Checklist**
- [ ] We describe **what companies disclosed** (fact, date, source). Never what a reader should do.
- [ ] No buy/sell/hold, "avoid", "safe/dangerous stock", over/undervalued, or price forecasts.
- [ ] Every AI text is labelled in place ("AI summary, generated automatically, may contain errors. Read the filing.") with source links. The AI analyst shows "You are chatting with an AI" and refuses buy/sell, price and portfolio questions.
- [ ] Live claims are true: real SEC times, freshness badge, nothing moves without new data, no fake counters.
- [ ] Prices only through the TradingView widget (attribution kept) until a provider gives written permission.
- [ ] Any chart near a filing says "timing, not cause" and shows a benchmark.
- [ ] "Which risks affect me?": life-based inputs, browser only, same open mapping for all, no score.
- [ ] About page: who made it, not a regulated adviser, no payment, positions statement **only if true**, how data and AI are used.
- [ ] Disclaimers in layers: short in-context line + footer + full page. Never call content "general advice" (that admits advice).
- [ ] Email alerts: consent, double opt-in, unsubscribe, privacy notice, minimal data.
- [ ] Names and tickers as text are fine; logos need a "no affiliation or endorsement" note.
- [ ] SEC: User-Agent with name + email, under 10 req/s, cite the SEC.

**Do / don't wording**

| Don't | Do |
|---|---|
| "Apple is a risky buy right now." | "Apple's 2026 10-K lists 3 new risk topics vs 2025." |
| "Red flag: avoid Tesla." | "Tesla added a new risk about supplier concentration." |
| "Shares fell 8% because of this risk." | "In the 5 trading days after the filing the price changed −8% (S&P 500: −2%). Prices move for many reasons." |
| "This risk could push the stock down." | "Here is what the company says this risk could mean for its business." |
| "Riskiest stocks to own." | "Companies that added the most new risk topics this year." |
| "Your portfolio is exposed to China risk." | "Companies you follow mention China-related risks." |
| "Your risk: 73%." | "Mentioned by 8 of 10 companies in this sector." |
| "Our AI analyst recommends…" | "AI summary (automatic, may contain errors). Read the original filing." |
| "Live" (when it is a nightly batch) | "Updated 03:12 UTC · next check tonight." |
| "General advice only." | "Information and education only. We don't tell anyone to buy, sell or hold." |
| "Risk score 8/10: dangerous." | "42 risk topics disclosed (sector median 35). More disclosed risks does not mean a worse company." |

## 7. Open questions / needs the owner's OK

1. **Scheduler for the 15-minute feed (#3):** GitHub Actions every 15 min, Vercel Schedules (beta), or a Cloudflare Worker (would need a Cloudflare account)? Is the repo public? (Public-repo schedules stop after 60 days without activity.)
2. **Email to Alpha Vantage** (premium@alphavantage.co) asking for written OK to show derived price data on a free educational site? Only needed for #23.
3. **TradingView widget (#22):** OK to add a third-party script that sends visitor IPs to TradingView? It needs a privacy note.
4. **GDELT (#21):** OK to call a new external service (no account needed)?
5. **Downloads:** OK to download the BLS industry-occupation XLSX (for job → sector) and the CISA KEV file (and read its licence)?
6. **Supabase writes from visitors:** OK to store anonymous guesses (#6) and wrong-label flags (#18)? Both need rate limits.
7. **AI labels:** should the monthly report and "Risk of the day" carry an "AI-drafted" label, or will you review each one and sign it with your name (the AI Act exception needs real review and a named person)?
8. **About page:** can we truthfully say you hold no positions in the 100 companies?
9. **Logos:** keep logos with a "no affiliation or endorsement" note, or switch to text names?
10. **Existing email alerts:** is there a privacy notice, double opt-in and one-click unsubscribe? If not, add before promoting alerts.
11. **Lawyer / Central Bank of Ireland:** only needed if we ever take holdings or amounts, add ads or a paid tier, or show near-live exchange prices ourselves. Not needed for the top 5.

### Known gaps in this research
- The exact 10-K deadline rules for the calendar (#17) and the CISA KEV licence were not checked.
- The share of S&P 500 weight covered by our 100 companies was not verified.
- No user study tests "topics by sector" as a personal-risk tool; the framing rules come from risk-communication research and regulator guidance.
- No source proves streaks or live counters increase return visits, so we do not recommend streaks or rewards.
