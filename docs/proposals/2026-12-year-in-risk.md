# Proposal: "2026: The Year in Risk" (/year/2026)

Year-end page, one fact per screen, for everyone and for experts. Ship before the last week of December
(LinkedIn post #4). Status: first version built 2026-12-11 (not pushed); clickable redesign preview 2026-12-12 in `docs/design/previews/year-2026-preview.html` (owner likes it). Plan for the next session at the end of this file.

## Data it needs
- Year over year per topic: needs last year's 10-K paragraphs labelled. 2026-12-11: 2,812 unchanged/minor
  paragraphs got their twin's labels (copy, no AI); 1,446 changed/removed ones via `relabel.py --prior --save`
  (~145 AI requests on gemini-3.5-flash-lite, about 30% of its free daily limit; free-tier-guardian: fits).
- 8-K events: only since 2026-11-09 (start of the live watch). Not on this page unless backfilled (owner decision).
- Commonness (rare sentences): already in the database.

## Screens (5)
1. **Hero = risk of the year.** "2026's risk of the year: [topic]. [n] of [N] big US companies added new
   warnings about it." Under it: "Here is what else got hotter, and what cooled down."
2. **Rising and falling:** slope chart, last 10-K vs the one before, share of companies that mention each topic.
   Top 3 up and top 3 down highlighted, the rest grey. Sector switch (All, AI hardware, ...).
   One calm line, said once: "More companies writing about a risk doesn't mean it got worse. It means their
   lawyers think it now needs to be said." Each top-3 rising topic: "What this means for you" link.
3. **The rarest new sentence of the year:** from a rising topic, read by a human before publishing (rare can mean
   odd legal wording), with company and link.
4. **What to watch in 2027:** 3 topics that grew fastest in the newest filings, each with "why it matters".
5. **How we measured + share:** "Annual reports filed in the last 12 months vs the one before", "Not a buy or sell
   signal", link to /method. Footer counter: paragraphs read, 10-Ks compared.

Cut after review: "who rewrote the most" (repeats the homepage Nvidia wall), AI hardware as its own screen
(now a sector switch), 8-K moments (data starts Nov 9).

## Rules
- One N of companies, the same as the homepage. Ranks and "X of Y companies", no false decimals.
- Share cards: 2 at most (risk of the year; 3 up / 3 down), generated on request (no build-time images: Vercel storage).
- EN + ES, display name from the config file, `bilingual-copy-checker` after the text is written.

## 2026-12-12: where we are, and the agenda for the next session

**Done.** Preview with real data: guess first → AI spotlight → 17-risk race → 10-K calendar →
warned vs happened (our 72 companies' 8-Ks from `company_filings`: 889 in 2026, 5 serious; Amgen
doubled cyber text in Feb, reported a material cyberattack Jul 31) → rarest sentence → 2027 watch.
Owner decisions: risk of the year = Laws (41 of 72); AI gets its own "fastest-growing" section.

**Agenda (owner asked for a recommendation on each):**

1. **Where to publish.** Options:
   - A. Homepage: a temporary "2026 in risk" band near the top (until ~Jan 31), linking to `/year/2026`;
     after that the link moves to the footer index. The page stays forever as an archive.
   - B. Only the page, promoted from LinkedIn.
   - C. A + an extra chapter (idea 3 below) as `/year/2026/world`.
   - Proposal to discuss: **A now, C if the extra chapter is ready by ~Dec 20.**
2. **LinkedIn.** Ideas: a PDF carousel (document post) of 6–8 slides taken from the page (risk of the
   year, AI tech vs everyone else, Amgen warned → happened, the guess); or a 30–45 s scroll video with
   `npm run demo`. Text: short and plain (memory: LinkedIn post style). Timing: before the
   Christmas week. One post, page link in the first comment or the post itself.
3. **Extra chapter: "What companies said vs what the world talked about".** Owner's idea: compare the
   risks companies wrote about with the risks that were loudest in 2026 (tariffs, wars, AI,
   blockades...). Possible free data, to check tomorrow (ask before using any new service):
   - Wikipedia page views (official free API, per article per day): public attention per topic.
   - GDELT (free news database, no key): number of news articles per theme per month.
   - A short timeline of the year's big events, each with a source and checked by the owner. Do not
     write it from memory.
   - Our own data: 10-K change per topic (have), 8-K events (have for our 72 companies; all-US 8-Ks
     need a one-time 2–3 h download).
   Possible visual: map each of the 17 risks to 1–3 news searches, then a chart with x = change in news
   attention, y = change in 10-K text. Four corners: "both hot", "companies ahead of the news",
   "news ahead of companies", "quiet". Plus a month strip with the big events above the 8-K lane.
   Can be extra material (its own page or a final chapter), without changing the current page.
4. **Then build:** real page from the preview (live data), Spanish, `/criterio`, `bilingual-copy-checker`,
   `pre-push-reviewer`, push (6 commits waiting).

**2026-12-12 night: prepared for review.** Plan page `docs/design/previews/year-2026-plan.html`;
extra chapter preview `docs/design/previews/year-2026-world-preview.html` (data: `pipeline/world_attention.py`);
LinkedIn carousel + post draft in `private/linkedin/week-4-draft/`.
