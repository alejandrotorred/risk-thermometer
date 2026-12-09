# Next suggestions for the website (2026-11-24)

> A short, ranked menu for the next session. Read this file first, then pick. Ideas 1 and 2
> ("Just filed", "Cooling down") are live. Numbers in brackets point to
> `docs/ideas-from-similar-sites.md`. Effort: S = one short session, M = one or two, L = several.

## Add value (new features)

| Rank | Idea | Effort | Why |
|---|---|---|---|
| 1 | **Weekly data insights** [11]: a /insights page, one chart + 3 sentences per week, written from our numbers | S each | Fresh content every week; each one is a ready LinkedIn post |
| 2 | **Download buttons** [9]: PNG + CSV under each chart, with "Source: Risk Thermometer, SEC filings" | S–M | Looks professional to analysts; every reuse links back |
| 3 | **Risk fingerprint** [7] (done 2026-12-09): one small shape per company (a petal per risk, heat colours), on company and compare pages | M | The most memorable visual for non-experts |
| 4 | **"In short" box** [8]: 3 plain sentences at the top of each company page (new, gone, unusual), AI-drafted and validated | M | Beginners get the point in 10 seconds |
| 5 | **Peer comparison** [4]: "Nvidia added AI text; so did 8 of its 12 tech peers" | M | Experts value context; data is ready |
| 6 | **Glossary tooltips** [14]: hover 10-K, 8-K, Item 1A for one plain line | S–M | Already in the master plan (2b); helps everyone |
| 7 | **"Which risks affect me?"** [12]: pick a sector or companies you know, get your own plain-language risk list | M | Friendliest door for non-experts |
| 8 | **Five years of history** [5]: older 10-Ks for real 2020–2026 trend lines | L | Biggest jump in value; changes the pipeline |

## Fix and harden (small, worth doing soon)

- **Build safety:** store theme counts in a table in the nightly pipeline, so builds stop running the heavy `theme_counts` scan (it timed out once; a retry is in place). Emerging and now "Cooling down" both depend on it.
- **AI labels for last year's reports:** most previous-year 10-Ks are under 70% labelled, so label-based comparisons (Trends) use few companies. Labelling them makes Trends and any future "cooling" by topic much stronger. Watch the free Gemini quota.
- **Phone homepage length:** ~17,400 px; the scroll film leaves empty space on phones. A shorter phone version.
- **Demo video:** done 2026-12-07 (`private/linkedin/demo-2026-12-07.mp4`); polish it in Clipchamp (captions, music).
- **4 missing logos:** Corning, Rockwell, Berkshire Hathaway, ConocoPhillips.

## Still on hold

- **LinkedIn post #3** (`private/linkedin/week-3-ready/post-text.txt`, video `private/linkedin/demo-2026-11-24.mp4`): the owner posts when the site has a bit more.
- **Contact link:** hidden for now; turn it on before or with the post.
- **Human gold-set labels** (60–90 min in `eval/gold/label.html`), the `large` group and the monthly report (phase work).

## Deep research first (owner, 2026-11-24)

Done 2026-11-24: see `docs/research-live-and-for-everyone.md` (23 ranked ideas, top 5, legal rules, open questions). Source notes in `docs/research_notes/Live features for everyone/`. **Top 5 built and pushed the same day** (session 41). Next candidates from that list: #5 risk of the day, #7 RSS feeds, #10 8-K explainer cards + glossary, #13 downloads; and an AI label on the monthly report (EU AI Act Art. 50).

## My pick for the next session

Start with **1 (weekly insights)** and **2 (download buttons)**: both small, both visible, and the first insight can become the next LinkedIn post. Do the **build safety** fix in the same session if there is time.
