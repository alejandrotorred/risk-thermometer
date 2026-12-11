# Live design patterns for a static/ISR data site (Risk Thermometer, late 2026)

Research date: 2026-11-24. Scope: which "live" patterns work, which are honest, how to build them on €0 (Vercel Hobby + Supabase Free + GitHub Actions + optional Cloudflare Workers Free), and how fast SEC data really arrives.

## Patterns catalogue: what creates a real-time feeling, with examples and implementation

### Takeaway
A real-time feel comes from three things: (1) visible freshness (timestamps, "updated X min ago"), (2) new items arriving in a feed, and (3) motion that is driven by real data changes. Patterns that move without new data (jitter, extrapolated counters, fake viewer counts) are decoration at best and deceptive at worst.

### Cited Findings
- **Live-updating map / feed (USGS earthquakes):** USGS publishes GeoJSON summary feeds (past hour, day, 7 days, 30 days) that are "Updated every minute". Pages and maps that show quakes simply re-fetch a static JSON file. This is the cleanest model for us: a cached JSON file that is regenerated on a schedule and polled by the browser. — [USGS GeoJSON feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php)
- **Live counters, extrapolated (Worldometers):** Worldometers' own FAQ says the counters are "estimates rather than exact measurements, which would be impossible to obtain in real-time"; a proprietary algorithm "processes the latest data and projections" from UN/WHO-type sources, and accuracy is "the responsibility of the original data providers". So the ticking digits are a projection of an annual rate, not live data. — [Worldometers FAQ](https://worldometers.info/faq); [Worldometers About](https://worldometers.info/about)
- **Election-night needle (NYT):** In 2016 the needle's constant jitter was heavily criticised as producing anxiety without information; the NYT public editor column argued it should be retired. — [CJR: public editor, retire the needles](https://www.cjr.org/cjr_outbox/new-york-times-public-editor-retire-the-election-needles.php); [Business Insider 2016](https://www.businessinsider.nl/new-york-times-election-needle-2016-11)
- In 2018 the NYT added an option to turn jitter off, while warning that turning it off only hides the uncertainty; the managing editor said certain readers "may have a nervous reaction". — [Hot Air quoting NYT](https://hotair.com/headlines/2018/11/06/certain-readers-may-nervous-reaction-n323367); [Washingtonian psychiatrist piece](https://washingtonian.com/2018/11/05/a-psychiatrist-explains-why-the-new-york-times-election-needle-haunts-your-dreams/)
- In 2020 the needle reportedly no longer quivered constantly; it moved only when data changed. — [NBC/AP "Beyond the needle"](https://www.nbcmiami.com/news/politics/the-needle-goes-away-as-probability-experts-assess-2020-race/2311348/); [Nieman Lab election-night coverage 2020](https://www.niemanlab.org/2020/11/bad-polls-fake-news-and-that-damned-needle-heres-how-the-media-covered-a-twisty-election-night/); [Reuters Institute on the 2020 needle](https://reutersinstitute.politics.ox.ac.uk/news/moving-needle-how-new-york-times-aims-guide-readers-through-americas-most-uncertain-election)
- **Fake activity counters ("39 other people are viewing this"):** The FTC's September 2022 staff report "Bringing Dark Patterns to Light" lists false social proof, including false activity messages, as a dark pattern. — [FTC report PDF](https://www.ftc.gov/system/files/ftc_gov/pdf/P214800%20Dark%20Patterns%20Report%209.14.2022%20-%20FINAL.pdf); [Davis+Gilbert summary](https://www.dglaw.com/ftc-staff-report-brings-dark-patterns-to-light/); [Deceptive Design, ch. 17 Social proof](https://www.deceptive.design/book/contents/chapter-17)
- **Event markers on price charts (TradingView):** earnings appear as "E" icons on the x-axis at the report date; green/up for a positive surprise, red/down for negative, grey square when zero or missing; hover shows details; dividends and splits are other toggleable markers under Chart settings > Events. — [TradingView: Earnings](https://www.tradingview.com/support/solutions/43000629790-earnings/); [TradingView: enable/disable event circles](https://in.tradingview.com/support/solutions/43000494799-how-can-i-enable-disable-colored-circles-of-earnings-splits-or-dividends-on-a-chart/)
- Other platforms use the same idea: Fidelity Active Trader Pro uses a square "D" for dividends; TC2000 shows markers for earnings, dividends, splits, news and personal notes. — [Fidelity charts help](https://fidelity.com/trading/help/active-trader-pro/charts); [TC2000 News markers](https://help.tc2000.com/m/125751/l/1871749-news-marker-on-charts)
- Google Finance's original 2006 charts had markers for news events, to show whether a story affected the price; whether the current product still shows them is not confirmed. — [Wikiwand: Google Finance](https://www.wikiwand.com/en/Google_Finance); [BetaNews 2006](https://betanews.com/2006/03/21/google-cashes-in-with-finance-portal)

### Catalogue (pattern / example / how built / €0 cost / honesty verdict)
| Pattern | Example | How it is usually built | Cost on our stack | Verdict |
|---|---|---|---|---|
| Feed of new items with relative times ("2 h ago") | USGS feed, news "latest" lists | Static JSON regenerated on a schedule; client polls; relative time computed in browser from a real timestamp | ~0 (CDN-cached JSON) | Honest if timestamps are the real SEC acceptance time |
| "Last updated X min ago" badge | USGS "updated every minute" | Server writes `generated_at` into JSON; client renders age | 0 | Honest, high value; best single pattern |
| Ticker/marquee of latest events | TV news crawls | CSS animation over the same feed data | 0 | Honest if items are real and dated; decoration if it loops stale items without dates. Must respect `prefers-reduced-motion` |
| Ticking counter | Worldometers | `rate × elapsed time` in JavaScript | 0 | Extrapolated estimate, not live data. Only acceptable if labelled "estimate"; do not use for our data |
| Counter that changes only on new data ("8-K risk events today: 14") | (our own) | Count from DB in the JSON | 0 | Honest |
| Needle/gauge with jitter | NYT 2016 | Random noise added to a model output | 0 | Criticised; jitter without data change = decoration that causes anxiety |
| Event markers on a price chart | TradingView "E" icons | Chart library with annotation layer | 0 if price data is free | Honest if dates are exact and the marker does not imply causation |
| "X people viewing now" | e-commerce | Often fabricated | — | Deceptive (FTC dark pattern). Never |
| Pulse/heartbeat dot ("live") | many dashboards | CSS animation | 0 | Honest only while the data is actually fresh; should turn grey/stop when the pipeline is late |

### Inferences
- For Risk Thermometer the honest "live" kit is: real SEC timestamps, a freshness badge that turns amber/red when the nightly or intraday job is late, a feed that animates only truly new rows in, and counters that change only when the data changes. Avoid any motion that runs when no new data arrived.
- A good rule from the NYT story: "motion = new information". If nothing changed, nothing should move.
- For price-chart markers: use a single "filing" marker type (e.g. an "8-K" or "10-K" pin) on the filing date, with hover text, and phrase it as "filed on" not "caused".

### Gaps
- I did not fetch the NYT's own methodology note on jitter (only secondary reports of it).
- US Debt Clock: no source fetched on whether its digits are extrapolated; widely believed to interpolate between Treasury updates, but unverified here.
- Datawrapper/Nightingale/Flowing Data posts on freshness labels and on "event study" charts for non-experts were not found within the search budget. Event-study visual (price indexed to 100 at filing day, with a shaded "normal range" band from prior volatility) is standard in finance research but I have no citable design example.
- Exact exchange rules for "delayed 15/20 minutes" labels were not fetched; one blog says free-tier stock data often comes with a ~20-minute delay ([tradingviewapi.com blog](https://tradingviewapi.com/blog/how-to-get-free-real-time-stock-data/), weak source).

## Technical options on €0: exact limits

### Takeaway
The cheapest honest design is: a scheduled job writes a small JSON (or updates Supabase), and the browser polls a CDN-cached endpoint every 1–5 minutes. Vercel Hobby cron is once per day (±59 min); Vercel Schedules (beta) allows every 15 min on Hobby with 5,000 runs per period; GitHub Actions allows every 5 min but can be delayed; Cloudflare Workers Free gives 5 cron triggers and 100k requests/day. Supabase Realtime Free is 200 concurrent connections, which is enough for a small site but a hard ceiling.

### Cited Findings
**Vercel Hobby (functions and usage)**
- Function max duration on Hobby: 300 s (5 min) default and max; 2 GB / 1 vCPU. — [Vercel Limits](https://vercel.com/docs/limits)
- Monthly Hobby allotments: Fast Data Transfer first 100 GB; Function Invocations first 1,000,000; Fast Origin Transfer first 10 GB; Active CPU 4 hours; Provisioned Memory 360 GB-hrs; Image transformations 5K; image cache reads 300K, writes 100K. — [Vercel Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines)
- Runtime logs kept 1 hour on Hobby. — [Vercel Limits](https://vercel.com/docs/limits)

**Vercel Cron Jobs (legacy) on Hobby**
- 100 cron jobs per project, minimum interval "Once per day", precision "Per-hour (±59 min)". More frequent expressions fail at deploy with "Hobby accounts are limited to daily cron jobs". Cron Jobs are called "a legacy feature" to be migrated to Schedules. — [Vercel Cron usage & pricing](https://vercel.com/docs/cron-jobs/usage-and-pricing)

**Vercel Schedules (beta, new) on Hobby**
- Hobby: most frequent cron "Every 15 minutes", jitter window "Always 15 minutes", 1,000 schedules per team, up to 5,000 runs per billing period (scheduled + manual), 500 dynamic schedules; over the limit, runs are skipped until the next period (blocked, not billed). Beta: limits may change. — [Vercel Schedules Limits](https://vercel.com/docs/schedules/limits)
- Arithmetic: every 15 min = 96 runs/day ≈ 2,900/month, under 5,000. Every 15 min only on weekdays 6am–10pm ET ≈ 64/day ≈ 1,400/month.

**Vercel WebSockets / SSE**
- Current Vercel realtime docs say Functions now serve WebSockets natively (public beta, reportedly from 22 June 2026); older Vercel community answers say WebSockets are not supported, so sources conflict by date. SSE is recommended for one-way server-to-client streams, but streams are bounded by function max duration. — [Vercel realtime docs](https://vercel.com/docs/solutions/realtime); [Vercel KB on WebSockets](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections); [Vercel: WebSocket vs SSE](https://vercel.com/i/websocket-vs-server-sent-events); [Classmethod beta test](https://dev.classmethod.jp/en/articles/vercel-functions-websocket-public-beta-verification/); contradicted (older) by [Ably, May 2026](https://ably.com/topic/ai-stack/websockets-on-vercel-why-serverless-functions-cant-host-them) and [vercel/community #422](https://github.com/vercel/community/discussions/422)

**Supabase Realtime Free**
- Concurrent connections 200; messages per second 100; channel joins per second 100; broadcast payload 256 KB; Postgres-changes payload 1,024 KB. — [Supabase Realtime limits](https://supabase.com/docs/guides/realtime/limits)

**GitHub Actions schedule**
- "The shortest interval you can run scheduled workflows is once every 5 minutes." Runs "can be delayed during periods of high loads", including the start of each hour. In public repos, scheduled workflows are disabled after 60 days with no repository activity. — [GitHub Docs: events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)

**Cloudflare Workers Free**
- 100,000 requests/day (reset midnight UTC, Error 1027 over limit); 10 ms CPU per HTTP request; 5 Cron Triggers per account; cron 10 ms CPU, up to 15 min wall time; 50 subrequests per request. — [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/)

**Free stock price data (for "price next to risks")**
- Alpha Vantage free: about 25 requests/day (some sources add 5/min). Finnhub free: 60 calls/min; has a WebSocket, limits not confirmed. Free-tier data is often delayed. All from third-party blogs, not provider pages. — [Macroption: Alpha Vantage limits](https://www.macroption.com/alpha-vantage-api-limits/); [stockfeed: Finnhub provider](https://fuzzyalej.github.io/stockfeed/providers/finnhub); [DEV: free stock APIs 2026](https://dev.to/tildalice/free-stock-apis-2026-setup-cost-rate-limits-tested-2o34)

### Inferences
- **Recommended architecture (€0):** GitHub Actions (every 15–30 min on weekdays during EDGAR hours) or Cloudflare Worker cron fetches the EDGAR latest-filings / submissions data, writes new 8-K events to Supabase, then calls Next.js on-demand revalidation (`revalidateTag`) for a `/api/live.json` route. Browser polls that cached route every 60–120 s with `If-None-Match`/SWR, and animates only new IDs. Cost: one function invocation per revalidation, CDN hits for polls.
- Poll math: 1,000 visitors/day × 10 min each × 1 poll/min = 10,000 CDN requests/day ≈ 300k/month, tiny vs 100 GB transfer if JSON is a few KB. If the polled route is dynamic (not cached), each poll is a function invocation: 300k/month is still under 1M, but caching is safer.
- Supabase Realtime is attractive (push new rows directly), but 200 concurrent connections is a hard ceiling: a LinkedIn spike could hit it. Use polling as the default and Realtime only as an optional enhancement, or not at all.
- WebSockets/SSE on Vercel add complexity and long-running function time (Active CPU 4 h/month allotment) for data that changes every few minutes at most. Not worth it.
- Vercel Schedules beta (every 15 min) is a possible all-Vercel option, but "beta" and 15-min jitter make GitHub Actions or Cloudflare cron equally good; GitHub Actions is already in the stack.
- **Cost flags:** none of the free tiers above auto-bill on Hobby/Free (Vercel Schedules Hobby blocks rather than bills). Watch: Supabase egress/DB size and Vercel Active CPU if any route becomes dynamic; Cloudflare 100k/day cap. Hobby is meant for personal, non-commercial use (from general knowledge of Vercel terms; not fetched here) — fits this project.

### Gaps
- Vercel Hobby "Edge Requests" and ISR read/write allotments were not in the fetched tables (the page now lists Fast Data Transfer, invocations, CPU, memory). Check the Vercel usage dashboard.
- Supabase Free monthly Realtime message quota and egress quota were not on the limits page fetched.
- Finnhub WebSocket free limits and Alpha Vantage limits should be confirmed on provider pages. Exchange licensing for redistributing even delayed prices on a public site was not researched; free APIs' terms may forbid public display. This is a real risk before showing prices.
- An unverified third-party claim of a 10 s SSE timeout on Vercel was not confirmed in Vercel docs.

## How fast SEC data really arrives, and what "live" is honest for us

### Takeaway
EDGAR is genuinely near-real-time: the submissions API updates with under one second of processing delay, filings arrive 6:00–22:00 ET on weekdays, and 8-Ks are the second most common form. So a site that refreshes every 5–15 minutes during EDGAR hours can honestly say "updated every 15 minutes; filings appear within ~15 min of SEC acceptance". Outside those hours and on weekends nothing new arrives, and the site should say so instead of faking motion.

### Cited Findings
- EDGAR accepts filings 6:00 a.m.–10:00 p.m. ET, Monday–Friday, except federal holidays. Most submissions started after 5:30 p.m. ET get the next business day's filing date; some forms (3, 4, 5, 144 and others) are exempt. — [SEC: Determine the status of my filing](https://www.sec.gov/page/edgar-how-do-i-determine-status-my-filing)
- EDGAR APIs "are updated in real-time as filings are disseminated"; submissions API typical delay "less than a second", XBRL APIs "under a minute", possibly longer at peak; bulk ZIPs rebuilt nightly about 3:00 a.m. ET. — [SEC EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- Form 8-K is consistently the second most filed form after Form 4; about 11% of all EDGAR filings in 2022. — [sec-api.io trends 1994–2022](https://sec-api.io/resources/analyzing-sec-edgar-filing-trends-and-patterns-from-1994-to-2022)
- The SEC (DERA) publishes yearly filing counts by form type since 1993 (CSV, updated quarterly) — authoritative source for exact 8-K and 10-K totals. — [SEC DERA EDGAR filing counts](https://www.sec.gov/about/dera_edgarfilingcounts)
- Older data point: about 58,400 Form 8-Ks in the SEC fiscal year ended 30 Sept 2003. — [Compliance Week](https://complianceweek.com/this-side-of-caution-new-regs-prompt-8-k-increases/6977.article)

### Inferences
- If yearly 8-K volume is in the tens of thousands, that is very roughly 200+ 8-Ks per business day across all items; risk items (1.05, 4.02, 1.03, 4.01, 3.01) are a small fraction, so the "risk events" feed may get only a handful per day. Honest design: show "N risk events today" and the time of the last one, not a busy-looking ticker. Verify exact numbers with the DERA CSV and our own DB.
- 8-Ks cluster after the 5:30 p.m. cutoff and around market open/close in practice (not cited here); a check every 15 min from 06:00–22:00 ET captures them with ≤15 min lag.
- Large accelerated filers with December year-ends file 10-Ks by roughly late February/early March (60-day deadline), so 10-K changes for our 100 companies will cluster then; the rest of the year the 10-K section is mostly static. This is known regulation but not cited in this research round.
- Honest "live" claims we can make: "8-K risk events: checked every 15 minutes during SEC hours (6am–10pm ET, weekdays). Last check: 14:05 ET. Last new event: 13:42 ET." Price moves next to filings should be labelled with their delay and source.
- Rate limits: SEC fair access is 10 requests/second with a User-Agent (project rule in CLAUDE.md); a 15-minute poll of the latest-filings feed uses a few requests per run, far below that.

### Gaps
- Exact current 8-K counts per day and the monthly 10-K seasonality chart were not extracted (DERA CSV not downloaded; sec-api monthly chart figures not visible).
- No source fetched on the "latest filings" Atom/RSS feed update frequency (the APIs page did not describe it).
