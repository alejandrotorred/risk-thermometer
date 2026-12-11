# Proposal for 2026-11-29: what to build next, inside the cream line

Written on the night of 2026-11-28, after the cream redesign went live. Everything here keeps the
rules in `docs/design/cream-brief.md`: colour only for data, serif headlines, thin rules, plain words.

## Sites studied (and what they do best)

| Site | What makes it strong | Read? |
|---|---|---|
| Our World in Data | Each "Data Insight" = a headline that IS the finding, 2–4 plain sentences with numbers, one chart, "Explore the data". Source line under every chart. "Data update · 10 days ago" tags. | Yes |
| The Pudding | No hero: a dated list of stories, each with a one-line hook that answers a question ("Are you more likely to die on your birthday? Yes."). An "Updating" filter for stories that change. | Yes |
| Pew Research | Every item has a type label and a date. Headline + one sentence that states the finding. Neutral stance stated up front. Methods have their own section. | Yes |
| Stripe Press | Quiet bracketed labels, a full index of everything at the bottom, small metadata rows. | Yes |
| Reuters Graphics, Bloomberg, The Economist, Observable | Blocked the reader tool; not used. | No |

The pattern they all share: **the headline is the finding, the date is visible, the source is one line away.**
Our site already does part of this (the takeaway sentences, the paragraph wall). The gap is that our
findings are not yet a *stream*: nothing tells a returning visitor "here is what we learned this week".

## Main idea for tomorrow: "Findings", a dated stream of one-sentence discoveries

**What:** a new block on `/now` (and later its own page `/findings`) where each row is one finding,
written as a plain sentence built from our real numbers, with its date, a type label and a source line.

Example rows (illustrative shapes, numbers come from the data at build time):
- `NEW FILING · 24 NOV` — Analog Devices added 9 new risk paragraphs; most are about supply chain.
- `RISING · THIS YEAR` — "AI-enabled" products: from 4 to 15 companies in one year.
- `8‑K · 27 NOV` — Four companies reported a stock-exchange listing problem this week.

**Why it fits:**
- It is the Our World in Data + Pew pattern (finding as headline, date, source) in our own style.
- It answers "why come back?": the owner wants a live, moving feel (memory: site-direction-everyone-live).
- It works for both audiences: one plain sentence for everyone, the source link for experts.
- **No AI and no new cost:** every sentence is a template filled from numbers we already compute
  (lib/fresh.ts, lib/daily.ts, lib/data.ts risingThemes, the 8‑K feed). €0, no new scheduled job.

**Size:** about one session. Template sentences in EN/ES (copy checker), one component, rows as thin-rule
list (no boxes), unit tests for the sentence builders.

**Homepage:** keep the six parts. The "Risk of the day" line could later become "Latest finding" and
link to the stream. Decide after seeing it on /now.

## Smaller ideas, in order

1. **Source line under every chart** (OWID). One small mono line: "Source: 10‑K Item 1A, FY2026, SEC EDGAR".
   Builds trust, cheap. Half a session.
2. **"Updated" stamps** (OWID / Pudding). Each main page shows `UPDATED · 28 NOV` in the mono label style,
   from the pipeline status we already have. Small.
3. **Annotations on charts.** One short label pointing at the key bar or square (e.g. on the Nvidia
   wall: "17 new paragraphs, mostly about export rules"). This is what makes editorial charts readable.
4. **Type labels on lists** (Pew): `10‑K`, `8‑K`, `RISING`, `COOLING` in mono, so every row says what it is.
5. **Follow by email** (Pew, OWID, Pudding all put a sign-up mid-page). Needs an email service and an
   account, so it needs the owner's OK first (budget €0; RSS already exists as the free option).

## Not recommended now

- Big hero animations or new colours: against the brief.
- More pages: the site map is good; depth inside the pages is the gap.

## Hand-over

- Live: cream redesign (commits 53b58e9, 9b73e77, 19e2f63). Local only, not pushed: 05f40e1 (design rule
  in docs, corners 2px) and this proposal.
- Still open: Lighthouse on the live site; owner's name for the footer byline (`web/site.config.json`, "author").
