# Redesign brief (2026-11-22)

> Step 1 of the free redesign. Owner's words: the current look "feels like AI design". Wanted: original but professional, enjoyable to explore, and clear about **what** we do, **how**, and **what visitors can find**.
> Visual previews of the 3 directions: `docs/design/previews/redesign-directions.html`.

## Why the current look reads as "AI-made"
- **Default colours.** The heat colours `#10B981 #0EA5E9 #EAB308 #F97316 #EF4444` are Tailwind's stock palette, the colours of thousands of generated dashboards.
- **Default kit.** Navy-black background + rounded panels with a thin border everywhere + "01 / 05" chapter numbers + Bricolage Grotesque, a very common font on generated sites.
- **Nothing from our own world.** No 10-K page, no changed sentence, no measuring instrument. The site talks about filings but never shows one as the hero.

## What a visitor must get in the first 30 seconds
1. **What:** we read the "Risk Factors" section of US companies' annual reports (10-K).
2. **How:** each year we compare it with last year and count who **added** something new about each risk.
3. **What they find:** which risks are heating up, per company and per sector, with the real sentence as proof.

## Rules for every direction
- One memorable thing per page, everything else quiet.
- The hero shows **our real material** (a real changed sentence or real numbers), never decoration.
- Plain words first, detail one click away (both audiences, MASTER_PLAN 2b).
- Phone width, keyboard focus, reduced motion. Colours and fonts only in `globals.css`.

## The 3 directions

### A. Redline: the site is the change itself
Lawyers mark changes between two versions of a contract with a "blackline": deleted text struck through, new text underlined in a margin colour. That is exactly what we measure.
- **Hero:** a real risk paragraph rewrites itself: last year's words get struck out, this year's new words appear underlined, and a margin note counts how many companies did the same.
- **Colours:** desk `#DCDFE3`, page `#FFFFFF`, ink `#161B26`, insert blue `#1A47C8`, delete red `#B3261E`. Heat scale = one blue ramp (more companies = deeper blue), so red only ever means "deleted".
- **Type:** Source Serif 4 for filing text (it *is* a document), Archivo for the interface and numbers.
- **Feels like:** a careful legal-financial tool. Very professional, very ours. Light.

### B. Infrared: a real thermal camera
Keep the dark idea the owner liked, but make it truly infrared instead of traffic-light colours.
- **Hero:** a heat field of all our companies (each one a warm spot whose glow = how many risks it added). A camera crosshair follows the mouse and reads out the spot: "NVIDIA: 9 new risk paragraphs".
- **Colours:** black-body ramp `#07060B` → `#3B0F70` → `#B5367A` → `#FB8761` → `#FCFDBF` (the "magma" scale used in science). Text `#E8E6EF`, muted `#8A8598`.
- **Type:** Big Shoulders Display for the camera read-out numbers, Hanken Grotesk for text.
- **Feels like:** a lab instrument, dramatic and memorable. Dark.

### C. Instrument: the page is the thermometer
The whole homepage hangs on one vertical scale with engraved ticks, like a lab thermometer. Scrolling down = the temperature rising: each risk sits at its real height on the scale.
- **Hero:** a tall engraved scale, the hottest risk at the top with its reading ("74% of companies added text"), cooler ones below.
- **Colours:** enamel `#F2F3F1`, graphite `#23262B`, scale grey `#9AA0A6`, mercury `#D0021B` (the single accent, only for the reading).
- **Type:** Barlow Condensed for the engraved scale numbers, IBM Plex Sans for text.
- **Feels like:** a precise physical object, calm and confident. Light.

## Self-review against the brief
- Checked each direction against the stock "AI looks" (cream + serif + clay accent; black + one acid accent; newspaper rules; card kit). A first idea for C used a cream background and serif headline; changed to enamel white + condensed engraved numbers, because cream + serif is the look already rejected in v1.
- B keeps "dark", which is common, so it only works if the infrared field is real data, not a decoration. If we cannot fill it with real numbers, drop B.

## Recommendation
**A (Redline).** It is the only one that explains *how* the site works just by looking at it: you see a sentence change, and you understand the whole method. It is also the most professional for recruiters and analysts.
