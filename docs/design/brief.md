# Design brief

> One page that guides every page of the website. Started on 2026-11-16 (Sprint 1, Week 3).
> If a design question comes up, check here first. If the answer changes, update this file.
>
> **Status (updated 2026-11-28): direction = "Cream", the owner's own brief `docs/design/cream-brief.md` (Direction A v2). THIS IS THE RULE NOW; keep this creative line.** Cream paper (#F4EFE6), ink text, thin rules instead of boxes, colour = heat only (one brown hue, light to dark; rewritten = slate #3F5A73; removed = strikethrough), Newsreader for headlines/numbers/filing text, IBM Plex Sans for UI, IBM Plex Mono for small labels. No shadows, gradients, purple, yellow or coloured top borders. Home = 6 parts only; everything else on /risks, /companies, /now, /method. Tokens live in `web/app/globals.css`; heat text always uses `--heat-N-text` (contrast-safe). The owner loved it ("un cambio increíble"). Sections below are history.
> Earlier status (2026-11-22): direction = **"Redline"** (docs/design/redesign-brief.md, direction A), chosen by the owner: white pages on a near-white desk, IBM Plex Sans / Sans Condensed / Serif, boxes as stacked paper sheets, new text underlined blue, removed text struck red, yellow highlighter on new text, heat = teal-to-magenta ramp (steps 3-5 spread to violet, fuchsia, deep pink on 2026-11-25 so levels are easy to tell apart; heat word chip on risk cards). It replaces the dark thermal look below; sections 4 and 8c are kept as history.
> Earlier status (2026-11-16): direction = **dark "thermal camera" look**, preview v3 (`docs/design/previews/design-preview-v3-dark.html`), chosen by the owner. It replaces the light v2 as the main look. See section 8c.
> History: `docs/design/previews/design-preview.html` (v1, a calm newspaper look) was judged correct but "boring": cream paper + serif headline + orange-brown accent is a look many generated sites share.

## 1. Vision

**In 10 seconds, any visitor should understand which risks big US companies are worried about, and trust the answer.**

- A beginner leaves knowing one new thing about risk, in plain words.
- An expert finds the exact numbers, the method and the original 10-K paragraph.
- Everyone can check the evidence: every claim links to the text the company wrote.

## 2. Feeling: bold and clear, with proof underneath

Creative and confident at the top (big type, colour, something to click), calm and precise underneath (numbers, sources, real paragraphs).

- **One memorable thing per page** (section 5); everything around it stays quiet.
- **Colour means something.** Navy and grey for text and structure; colour is used almost only for the heat scale.
- Not wanted: stock photos, 3D charts, decoration without meaning, red "danger" banners, all-caps labels above every heading.

## 3. The thermometer = one colour scale

**Heat = share of companies that ADDED a new paragraph about a risk in their latest 10-K** (decided 2026-11-16, replaces "share of companies that disclose a risk"). Same scale everywhere: grid squares, thermometer bars, badges, heatmaps. Code: `topicHeat()` in `web/lib/heat.ts`.

Why the change: almost every 10-K mentions almost every risk. With "mentions it", all 17 topics were 37–90% (5 very hot, 9 hot, 3 warm, none cool or cold) and would reach 26–30 of 30 once the unchanged paragraphs are labelled (a ceiling effect). "Added new text" spreads over 0–67% and uses all five steps with the same band limits, and it was already 90% labelled because new paragraphs were labelled first. How many companies mention a risk is still shown, as a plain number without colour. Caveat shown on the Risks page: small sample (147 new paragraphs, 25 of 30 companies added any), so one company can move a topic by one step.

| Step | Word | Share of companies | Colour |
|---|---|---|---|
| 1 | Cold | under 10% | `#4a74c9` blue |
| 2 | Cool | 10–25% | `#8fb3d9` light blue |
| 3 | Warm | 25–50% | `#f2a93b` amber |
| 4 | Hot | 50–75% | `#ec5f2b` orange |
| 5 | Very hot | 75% or more | `#c8102e` crimson |

Rules:
- **Colour is never alone.** Every coloured mark also shows the number and/or the word ("73% Hot"). About 1 in 12 men has some colour blindness; the text keeps the meaning. (Blue-to-red is also safer than green-to-red for colour-blind visitors.)
- **Change over time is shown with arrows and words, not colour** ("▲ 2 more companies than last year").
- The band limits were checked against real data on 2026-11-16 and kept; what changed is the measure (see above). Check again when more years are loaded.

## 4. Look

- **Headlines:** *Bricolage Grotesque* (free, Google Fonts), heavy weight, tight spacing, very large on the hero.
- **Text and numbers:** *Public Sans* (free, Google Fonts), the US government's official typeface: a quiet link to official filings. Numbers use equal-width digits so columns line up.
- **Neutral colours:** background `#f3f5f8` (cool "filing paper"), text `#14213d` (deep navy), secondary text `#5a6478`, lines `#d6dce6`, "off" squares `#e3e8ef`.
- **Logo:** a tiny thermometer drawn in CSS (bulb + tube), filled crimson.
- **Dark mode:** decided 2026-11-16: **light is the main look now, dark comes later** (a growth release). Until then, keep every colour in `globals.css` tokens so dark mode is one extra block of variables; re-check the heat colours on a dark background when we build it.
- Phone width (375 px) always works; visible keyboard focus; animations turn off for people who ask their system for reduced motion.
- All colours and fonts live in **one place** (`web/app/globals.css`, as CSS variables), like the name lives in `site.config.json`. Pages never write a colour code directly.

## 5. Signature pieces

1. **The 30-company grid (Topics hero).** One square per company. Pick a topic and the companies that mention it light up in that topic's heat colour, with the answer as a sentence: *"22 of 30 companies mention supply chain risks. That is hot."* Counting companies is easier to understand than a percentage. When we cover the whole S&P 500, the squares get smaller (or group by sector).
2. **Thermometer bars.** Ranking bars with a round "bulb" at the start, filled with the heat colour.
3. **Evidence as a page.** The real paragraph on a white "page", key phrase highlighted, link to the original filing.

## 6. Page pattern: takeaway first

1. **Takeaway:** one plain-English sentence with the main finding.
2. **The interactive piece / chart:** the evidence for that sentence.
3. **Why it matters:** two or three sentences for non-experts (what it is, a real example, why you should care).
4. **In their own words:** the real 10-K paragraphs, each with company, year and a link to the filing.
5. **For experts** (later, with the Simple / Expert toggle): full tables, exact numbers, method notes.

Writing rules: short sentences, define a term the first time ("10-K: the annual report US companies must file"), say "companies mention" not "companies face" (we measure what they *write*, not what happens).

## 7. Navigation

Main menu, kept short: **Home · Topics · Companies · Methodology**. Emerging risks and Sectors join the menu when they are built.

## 8. Supply chain: the featured topic

Supply chain is selected first in the grid and marked with a star. Later it gets its own deep page (sub-topics such as tariffs, single suppliers, shipping, critical materials) and the AI-hardware focus group.

## 8b. What we take from the moodboard

`docs/design/moodboard.md` (12 sites, 2026-11-16) was written for a general finance / stock-price site. Our site measures **risk**, not prices, so not every idea fits.

| Moodboard idea | Decision | Where |
|---|---|---|
| Premium, lots of space, big type (Mercury, Robinhood) | **Take.** Already in v2: huge Bricolage headline, few things per screen. | Every page |
| The data is the hero, no stock photos (Revolut, Public.com) | **Take.** The 30-company grid *is* the hero of Topics. | Topics, later Home |
| Movement with a purpose (Stripe, Ramp) | **Take.** Squares light up in a wave when you pick a topic; off for reduced motion. Later: thermometer bars fill when scrolled into view. | Grid, bars |
| Dense data with a visible grid and a mono font (Koyfin, Vercel) | **Take, small.** Tickers and numbers can use a monospaced font; the company grid already makes the structure visible. | Grid labels, tables |
| One meaningful accent colour (Nothing) | **Take the idea, not the colours.** Our "accent" is the heat scale; everything else stays navy/grey. | Everywhere |
| Green/red for price moves (Nothing) | **Skip.** We don't show prices. Green/red would also break the colour-blind rule (section 3). Change uses arrows and words. | — |
| Dark mode as the main look (Linear, Mercury) | **Decided (2026-11-16): light now, dark later.** Light fits "official filing paper" and lets us ship week 3. Dark mode comes in a later release; the heat colours must be re-checked on a dark background then. | Later release |
| Playful, young tone (Cleo) | **Skip for now.** Plain and clear beats jokes on a page about risk. | — |

## 8c. Dark thermal look (2026-11-16)

- **Idea:** the site is a thermometer, so the colours copy an infrared (thermal) camera. This is the one bold element; everything else stays quiet.
- **Base:** night `#080c1c` (background), panel `#0e1430`, line `#1c2448`, frost `#e9edf7` (text), muted `#8790ae`, off `#121a3a` (square that does not mention a topic).
- **Heat scale (owner's palette, replaces the thermal colours):** cold = safe `#10B981` green, cool = low `#0EA5E9` sky, warm = medium `#EAB308` yellow, hot = high `#F97316` orange, very hot = critical `#EF4444` red. Tiles are tinted: 10% background, 30% border, text in the full colour (`tileStyle()` in `web/lib/heat.ts`). The words stay Cold ... Very hot.
- **Status colours stay neutral** (new = white, rewritten = grey), so they never look like a risk level. Word diff: added = green, removed = red (the usual convention).
- **Motion:** one moment only, a scan line that repaints the grid on load and on topic change. Respect reduced motion.
- **Fonts:** unchanged (Bricolage Grotesque condensed for big headlines, Public Sans for text).
- **Next:** install Framer Motion + shadcn/ui (owner approval needed), rebuild the grid with the scan and an "All risks" view, restyle Home and company pages.

## 8d. Saved for later: the 3D risk ring (2026-11-17)

- **What:** `docs/design/previews/design-preview-ring.html`, a ring of cards in 3D: drag to spin it (inertia + spring that stops on the nearest card), floor reflection, warm spotlight on the front card, "06 / 17" counter, click a card to bring it forward and open a detail panel, ghost cursor that shows the drag once, pause when off screen, reduced-motion support. Each card's "photo" is a thermal-camera heat spot (contour rings) in the topic's heat colour. Real numbers from 2026-11-17, not connected to the database.
- **Owner's verdict:** looks very good, but **not for the topic overview**: the ring shows one topic at a time, and the overview works best when you see the whole picture at once (grid, bars). Kept as a design the owner likes, for later.
- **Where it could fit:** browsing things you read **one at a time**, for example the real 10-K quotes ("In their own words"), the companies in the AI-hardware focus group, or a short demo video for LinkedIn.
- **Checked:** 1280 px (intro, ghost cursor, drag, detail panel). Not yet checked at 390 px: do that before using it anywhere.

## 9. Building it (small steps)

0. Owner shares reference websites → update this brief. Done (section 8b).
1. Put the colours and fonts into `globals.css` (also fixes a small bug: `body` uses Arial although Geist is loaded).
2. Build reusable pieces: `CompanyGrid` (done, `web/components/CompanyGrid.tsx`), `Takeaway`, `ThermometerBar`, `Evidence`.
3. Build the **Topics** page with them and real data, then restyle Home and Company to match.
4. Later releases: "What does this mean?" cards, glossary tooltips, Simple / Expert toggle, guided tour (master plan, section 2b).

## 10. Open questions

- Reference websites from the owner: `docs/design/moodboard.md`. Done: decisions in section 8b.
- Dark mode: done, dark is now the only look (section 8c).
- Final project name (still a working name).
- Exact heat band limits (after looking at real data).
