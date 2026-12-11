# Ideas from similar sites (2026-11-23)

> Owner's request: compare Risk Thermometer with websites and apps that do similar things, see what we can bring in, improve and integrate. **This is a menu: nothing here is built yet.** Pick the ones you want and I build them one at a time.
> Every idea is €0 (free tools only). Effort: **S** = one short session · **M** = one or two sessions · **L** = several sessions or a pipeline change.
> Audiences: 🧑‍💼 experts (analysts, recruiters, developers) · 🙋 everyone else.

## Who I looked at

| Site / app | What it is | Why it matters to us |
|---|---|---|
| [Quiver Quantitative, Risk Factors Dashboard](https://www.quiverquant.com/riskfactors/TEL) | Per-company page that highlights big changes and additions in each new 10-K, plus a list of companies that just filed | The closest thing to our company pages |
| [edgar.tools, "risk factors year-over-year diff"](https://app.edgar.tools/mcp/recipes/risk_factors_yoy_diff) | A recipe that compares Item 1A across two 10-Ks and sorts changes into **added, removed and expanded** | Same method as ours; it also reads **removed** risks as a signal |
| [V7 Go 10-K analysis](https://www.v7labs.com/automations/10k-disclosure-analysis), [Octagon SEC comparison](https://skills.sh/octagonai/skills/sec-annual-comparison) | Paid AI tools that flag added, removed and changed text year over year | Shows companies pay for what we do for free |
| [Nasdaq Lens, risk factor drafting](https://www.nasdaq.com/solutions/nasdaq-lens/risk-factor-drafting) | Helps lawyers write risk factors and compare them with **peers** | Peer comparison is a feature professionals value |
| [Bloomberg Law / Brattle study on AI in 10-Ks](https://news.bloomberglaw.com/securities-law/secs-700-increase-in-ai-disclosures-sets-stage-for-litigation) | S&P 500 10-Ks from 2019 to 2024: firms mentioning AI went from 55 to 444, and most AI text moved into Item 1A | Proof that **multi-year trends** make headlines |
| [Simply Wall St, the "Snowflake"](https://support.simplywall.st/hc/en-us/articles/360001740916-How-does-the-Snowflake-work) | One shape per company built from 30 simple checks; colour and size show the result. Warns it is not a buy/sell signal | The best "understand a company in 3 seconds" visual for beginners |
| [Our World in Data](https://ourworldindata.org/how-to-use-our-world-in-data) | Every chart can be downloaded (PNG, SVG, CSV data) and embedded on other sites, under an open licence | Makes data trusted, reused and shared |
| [Scrollytelling roundups](https://flourish.studio/blog/scrollytelling-examples/) and [Distill on interactive articles](https://distill.pub/2020/communicating-with-interactive-articles/) | NYT "Snow Fall", "How You Will Die" (pick your profile, see your result), the scroll vs step debate | How to explain data to non-experts |

## The ideas

### A. From the risk-factor tools (Quiver, edgar.tools, Nasdaq Lens)

1. ✅ **Built 2026-11-24.** **"Just filed" strip on the homepage** (S, 🧑‍💼🙋). Quiver lists companies that filed in the last days. We could show the newest 10-Ks with one line each: "Nvidia filed 3 days ago: 17 new risk paragraphs". The site feels alive and gives a reason to come back. Data already exists.
2. ✅ **Built 2026-11-24** (uses the Emerging word patterns, not AI labels). **"Cooling down": risks companies removed** (M, 🧑‍💼🙋). edgar.tools notes that a removed risk often means the danger went away. We already store removed paragraphs. A new view: "Risks that fewer companies wrote about this year", the opposite of the thermometer. Good news is also news.
3. **"Expanded" as a third kind of change** (M, 🧑‍💼). Besides new and rewritten, mark paragraphs that grew a lot ("+120 words about export controls"). A rewrite that doubles in length says more than a comma change.
4. **Peer comparison on every company page** (M, 🧑‍💼). Nasdaq Lens compares a company with its peers. One line per risk: "Nvidia added AI text. So did 8 of its 12 technology peers" (or "only Nvidia did": that is the interesting part). We already have /compare for two companies; this would be automatic for the whole sector.

### B. From research and news (Bloomberg Law / Brattle)

5. **Five years of history** (L, 🧑‍💼🙋). Their headline ("55 firms → 444 firms") works because it covers 2019 to 2024. We compare only two years. Downloading older 10-Ks for our companies (free from the SEC) would give real long-term trend lines: "AI in risk sections, 2020 to 2026". Strongest idea for LinkedIn and for a master's application, but it changes the pipeline.
6. **A headline number on top of the monthly report** (S, 🙋). One big, shareable fact per month, written like a news title, with the chart that proves it.

### C. From beginner investing apps (Simply Wall St)

7. **A "risk fingerprint" for each company** (M, 🙋). A small shape, like the Snowflake, but for risks: one petal per risk topic, longer = more new text, coloured with our heat scale. Shown on company pages, in the grid tooltip and in compare pages, so two companies can be compared in one look. Must keep their warning: **not a buy or sell signal**.
8. **"In short" box at the top of company pages** (M, 🙋). Three plain sentences: what is new, what is gone, what is unusual compared with peers. AI drafts it, the numbers come from our data, and the AI output is validated like the rest.

### D. From data journalism (Our World in Data, NYT, Distill)

9. **Download buttons on every chart** (S to M, 🧑‍💼). PNG and CSV under each chart, with "Source: Risk Thermometer, SEC filings" and a CC BY licence. Analysts and journalists can reuse our work, and every reuse links back to us.
10. **Embed code** (M, 🧑‍💼). A button that gives a snippet to put our thermometer or a company's risk profile inside another website or blog. Free distribution.
11. **"Data insight" posts** (S each, 🙋). OWID publishes one chart plus three sentences. A small /insights page with one per week ("This week: 6 more companies wrote about tariffs"). Each one is a ready LinkedIn post, which also fixes the "no engagement" problem with something concrete to show.
12. **"Which risks affect me?"** (M, 🙋). Like "How You Will Die": the visitor picks a sector, a job or a few companies they know, and gets their personal risk list in plain words. The friendliest door for non-experts.
13. **A "step by step" option for the scroll film** (S, 🙋). Distill notes that some readers prefer buttons to scroll animations. Add "Next step" buttons under the film, which also helps keyboard users.

### E. Trust and polish (already in our master plan, confirmed by these sites)

14. **Glossary tooltips** (S to M, 🙋). Hover "10-K", "Item 1A", "8-K" to get a one-line explanation (MASTER_PLAN 2b).
15. **"What's new on the site" page** (S, 🧑‍💼). A short public changelog. Recruiters see steady progress; returning visitors see what changed.

## My recommendation: start with these 5

| # | Idea | Why first |
|---|---|---|
| 1 | "Just filed" strip | Small, data ready, makes the site feel live |
| 2 | "Cooling down" (removed risks) | Unique angle, data ready, both audiences |
| 11 | Weekly data insights | Feeds LinkedIn with real content |
| 9 | Download buttons | Cheap, very "professional", earns links |
| 7 | Risk fingerprint | The most memorable visual for non-experts |

Later, when there is time for a pipeline change: **5, five years of history**, the biggest step up in value.

## Notes
- I read these sites through search summaries and their own pages. I did not create accounts or use paid tools. Quiver's per-company pages were only seen from the outside.
- Nothing is copied: each idea is adapted to our own data, look and audiences.

## Simply Wall St homepage, in depth (2026-11-23)

What makes it feel rich when you scroll (seen in the browser, 17,800 px tall page):
- **A real video near the top:** a muted, looping MP4 screen recording of the product (no sound, no controls).
- **Hand-drawn ink characters** (a bull and a bear in suits) between sections: the brand's personality.
- **Explainer diagrams:** for example a waterfall chart, "what your broker tells you" vs. real return, with a hand-drawn arrow.
- **Product pictures in frames:** 7 report charts, each next to a short title (81 images on the page in total).
- **Things appear as you scroll** (fade and slide in), and **colour bands** (cream, then gold, then dark cards).
- Simple line icons for every list item; the same two buttons repeated after each section.

How we could do the same with our data (free, no illustrator):
1. Scroll reveals + colour bands per chapter (S).
2. "Anatomy of one 10-K" diagram: one company's real paragraphs as same / rewritten / new / removed, like their waterfall (M).
3. "What you can read here": live mini previews of our own pages (company, compare, risks, 8-K) instead of screenshots (M).
4. Big section illustrations in the RiskArt pen style (objects and scenes drawn in code), or CC0 hand-drawn people (Open Peeps) if the owner OKs a download (M).
5. Optional: a short muted screen recording of the site (needs a recording tool).
