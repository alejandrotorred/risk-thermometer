# Prompt: deep research for the next website features (written 2026-11-24)

Copy everything below the line into a new chat.

---

Read `CLAUDE.md`, `docs/master-plan.md` (section 2b, two audiences), `docs/proposals/2026-11-24-next-suggestions.md` and `docs/research/ideas-from-similar-sites.md` first. Then do a **deep, thorough research pass** (use the deep-research skill and web search, several sources per question) to find what Risk Thermometer is missing and what would add the most value. Build mode: be concise with me, but the research itself must be exhaustive.

**The goal.** The site must be useful for **everyone at the same time**: a regular person with no finance background, AND an analyst or expert. Not a dumbed-down site and not an expert-only tool. I liked the idea "Which risks affect me?" (pick your job, sector, city/country or companies you know, get a plain-language risk list). Look for more ideas in that spirit: personal, useful, easy to start, deep if you want to go further.

**I also want the site to feel LIVE.** Things that move and update in the moment, so a visitor sees it is alive right now: for example live or near-live stock price moves next to the risks companies wrote about (does the price react when a company files a new risk or an 8-K?), a live ticker or feed, filings arriving as they happen, counters that update, interactive charts you can play with. Research how other sites create that "live" feeling and which of those we can build.

**What to research (cover all of these):**
1. **Similar and adjacent products**, beyond the ones already in `docs/research/ideas-from-similar-sites.md`: risk and filing tools (EDGAR tools, AlphaSense, Sentieo, Quiver, Unusual Whales, Finviz, Koyfin, OpenBB, TIKR, Seeking Alpha, Yahoo Finance, Google Finance, TradingView), news and data journalism (FT, Bloomberg graphics, Reuters graphics, The Pudding, Our World in Data, Visual Capitalist), consumer finance and education apps (Robinhood Learn, Simply Wall St, Public, Investopedia), and "personal risk" tools (weather, health, cost-of-living or job-risk calculators, "will AI take my job" sites). For each: what they do, what makes it useful or sticky, what we could adapt.
2. **"Live" patterns**: real-time tickers, streaming feeds, live counters, "just happened" alerts, maps that update, animations driven by real data. Which ones feel honest and useful, and which are just decoration.
3. **Free live data we could use with €0**: free stock price sources and their limits (rate limits, delay, terms of use, whether display on a public site is allowed), SEC EDGAR real-time feeds (RSS, the full-text search, the submissions API), free news APIs. Be precise about what is really free and what the terms allow. Flag anything that could cost money or break terms.
4. **Features for everyday people**: plain-language explanations, personalisation ("affects me"), quizzes or "guess before you see" moments, stories, comparisons with things people know.
5. **Features for experts**: data downloads, APIs, alerts, peer comparison, event studies (price reaction around filings), methodology transparency.
6. **Legal and honesty limits**: we are not financial advisers. What wording and design keep "risk education" clearly separate from "investment advice", especially if we show stock prices.

**What to deliver:**
- A file `docs/research/live-and-for-everyone.md` (plain English, short sentences): who you looked at (table with links), then a ranked list of 15–25 concrete ideas. For each idea: what it is, who it helps (everyday / expert / both), how it feels live or interactive (if it does), the free data source, effort (S/M/L), and risks (cost, terms, honesty).
- A top 5 recommendation, with "Which risks affect me?" evaluated properly (how to build it with our data, what inputs the visitor gives, what they get back).
- Do not build anything yet and do not install or sign up for anything. Ask me before any download, account or paid tool. I pick the ideas, then we build them one at a time.
