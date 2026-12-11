# Finance, filing and market-data products: features a free risk-disclosure site could adapt (late 2026)

Research date: 2026-11-24. About 20 searches and page fetches. Many sources are affiliate review sites; where a fact comes only from them it is marked "(secondary)". Nothing here needed a sign-up.

## Which features make people come back daily (watchlists, alerts, feeds, streaks)?

### Takeaway
The return loop is nearly always the same: **follow a list of companies, get told when something new is filed or happens, then see it in a homepage feed**. Free tiers usually include a watchlist and a feed. Alerts are the part companies most often charge for. "Trending now" bars and lists that refresh every few minutes give a cheap feeling of activity. No product in this scope used streaks or gamification.

### Cited Findings
- **BamSEC**: companies on a watchlist send email alerts for new filings and transcripts, and the homepage has a customizable "Documents Feed" — [BamSEC help: getting started](https://help.bamsec.com/docs/getting-started); BamSEC emails users whenever a watched company's filing reaches EDGAR — [Hudson Labs vs BamSEC](https://www.hudson-labs.com/blog/hudson-labs-vs-bamsec)
- **Last10K**: lists email alerts on new SEC filings, redline/blackline comparison of a 10-K/10-Q against another filing, sentiment labels from the latest 10-K/10-Q, and PDF/Word/Excel export. It has a "Try for FREE" option, but the page does not say which parts are free — [last10k.com](https://last10k.com/)
- **Quiver Quantitative homepage**: has a "Trending Now" ticker bar (stocks plus politician profiles), "Trending Now On Quiver" cards, and a dated "Latest Insights" news feed (for example insider purchases dated 23 Nov 2026) — [quiverquant.com](https://www.quiverquant.com/)
- **Quiver free vs paid**: free "Visitor" plan includes live Congress trading, insider trading, government contracts, lobbying, patents, app ratings and Google Trends data. Premium ($25/month or $300/year) adds **Alerts, a customizable watchlist**, screener, backtesters, a "Smart Score", a politician portfolio leaderboard and data export — [quiverquant.com](https://www.quiverquant.com/)
- Quiver's menu also has datasets close to "risk" that we could link to or copy as ideas: **Layoffs (WARN notices)**, Corporate Lobbying, Government Contracts, Revolving Door, Executive Compensation, Risk Factors — [quiverquant.com](https://www.quiverquant.com/)
- **Unusual Whales**: a free account gives access to a Congressional trading tracker that adds disclosures "as soon as they are released". Alerts on chosen politicians, tickers or trade sizes go out by email, Discord webhook or API — [Unusual Whales: real-time politician trade tracker](https://unusualwhales.com/lp/real-time-politician-trade-tracker), [Unusual Whales: congressional alerts](https://unusualwhales.com/lp/congressional-trade-alerts-subscription). Free tier described as "delayed data (15-20 min), limited alerts" (secondary) — [NexusFi](https://nexusfi.com/d/data-providers/unusual-whales/). Its own guide warns that disclosures are lagged and should be a research input, not a copy-trading signal — [Unusual Whales guide](https://unusualwhales.com/guides/best-congressional-trading-trackers)
- **Stocktwits**: the trending tab shows the most discussed symbols and **updates every 5 minutes**. "Most active" ranks by 24h message volume, and a "watchers" tab ranks by new watchers. A trending bar shows the top 10 tickers in real time — [Stocktwits help: trending bar](https://help.stocktwits.com/trending-bar). Message volume is a 0–100 score over 24h. Sentiment is the share of bullish vs bearish tags users put on their own posts, not text analysis — [Howard Lindzon](https://www.howardlindzon.com/p/stocktwits-unique-sentiment-data-new-markets-pages-displaying-hundreds-trending-active-watchedticker), [Stocktwits sentiment chart API docs](https://firestream-portal.stocktwits.com/documentation/sentiment-chart). A newer feature uses AI to explain why a symbol is trending (promotional source, unverified) — [Interactive Brokers campus](https://www.interactivebrokers.com/campus/?p=215177)
- **Google Finance (Aug 2025 AI redesign)**: AI chatbot with links to sources, a **live news feed**, and advanced charts — [Google blog](https://blog.google/products-and-platforms/products/search/google-finance-ai/), [TechCrunch](https://techcrunch.com/2025/08/08/google-tests-revamped-google-finance-with-ai-upgrades-live-news-feed/embed). Late 2025 added live earnings-call audio, synced transcripts and AI summaries, plus **a banner when a watchlist company has a live earnings call** — [Google blog: new AI features](https://blog.google/products-and-platforms/products/search/new-google-finance-ai-deep-search/), [Android Authority](https://www.androidauthority.com/google-finance-earnings-feature-3612127)
- **Yahoo Finance**: watchlists, charts and alerts are free. "Unlimited custom price alerts" begins at the paid Bronze tier, so free alerts have a limit — [Yahoo help: subscription plans](https://help.yahoo.com/kb/SLN29276.html)
- **Finviz**: news is free, collected from many sources (PR Newswire, MarketWatch, Bloomberg, WSJ, etc.). Elite adds alerts for price, insider, ratings, news and **SEC filings** (secondary) — [FinMasters review](https://finmasters.com/finviz-review/), [StockBrokers.com](https://stockbrokers.com/review/tools/finviz)
- **SEC EDGAR full-text search**: covers filings since 2001 with filters for date range, form type, entity and location, plus CSV export. The search page shows **no RSS or alert option** — [sec.gov/edgar/search](https://www.sec.gov/edgar/search/)
- **sec-api.io**: a real-time Stream API (WebSocket `wss://stream.sec-api.io`) pushes filing metadata, including 8-K item numbers, the moment a filing is published. It needs an API key and an active plan — [sec-api.io stream docs](https://sec-api.io/docs/stream-api)

### Inferences
- The habit loop people pay for is "a list of companies I follow, plus an alert". A free site can give the **watchlist without accounts** (stored in localStorage) and alerts through **RSS/Atom feeds per company and per topic**. EDGAR search has no alerts, so "RSS for a company's new risk events" fills a real gap at €0.
- A free **weekly email digest** is possible later (for example on the Resend or Buttondown free tiers), but that means collecting emails and handling privacy and GDPR. RSS has neither problem. This needs the owner's approval before anything is built.
- "Trending" is the cheapest way to feel live. Risk Thermometer could show **"Trending risks this week"**: topics ranked by the number of new 8-K events plus new or changed 10-K paragraphs, like Stocktwits's 24h volume ranking. It can be computed nightly from data we already have.
- Google's "banner when a watchlist company has a live event" maps onto a **banner when a company you follow filed an 8-K or a new 10-K since your last visit**, using localStorage for "last visit". Free.
- An "AI explains why it's trending" line maps onto a one-sentence LLM summary of why a topic is rising. It must go through `llm_client` and only cover new data.
- Quiver's WARN-notice layoffs data comes from free state WARN notice sites. It could become a future "labour risk" feed (more scraping work).

### Gaps
- Exact Stocktwits trending formula, exact free alert limits at Yahoo, and the free/paid split on Last10K were not confirmed.
- No product in scope uses streaks or badges, so there is no evidence either way that streaks would work for this audience.
- Whether sec-api.io's free key includes the stream was not confirmed. EDGAR's own free "latest filings" Atom feed is the €0 option (not re-checked in this session).

## How do these tools mark events (earnings, filings, news) on price charts?

### Takeaway
The common pattern is **small round markers on the time axis with a letter or icon (E = earnings, D = dividend, S = split)**. The user can switch them on and off in an "Events" settings tab, and they are hidden when the chart is too compressed. TradingView also links a calendar of upcoming events to the chart. Filing and risk events on charts are rare in free tools, which is a gap we can fill.

### Cited Findings
- **TradingView**: chart settings have an **Events tab** to show or hide Dividends, Splits and Earnings as coloured circles. They are hidden on heavily compressed charts so the chart stays readable — [TradingView support: coloured circles](https://in.tradingview.com/support/solutions/43000494799-how-can-i-enable-disable-colored-circles-of-earnings-splits-or-dividends-on-a-chart/), [TradingView support: labels not displayed](https://in.tradingview.com/support/solutions/43000557641)
- **TradingView Calendar**: Economic, Earnings, Dividend and IPO calendars. From the Events tab, stocks can show dividends, splits and earnings/revenue reports, and other symbols can overlay global economic events (FOMC, jobs reports) — [TradingView support: Calendar](https://www.tradingview.com/support/solutions/43000707391)
- TradingView's Charting Library (a developer product) uses "marks": circles attached to a bar, each holding one character — [TradingView charting library docs: Marks](https://br.tradingview.com/charting-library-docs/v24/ui_elements/Marks)
- Fidelity Active Trader Pro uses a circle with "S" for splits and a square with "D" for dividends, so symbols differ between platforms — [Fidelity help: charts](https://fidelity.com/trading/help/active-trader-pro/charts)
- YCharts lets users show events on fundamental charts — [YCharts knowledge base](https://go.ycharts.com/knowledge-base/how-to-view-events-in-fundamental-charts)
- TC2000 advertises "see how price reacts to various events" with news plotted on charts — [TC2000](https://www.tc2000.com/landing/news)
- Google Finance's 2025 redesign added technical indicators, historical overlays and sector comparisons. No source confirmed news markers on its price chart — [Business Today](https://www.businesstoday.in/technology/news/story/google-finance-launches-ai-powered-overhaul-with-advanced-charts-and-real-time-market-insights-489421-2025-08-14)

### Inferences
- Risk Thermometer could add a **company timeline**: a simple line (stock price, or no price at all) with markers for **10-K filed (K), risk 8-K events (coloured by type: cyber, restatement, auditor change...), and big risk-section changes**. Use the TradingView approach: a legend whose markers can be toggled, and hiding when crowded.
- Price data is the hard part. Free daily prices exist (for example the Stooq CSV, or Alpha Vantage's free tier with tight limits), but terms and reliability vary. A version **without prices** (event timeline only) costs nothing and avoids licensing problems. Flag: any intraday or real-time price would need paid data.
- A free **"Upcoming" calendar**: likely 10-K filing windows, estimated from each company's fiscal year end plus the SEC deadline (60/75/90 days by filer size). This gives "what to expect next week", the same forward-looking hook as TradingView's earnings calendar.

### Gaps
- Not verified: how Yahoo, Seeking Alpha and Koyfin draw news or filing markers on their charts (no source fetched).
- No free tool found that puts **risk-factor changes** on a price chart. That looks like an open niche, but it is not proven.

## Which tools show risk factors or filings to non-experts, and how?

### Takeaway
Almost none are built for beginners. Filing tools (BamSEC, Last10K, AlphaSense, edgar.tools) are built for analysts: redlines, table extraction, synonym search. Beginner-friendly products (Google Finance, Yahoo, Stocktwits) avoid filings and use news, AI chat and crowd mood instead. The closest beginner patterns are **colour maps (Finviz), one-word sentiment labels (Last10K), and AI summaries with sources (Google)**.

### Cited Findings
- **Finviz maps** (free, delayed 3–5 min): new maps include drawdown from the 52-week high, gain from the 52-week low, market-cap groups, theme maps (for example AI sub-themes instead of sectors) and an **Insider Buying & Selling Map: blue = buying, red = selling, "the deeper the color, the larger the activity", over the last 6 months** — [Finviz blog: new maps](https://finviz.com/blog/new-stock-market-maps-for-market-cap-52-week-highs-lows-themes-and-insider-trading), [Finviz blog: heatmap indexes](https://finviz.com/blog/evolving-the-heatmap-dow-jones-nasdaq-100-russell-2000-and-more)
- **BamSEC**: Document Comparison marks additions and removals in the browser. "Similar Tables" pulls the same table from past filings. Any table downloads to Excel — [BamSEC help](https://help.bamsec.com/docs/getting-started), [TrustRadius](https://www.trustradius.com/products/bamsec/details)
- **AlphaSense**: "Smart Synonyms" widens a search with context-aware synonyms (for example "revenue" also finds "sales" or "turnover"). Covers filings from 68K+ companies, plus transcripts and press releases. Enterprise-priced — [AlphaSense blog: Smart Synonyms](https://alpha-sense.com/blog/product/alphasense-smart-synonyms), [AlphaSense help](https://help.alpha-sense.com/hc/en-us/articles/41638748605587-Smart-Synonyms). No public page found on an AlphaSense 10-K redline tool.
- **Last10K**: sentiment label on the latest 10-K/10-Q, plus a redline of whole filings — [last10k.com](https://last10k.com/)
- **Macrotrends**: free, very long history (for example Alphabet revenue 2003–2025) on simple one-metric pages with a chart, a table and growth rates. Paid tier advertises 40 years and unlimited export — [Macrotrends Alphabet revenue](https://pro.macrotrends.net/stocks/charts/GOOG/alphabet/revenue), [TIKR blog: free growth-trend tools](https://www.tikr.com/blog/the-best-free-tools-to-analyze-a-stocks-growth-trends)
- **Google Finance**: AI answers to plain-language questions, with links to sources — [Tom's Guide](https://www.tomsguide.com/ai/google-finance-gets-ai-makeover-heres-how-to-try-the-new-chatbot-real-time-data-and-smarter-charts)
- **sec-api.io** exposes 8-K item numbers (1.03 bankruptcy, 3.03, 5.02, 9.01...) as raw codes. Third-party actors sell "readable categories" built on top — [sec-api.io stream docs](https://sec-api.io/docs/stream-api), [Apify 8-K material event monitor](https://apify.com/datasignalslab/sec-8k-material-event-monitor)

### Inferences
- **Map colours**: copy Finviz's insider map logic for a **"Risk map" treemap of our 100 companies**. Box size = market cap (free from SEC XBRL `dei:EntityPublicFloat`, or a static list). Colour = share of risk text that is new or rewritten this year, or the number of risk 8-Ks in the last 6 months. Deeper colour means more change. One look tells a beginner "who is changing their warnings most".
- **Macrotrends approach**: one URL per company per topic (for example `/company/AAPL/topic/cybersecurity`), with a long-history chart of that topic's share of the risk section, a small table and a plain sentence. These pages are simple, rank well in search engines, and are easy to share.
- **Plain-language 8-K labels** are something companies sell (raw item codes to readable categories). We already do this for all US companies for free, so the homepage should say so clearly.
- **Last10K-style one-word labels**, e.g. "More worried / Same / Less worried" per company per year, built from the share of added vs removed risk text. Simple for beginners, and still backed by the diff for experts.
- **Smart Synonyms idea at €0**: a search box over risk paragraphs that maps everyday words to our 17 topics (for example "hackers" → Cybersecurity, "tariffs" → Trade/geopolitics) with a small hand-made synonym list. Embeddings already in the pipeline could support semantic search later.

### Gaps
- OpenBB, Koyfin, TIKR, Fintel, Reuters and Bloomberg free pages were not checked for risk-factor features. Searches for those were skipped to stay within the time budget. Fintel's filing features are unconfirmed.
- No source shows how beginners actually use filing tools (no user studies found).

## What do they put behind paywalls vs give free (tells us what is valued)?

### Takeaway
Free across the board: **delayed data, maps, news feeds, basic watchlists, raw dataset views**. Paid across the board: **alerts (or unlimited alerts), real-time data, export/download, screeners with saved filters, backtests, scores/ratings, and deep history**. So what people value most is *being told quickly* and *a ready-made verdict or score*. A free site that gives alerts (via RSS) and a plain verdict, with sources, offers what others charge for.

### Cited Findings
- **Finviz**: free = maps, heatmaps, news, screener (delayed 3–5 min, with ads). Elite (about $39.50/month or $299.50/year; sources disagree) = real-time, alerts, intraday charts, export, backtesting, no ads (secondary) — [FinMasters](https://finmasters.com/finviz-review/), [SmartAsset](https://smartasset.com/investing/finviz-stock-screener-review)
- **Quiver**: free = live dataset views. Premium $25/month = alerts, watchlist, screener, backtesters, Smart Score, leaderboard, export — [quiverquant.com](https://www.quiverquant.com/)
- **Seeking Alpha**: free = limited articles, then a paywall. Quant Ratings and Factor Grades are Premium only (about $299/year; one 2026 review says $239). PRO is about $2,400/year (secondary) — [Financer review](https://financer.com/invest/seeking-alpha-premium-review/), [StockAnalysis review](https://stockanalysis.com/article/seeking-alpha-review)
- **Yahoo Finance**: free = charts, watchlists, alerts (limited). Bronze = unlimited price alerts. Gold is about $39.95/month (secondary) — [Yahoo help](https://help.yahoo.com/kb/SLN29276.html), [The Smart Investor](https://thesmartinvestor.com/investing/yahoo-finance-silver-vs-gold)
- **Koyfin**: free tier has a screener, watchlists and charts, with about 2 years of financials (secondary). Paid Plus $39 and Pro $79 per user/month (sources differ) — [TraderHQ](https://traderhq.com/koyfin-vs-tikr/), [QuantRoutine](https://quantroutine.com/tools/tikr-vs-koyfin/)
- **TIKR**: free tier is very limited: US stocks only, about 3 years of data. Paid from about $20–25/month (secondary) — [QuantRoutine](https://quantroutine.com/tools/stockanalysis-vs-koyfin-vs-tikr/), [TIKR blog](https://www.tikr.com/blog/the-best-free-tools-to-analyze-a-stocks-growth-trends)
- **Macrotrends**: free long history. Paid = 40 years plus unlimited export — [TIKR blog](https://www.tikr.com/blog/the-best-free-tools-to-analyze-a-stocks-growth-trends)
- **Unusual Whales**: free account with limited, delayed features. Paid from about $50/month (secondary) — [Unusual Whales guide](https://unusualwhales.com/guides/best-congressional-trading-trackers)
- **Capitol Trades**: a free Congress tracker with no paywall, cited as the free competitor — [Unusual Whales vs Capitol Trades](https://unusualwhales.com/vs/capitol-trades)
- **sec-api.io real-time stream**: needs a subscription — [sec-api.io docs](https://sec-api.io/docs/stream-api)

### Inferences
- **Free downloads (CSV per topic or company)** are a feature competitors charge for. They also build trust with experts. Easy to add from Supabase at build time.
- **Free "alerts" via RSS/Atom** (per company, per topic, per 8-K event type) is the €0 version of the most-paywalled feature.
- **A plain-language score or verdict with sources** (for example "Risk change: High", linked to the exact changed paragraphs) is the free version of Seeking Alpha Quant Ratings or the Quiver Smart Score. It must be labelled as descriptive, never "buy/sell", to avoid looking like investment advice.
- **"Delayed but honest"**: everyone gives delayed data for free. Our nightly batch is fine if the site shows "updated X hours ago" clearly. A visible timestamp still makes the site feel alive.
- Things to avoid: real-time prices, intraday charts, analyst ratings and transcripts. These need paid data or licensing.

### Gaps
- Official pricing pages for Finviz, Seeking Alpha, Koyfin and TIKR were not fetched, so prices come from review sites and may be out of date.
- Reddit/HN threads about what users love were not searched in this session (time budget). This is a clear gap for user-voice evidence.
