# Proposal: "2026: The Year in Risk" (/year/2026)

Year-end page, one fact per screen, for everyone and for experts. Ship before the last week of December
(LinkedIn post #4). Status: reviewed by Criterio 2026-12-11 (5 changes applied below), not built yet.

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
