# Free live and near-live data sources for a non-commercial public website (€0, late 2026)

Research date: 2026-11-24. Nothing was signed up for. "Primary" = read on the provider's own page; "secondary" = third-party summary or search snippet (lower confidence). Not legal advice.

Summary table (details and sources in the sections below):

| Source | Data | Delay | Free limits | Public display on free tier? | Key needed | Risk |
|---|---|---|---|---|---|---|
| SEC EDGAR (submissions API, Atom feeds, XBRL) | Filings, company facts | Submissions API < 1 s; XBRL < 1 min | 10 req/s per user, User-Agent required | YES: public information, may be copied/redistributed; citation requested | No | Very low (IP block if > 10 req/s) |
| Alpha Vantage | Prices, news & sentiment | EOD / intraday | 25 req/day (+ ~5/min, secondary) | NO by default: "personal, non-commercial use"; giving others access counts as commercial use | Yes | Medium |
| Finnhub | Quotes, company news | Real-time US (free) | 60 calls/min (pricing page, via snippet) | NO: "strictly for personal use"; no redistribution of data "or derived results" | Yes | High |
| Twelve Data | Prices | Real-time US | 8 credits/min, 800/day | NO: external display needs an add-on; free tier = no commercial use; Basic listed as "internal non-display" (secondary) | Yes | High |
| Massive (ex-Polygon.io) | Prices | Free = EOD (conflicting reports) | 5 calls/min (secondary) | NO: individual plans are "Individual use only" | Yes | High |
| Tiingo | EOD + IEX | EOD | 50/h, 1,000/day, 500 symbols/month | NO: "may not display or share the data with another person" | Yes | High |
| Marketstack | EOD | EOD | 100 req/month (secondary) | NO: free = non-commercial; commercial starts at $9.99 (secondary) | Yes | Medium |
| EODHD | EOD | EOD | 20 calls/day (secondary) | Personal plans only (secondary) | Yes | Medium |
| Financial Modeling Prep | Prices, fundamentals | EOD/delayed | Not verified (terms page returned 403) | Not verified | Yes | Unknown |
| Alpaca (Basic) | IEX real-time quotes | Real-time IEX; SIP only after 15 min | 200 historical calls/min, 30 WS symbols | Not stated on docs page; needs an Alpaca account | Yes | Unknown/medium |
| IEX Cloud | n/a | n/a | n/a | SHUT DOWN 31 Aug 2024 | n/a | n/a |
| Yahoo Finance (yfinance) | Prices | Near-real-time / EOD | Unofficial, can break any time | NO: yfinance README says "intended for personal use only" | No | High (terms + reliability) |
| Stooq | EOD CSV | EOD | Daily hit quota; API key required since ~Mar 2026 (secondary) | Non-commercial (secondary); official terms not read | Yes (new) | Medium |
| FRED | Macro series; S&P 500 (copyrighted) | Daily+ | Free API key | Personal non-commercial for the general licence; S&P 500 reproduction needs S&P DJI written permission | Yes | Low for public-domain series; HIGH for SP500/DJIA |
| TradingView widgets | Embedded charts/tickers | Exchange-dependent (delayed for many US feeds, not verified) | Free embed | YES in practice, with TradingView attribution kept visible; general ToS bans commercial use | No | Low if attribution kept |
| NewsAPI.org | News | 24 h delay on free | 100 req/day | NO: dev environment only, not production; CORS localhost only | Yes | High |
| GNews | News | 12 h delay (secondary) | 100 req/day | Non-commercial projects allowed (secondary) | Yes | Low–medium |
| Marketaux | Financial news | ? | 100 req/day, 3 articles/request | Terms not found | Yes | Unknown |
| Mediastack | News | ? | 100 req/month, HTTP only on free (secondary) | Not verified | Yes | Medium |
| GDELT | Global news events/tone | ~15 min updates (not verified here) | Free, no key | YES: unlimited use incl. commercial; must cite GDELT + link | No | Very low |
| Google News RSS | Headlines | Near-live | Unofficial | Old terms: personal, non-commercial display only | No | Medium |
| USGS / FEMA / Eurostat / CISA KEV | Context data | Varies | Free | Yes with attribution (details below) | No | Low |

---

## 1. Which price sources can a public non-commercial site safely display (delayed or end-of-day) without breaking terms? What is the safest combo?

### Takeaway
No free raw-price API that I checked clearly grants the right to show its data to the public on its free tier. Almost all limit free use to "personal", "internal" or "development" use. The safest legal way to show live/near-live prices on the site is an **embedded TradingView widget with its attribution kept visible** (the data never passes through our servers). For the "does the price react to a filing?" analysis, any raw-price source is a grey area; the least-bad options are covered in Inferences.

### Cited Findings

**Alpha Vantage**
- Licence grant is "for personal, non-commercial use, unless you and Alpha Vantage have agreed otherwise in writing". "Commercial use" includes (iii) using or providing information "as part of any type of commercial activity that allows individuals or entities other than User to access information directly or indirectly even if the scope of such activity falls outside of the securities industry", and (i) any purpose that goes beyond activities "that are private and individual in nature". Commercial users must contact premium@alphavantage.co. — [Alpha Vantage Terms of Service (PDF)](https://www.alphavantage.co/terms_of_service/)
- Free key: 25 requests/day; the support page mentions higher/unlimited access for verified open-source or educational projects (seen in search summary only, not read directly). — [Alpha Vantage support](https://alphavantage.co/support/); per-minute cap of ~5/min and history of cuts (500 → 100 → 25/day) — [Macroption (secondary)](https://www.macroption.com/alpha-vantage-api-limits/)

**Finnhub**
- "All plan listed on Finnhub website is strictly for personal use unless explicitly stated otherwise." "Personal plan can't be used by any business even internally without a written approval." Users must "not redistribute or share access to data or derived results from the data obtained from Finnhub" to "anyone or any 3rd party" without written approval. "All data must be deleted should your subscription to that data ends." 30 calls/second hard cap on top of plan limits. No attribution clause. — [Finnhub Terms of Service](https://finnhub.io/terms-of-service)
- Free plan: 60 API calls/minute (pricing page as seen in search results). — [Finnhub pricing](https://finnhub.io/pricing)

**Twelve Data**
- §2.3(l) prohibits: "Use Free Tier data for commercial purposes." §2.2(e): external display only where "expressly authorized" by an add-on or separate written agreement. §2.3(b): no redistribution to third parties unless a tier/add-on/agreement allows it. §2.4: some tiers or add-ons "may permit limited redistribution or external display", subject to "additional terms, attribution requirements, exchange rules". — [Twelve Data Terms](https://twelvedata.com/terms)
- Basic (free): 8 API credits/minute, 800/day; pricing describes it "For testing and side projects" and (per search summary) as "internal non-display usage". — [Twelve Data support: API credits limits](https://support.twelvedata.com/en/articles/5194820-api-credits-limits); [Twelve Data pricing](https://twelvedata.com/pricing)

**Massive (formerly Polygon.io)**
- Polygon.io now operates as Massive; polygon.io redirects to massive.com; old keys still work; date of rebrand reported as 30 Oct 2025 by one source and "early 2026" by others (unresolved). — [apicostcalc (secondary)](https://apicostcalc.com/blog/polygon-massive-rebrand-api-pricing.html)
- The live pricing page shows Stocks Advanced at $199/month (real-time, "Individual use only") and Financials & Ratios at $29/month; no free plan was visible on the page fetched. — [Massive pricing](https://massive.com/pricing)
- Secondary sources describe a free Basic plan: $0, 5 calls/minute, end-of-day, 2 years history; one source says it also has 15-min delayed data, others say delay starts at the $29 Starter plan. — [apicostcalc (secondary)](https://apicostcalc.com/polygon.html)

**Tiingo**
- Free "Starter": 50 requests/hour, 1,000/day, 500 unique symbols/month, 1 GB/month. Licence "internal use only": you "may only use the data for your own personal use" and "may not display or share the data with another person or organization". Internal commercial: $50/month or $499/year; redistribution priced separately via sales. — [Tiingo pricing](https://www.tiingo.com/about/pricing)

**Marketstack / EODHD**
- Marketstack free: 100 requests/month, EOD, 12 months history, non-commercial; Basic at $9.99/month is the first commercial tier. — [Marketstack pricing](https://marketstack.com/pricing) (via search summary; aggregator wording for "non-commercial")
- EODHD free: 20 API calls/day, 1 year EOD history; EODHD says the free allowance is to try endpoints, not to run an application; personal plans governed only by T&C. — [EODHD limits](https://eodhd.com/financial-apis/api-limits); [EODHD plans](https://eodhd.com/help/plans) (via search summary)

**Financial Modeling Prep**
- Terms page returned HTTP 403 to automated fetch; terms not verified. — [FMP terms](https://site.financialmodelingprep.com/terms-of-service)

**Alpaca (free Basic market data)**
- Basic plan: US stocks/ETFs, real-time from IEX exchange only ("limited real-time data"); historical since 2016 but limited to before the "latest 15 minutes"; 30 websocket symbols; 200 historical API calls/minute. Options: indicative feed, not OPRA. The docs page says nothing about display or redistribution. — [Alpaca: About Market Data API](https://docs.alpaca.markets/docs/about-market-data-api)

**IEX Cloud**
- Confirmed shut down: IEX told clients on 31 May 2024 it would retire all IEX Cloud products on 31 Aug 2024; all endpoints were turned off. The IEX stock exchange still operates. — [WatersTechnology](https://waterstechnology.com/data-management/7951882/iex-cloud-closure-forces-fintech-clients-to-seek-data-alternatives); [Alpha Vantage analysis (competitor)](https://www.alphavantage.co/iexcloud_shutdown_analysis_and_migration/)

**Yahoo Finance / yfinance**
- yfinance README: the Yahoo Finance API "is intended for personal use only"; yfinance is not affiliated with Yahoo; its Apache licence covers the code, not the data. Summaries of Yahoo's API terms say they bar earning income without written permission and bar automated collection outside official APIs. Yahoo's own terms were not read directly. — [yfinance README](https://raw.githubusercontent.com/ranaroussi/yfinance/main/README.md); [yfinance legal page (fork docs)](https://ericpien.github.io/yfinance/getting_started/legal.html)

**Stooq**
- Data is "property of stooq.com or Stooq's data providers and can be only used under terms and conditions defined at https://stooq.com/terms.html" (quoted in an R package). Daily quota ("Exceeded the daily hits limit"). A pandas-datareader issue reports Stooq requires an API key since around March 2026. Official terms page not read. — [okeanos.stooq docs](https://rdrr.io/github/wegar-2/okeanos.stooq); [pandas-datareader issue #1012](https://github.com/pydata/pandas-datareader/issues/1012)

**FRED and S&P / Dow Jones index data**
- General licence is "for your own personal, non-commercial use"; personal blogs may include FRED graphs; embedded graphs must keep the credit line; commercial use of FRED Services needs written consent. Series marked "Copyrighted: Pre-approval required" need the owner's permission beyond personal use, and FRED "can[not] provide permission(s) on behalf of copyright holders". API apps must display: "This product uses the FRED® API but is not endorsed or certified by the Federal Reserve Bank of St. Louis." — [FRED Legal](https://fred.stlouisfed.org/legal/)
- SP500 series carries "Copyright © S&P Dow Jones Indices LLC. All rights reserved" and notes "Reproduction of S&P 500 in any form is prohibited except with the prior written permission of S&P Dow Jones Indices LLC"; FRED only carries 10 years of daily history for S&P/Dow Jones series. — [FRED SP500 series](https://fred.stlouisfed.org/series/SP500)

**Google Finance (GOOGLEFINANCE in Sheets)**
- Not researched directly in this session (budget). See Gaps.

**TradingView widgets (alternative to raw data)**
- ToS §4: using TradingView products outside the site "without a proper attribution" is not allowed; "This extends to any tools (such as widgets) obtained on the TradingView website", and attribution must remain "as originally designed"; violators may be banned. ToS §3: "we do not permit commercial usage of any of our services or APIs" except by separate agreement; data "licensed for exclusive display-only use", "strictly limited to personal or internal business purposes"; no scraping. — [TradingView Terms of Use](https://www.tradingview.com/policies/)
- Widget FAQ: to remove/change the attribution text and link or the branding, "contact us using this form"; widgets set no cookies but TradingView tracks embedding page URL, widget type, symbol and IP. Widgets need JavaScript. — [TradingView widget FAQ](https://www.tradingview.com/widget-docs/faq/general/)
- TradingView describes widgets as provided for FREE with default TradingView branding (search snippet from widget product pages). — [TradingView widgets](https://tradingview.com/widget/)

### Inferences
- **Safest combo for showing prices:** TradingView "Symbol Overview" / "Mini chart" / "Advanced chart" widgets on company pages, attribution untouched. This is the only option where the provider's offering is designed for public embedding at €0. Our site is non-commercial, which avoids the ToS §3 commercial clause. Privacy note: widgets send visitor IP to TradingView, so mention this in a privacy note.
- **For the "price reaction to filings" feature** (compute % move on days around a filing): every free API licence above restricts showing data or "derived results" to others. Least-bad options, in order: (a) link out / embed widget only, no stored prices; (b) Alpha Vantage free tier is the closest fit if the owner emails premium@alphavantage.co asking for written OK for a non-commercial educational site (its support page mentions free higher access for open-source/educational projects); a written yes would remove the risk; (c) Stooq / yfinance carry clear terms risk and reliability risk; avoid for a portfolio project that aims to look professional.
- Showing only an aggregated, derived statistic (e.g. "median 1-day move after risk 8-Ks: −0.8%") is lower risk than showing price series, but Finnhub explicitly bans sharing "derived results", so it is not automatically safe.
- **Exchange rules (background knowledge, not verified this session):** US exchanges (Nasdaq, NYSE, Cboe) charge fees and require vendor agreements for redistributing real-time data; 15-minute-delayed and end-of-day data are usually fee-free but still need the vendor's redistribution rights. This is why free API tiers forbid display. Alpaca's "latest 15 minutes" limit on Basic SIP history reflects this rule.
- Avoid FRED SP500/DJIA series entirely on the public site; use a TradingView widget for the index instead.

### Gaps
- Google Finance / GOOGLEFINANCE terms: not checked (tool budget). Background knowledge: Google's Sheets help says quotes are not for trading and may be delayed up to 20 minutes; republishing is not clearly allowed. Treat as unverified.
- Nasdaq Data Link free datasets: not checked.
- FMP terms: blocked (403). Alpaca market-data redistribution terms: not found on docs page.
- Massive free-plan details: the live pricing page did not show a free plan; only secondary sources describe it.
- TradingView widget data delay per exchange: not verified (Data FAQ not read).
- Stooq official terms page not read.

---

## 2. SEC EDGAR as a real-time source: speed, limits, User-Agent, reuse

### Takeaway
EDGAR is the best "live" source for this project: free, no key, public information that may be redistributed, and the submissions API updates within about a second of dissemination. Constraints: 10 requests/second per user, a declared User-Agent with contact email, and no CORS, so calls must run server-side (GitHub Actions or a Vercel function), never from the visitor's browser.

### Cited Findings
- Reuse: "Information presented on sec.gov is considered public information and may be copied or further distributed by users of the web site without the SEC's permission." The SEC asks for "appropriate citation to the SEC as the source." — [SEC Privacy and Security Policy](https://www.sec.gov/privacy)
- Rate limit and blocking: guidelines limit users "to a total of no more than 10 requests per second" (per user, not per machine); SEC reserves the right to block IP addresses that submit excessive requests; access resumes once the rate stays below the threshold for 10 minutes; "unclassified" bots may not crawl. — [SEC Privacy and Security Policy](https://www.sec.gov/privacy)
- "Current max request rate: 10 requests/second"; SEC may lower it; declare a User-Agent such as "Sample Company Name AdminContact@<domain>.com"; no technical support for scripts. — [Accessing EDGAR Data](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data)
- Filing hours: accepted Mon–Fri 6:00 a.m.–10:00 p.m. ET; daily index files updated nightly starting about 10:00 p.m. ET; some filings after 5:30 p.m. ET appear in the next business day's index. — [Accessing EDGAR Data](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data)
- data.sec.gov APIs: "The submissions API is updated with a typical processing delay of less than a second"; "the xbrl APIs are updated with a typical processing delay of under a minute"; no authentication or API keys; nightly bulk ZIPs (submissions.zip, companyfacts.zip) republished ~3:00 a.m. ET; "data.sec.gov does not support Cross Origin Resource Scripting (CORS)." — [EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- Structured-data (XBRL) RSS feeds update every ten minutes Mon–Fri 6am–10pm. — [SEC Structured Disclosure RSS Feeds](https://www.sec.gov/structureddata/rss-feeds)
- Latest Filings (getcurrent) shows "real-time filings as they are submitted"; RSS/Atom can be filtered by company, CIK or form type. Example Atom URL pattern `https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=8-K&company=&dateb=&owner=include&start=0&count=40&output=atom` (from a third-party guide). — [SEC RSS help](https://www.sec.gov/about/secrss.shtml); [Feeder guide (secondary)](https://feeder.co/knowledge-base/rss-feed-creation/sec-edgar-rss-feeds/)
- Full-text search: efts.sec.gov/LATEST/search-index is undocumented — the sec.gov/edgar/search React front end calls it and gets Elasticsearch JSON; index starts 2001; pagination cap ~10,000 results; same 10 req/s guidance applies. — [DEV write-up (secondary)](https://dev.to/orthogonalinfo/reverse-engineering-sec-edgars-full-text-search-api-one-undocumented-get-request-4ie6)
- PDS (Public Dissemination Service) is fee-based; the free /Archives/edgar/Feed/ directory has daily tar.gz archives (end of day). — [Accessing EDGAR Data](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data)

### Inferences
- "Filings arriving as they happen" design: poll the getcurrent Atom feed for 8-K (one request, 40–100 items) every few minutes during 6am–10pm ET, then fetch only new filings. That is far below 10 req/s. Keep the same name+email User-Agent as the nightly job.
- GitHub Actions scheduled workflows have a 5-minute minimum interval and can run late under load (background knowledge, not verified this session); Vercel Hobby cron frequency is also limited (not verified). A 10–15-minute polling cadence is realistic at €0.
- efts full-text search is usable but unofficial; do not build a core feature that depends on it staying stable.

### Gaps
- No official SEC statement on how often the getcurrent Atom feed refreshes (believed near-real-time; not confirmed).
- Exact current GitHub Actions / Vercel Hobby cron limits not checked in this session.

---

## 3. Free news APIs: which allow public display for free?

### Takeaway
GDELT is the only news source found with clear free terms that allow public display and redistribution (citation + link required). GNews allows non-commercial projects on its free plan (secondary source). NewsAPI.org free is explicitly development-only. Finnhub and Alpha Vantage news inherit their personal-use-only licences.

### Cited Findings
- GDELT: all datasets "available for unlimited and unrestricted use for any academic, commercial, or governmental use without fee"; you may "redistribute, rehost, republish, and mirror"; any use "must include a citation to the GDELT Project and a link to this website". GDELT Cloud is a separate commercial service with its own rules. — [GDELT About](https://www.gdeltproject.org/about.html); [GDELT Cloud acceptable use](https://gdeltcloud.com/acceptable-use)
- NewsAPI.org Developer plan: $0, 100 requests/day, "Articles have a 24 hour delay", search up to a month old, for "development and testing in a development environment only, and cannot be used in a staging or production environment (including internally)"; CORS localhost only. Cheapest paid: Business $449/month. — [NewsAPI pricing](https://newsapi.org/pricing)
- GNews free: 100 requests/day, 10 articles/request, ~12 h delay; "GNews API can not be used in commercial projects with a free subscription. The free subscription plan is made for non-commercial projects or for development and testing purposes." (quoted in secondary sources). — [gnews.io](https://gnews.io); [DEV list (secondary)](https://dev.to/hassann/top-10-free-news-apis-for-developers-5fg8)
- Marketaux free: 100 requests/day, 3 articles per news request; licence terms not found. — [Marketaux pricing](https://marketaux.com/pricing)
- Mediastack free: 100 requests/month; free plan HTTP only (secondary). — [Mediastack pricing](https://mediastack.com/pricing); [apis.io rate limits (secondary)](https://apis.io/rate-limits/mediastack/mediastack-rate-limits/)
- Google News: old Google News terms allow display "for your own personal use (i.e., non-commercial use)"; feeds should credit Google News and send users to the source site. Current terms not confirmed. — [Google News terms (archived wording)](https://www.google.com/intl/en_ie/terms_google_news.html); [Search Engine Journal](https://www.searchenginejournal.com/google-news-rss-and-atom-feeds-reviewed/2032/)
- Finnhub company news: covered by Finnhub's personal-use-only and no-redistribution terms. — [Finnhub ToS](https://finnhub.io/terms-of-service). Alpha Vantage News & Sentiment: covered by its personal, non-commercial licence. — [Alpha Vantage ToS](https://www.alphavantage.co/terms_of_service/)

### Inferences
- Recommended: GDELT DOC API (search news by company name) for "news around this filing", showing headline + source + link out, with a "Data: The GDELT Project" credit. Server-side only, cached.
- Publisher RSS: showing a headline that links to the article is common practice, but headlines/snippets are still the publisher's content; copying full text or long snippets is risky. Headline + link only is lower risk (copyright analysis is general knowledge, not verified for Ireland/EU in this session).
- The site's own 8-K feed is already "news" from a fully public source; this is the strongest live-feeling feature at zero legal risk.

### Gaps
- Currents API free plan and terms: no results found.
- GDELT update frequency (believed every 15 minutes) not verified in this session.
- Marketaux and Mediastack licence terms on public display not found.

---

## 4. Other free context data ("which risks affect me")

### Takeaway
US federal and EU statistical sources are generally free to reuse with attribution, and are safe for public display. Watch for third-party copyrighted series inside them (FRED S&P series; Eurostat data from non-Eurostat sources).

### Cited Findings
- FRED: public-domain and "Copyrighted: Citation required" series usable with attribution; API notice text required; copyrighted pre-approval series excluded. — [FRED Legal](https://fred.stlouisfed.org/legal/)
- Eurostat: "Reuse of statistical data, metadata, publications... for commercial or non-commercial purposes is authorised provided the source is acknowledged"; data from other sources may not be reused commercially. — [Eurostat copyright notice](https://ec.europa.eu/eurostat/help/copyright-notice)
- OpenFEMA: API free, no registration; terms ask to cite the access date/time and state the product is not endorsed by FEMA; data "as is". — [OpenFEMA Terms](https://fema.gov/about/openfema/terms-conditions); [OpenFEMA developer resources](https://fema.gov/about/openfema/developer-resources)
- USGS: scientific data "considered to be in the public domain" except restricted cases; asks for credit "courtesy of the U.S. Geological Survey"; some web images are not public domain. — [USGS data release FAQ](https://www.usgs.gov/faqs/what-usgs-policy-release-scientific-data-are-any-usgs-products-restricted)
- CISA KEV: available as CSV/JSON with a "License" link on the catalog page (licence text not retrieved). — [CISA KEV catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)

### Inferences
- CISA KEV is a natural match for 10-K cybersecurity risk factors ("vulnerabilities in software used by many companies being exploited now"). As a US federal work it is likely public domain, but confirm via its License link.
- FEMA disaster declarations + USGS earthquakes + NOAA alerts could illustrate "physical/climate risk" for everyday visitors; all are US government works (NOAA not verified this session).

### Gaps
- O*NET / BLS licences, World Bank (believed CC BY 4.0) and NOAA terms: not verified in this session (tool budget).
- CISA KEV licence text not retrieved.

---

## 5. Traps: keys client-side, surprise charges, "personal use only", index data

### Takeaway
The main traps are (1) "personal use only" clauses on nearly every free price/news API, (2) exposing API keys by calling providers from the browser, and (3) S&P/Dow Jones index data restrictions. Surprise charges are unlikely on the free tiers checked (they return errors, not bills), as long as no card is added.

### Cited Findings
- Over-limit behaviour returns errors, not charges: Alpha Vantage returns a notice message ("rate limit is 25 requests per day") — [Portfolio Performance forum](https://forum.portfolio-performance.info/t/alphavantage-quote-trouble/32931); Massive returns HTTP 429 — [apicostcalc (secondary)](https://apicostcalc.com/polygon.html); Mediastack returns `usage_limit_reached` — [apis.io (secondary)](https://apis.io/rate-limits/mediastack/mediastack-rate-limits/).
- Account termination risk: Finnhub "may terminate your password or account or deny you access... without prior notice"; Finnhub requires deleting data when a subscription ends. — [Finnhub ToS](https://finnhub.io/terms-of-service). TradingView may ban users who remove attribution. — [TradingView ToS](https://www.tradingview.com/policies/)
- FRED API keys are for the registered user; notify the Bank if unauthorized use is detected. — [FRED Legal](https://fred.stlouisfed.org/legal/)
- NewsAPI free CORS works only on localhost, so it cannot even run from a production browser. — [NewsAPI pricing](https://newsapi.org/pricing)
- SEC data.sec.gov has no CORS, so must be called server-side. — [EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- S&P 500 reproduction needs S&P DJI written permission. — [FRED SP500](https://fred.stlouisfed.org/series/SP500)
- TradingView widgets send the embedding page URL, symbol and visitor IP to TradingView. — [TradingView widget FAQ](https://www.tradingview.com/widget-docs/faq/general/)

### Inferences
- Any API key must stay in GitHub Actions secrets / Vercel env vars and be used only server-side; a key in client-side Next.js code (`NEXT_PUBLIC_*`) is visible to everyone and would burn the free quota (and possibly break terms by letting third parties use it).
- Never add a payment card to a free-tier account "just in case"; Massive/Twelve Data/Alpha Vantage upgrades are explicit subscriptions, but auto-upgrades are a common pattern elsewhere.
- Free quotas are tiny (Alpha Vantage 25/day; Marketstack 100/month): one nightly batch for 100 companies already exceeds Alpha Vantage free. Any price feature must cache and update at most once a day.
- Recommended overall €0 stack: **SEC EDGAR** (filings, near-live via getcurrent Atom polled server-side) + **TradingView widgets** (prices, attribution kept) + **GDELT** (news, cited) + **FRED public-domain series, USGS, FEMA, CISA KEV, Eurostat** (context, with attribution). Defer any stored raw-price analysis until written permission from a provider (Alpha Vantage first) is obtained.

### Gaps
- Whether each provider's free tier silently requires a card or auto-upgrades: not checked provider by provider.
- No primary source checked for exchange (Nasdaq/NYSE) display-fee rules this session.
