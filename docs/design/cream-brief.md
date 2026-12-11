# Risk Thermometer redesign brief

For the AI coding agent working on risk-thermometer.vercel.app. Read all of it before changing code.

Visual reference (mockups, open in a browser): https://claude.ai/artifact/6MeuCujXaEHrPqjLNvwg2e#play-19a2014a27dc
The board called "Direction A v2: cream homepage, lean" is the target homepage. The board "Where the data lives" is the site map.

## 1. The problem

The data and the copy are strong. The surface makes it look AI generated:
- Every block is a card with the same coloured top border and stacked shadow (33 of them). When everything is boxed, nothing stands out.
- Purple and magenta are used with no meaning, and there are about 15 text colours.
- Three ways to navigate at once: 9 nav links plus 4 icon buttons plus a "91" notification badge, a chapter rail on the left, and section headings.
- The homepage holds every section of the site, so it is about 15,500 px tall and nothing leads.

## 2. The goal

A calm, editorial homepage that shows one reading per idea and a link to go deeper. Nothing is deleted from the site. Sections move to their own pages, one click away.

## 3. Rules that do not change

- Keep every real number, every data source and the heat thresholds exactly as they are (cold under 10%, cool 10 to 25%, warm 25 to 50%, hot 50 to 75%, very hot 75% and over).
- Keep the plain English copy. Restyle and move it, do not rewrite it, unless this brief says so.
- Keep EN and ES.
- No cookies, no tracking, as now.

## 4. Site map (where everything goes)

| Page | What lives there |
|---|---|
| Home `/` | Six things only, see section 5 |
| `/risks` | Every risk hottest to coldest; the risk picker with the 58 company grid; "Guess first" sliders; Today's reading (hottest, fastest rising, sector that stands out); Cooling down; Emerging; Trends; Sectors; Countries; "Which risks affect me?" |
| `/companies` | All 58 companies by sector; one page per company with every paragraph added, rewritten or removed and the real quotes; the Nvidia 94 to 103 chart and paragraph wall; Compare two (Nvidia vs AMD, Coca-Cola vs P&G, Apple vs Microsoft, pick your own) |
| `/now` | Check status and the late warning; risk of the day in full; every newly filed annual report; 8-K risk events by type and severity; latest events; since your last visit; monthly report |
| `/method` | The four steps (download, compare, label, measure); the heat scale; AI reading progress (counts are minimums); what this is and is not; checking hours and limits |

Cut, not moved: the notification bell and its badge; the left chapter rail (the footer index replaces it); the duplicated copy of the four steps.

## 5. The homepage, top to bottom

1. **Header.** Wordmark "Risk Thermometer" in the serif. Four links: Risks, Companies, Right now, How it works. A search icon button. EN / ES as text. Nothing else.
2. **Hero.** Small mono label with the date of the reading. The current headline ("Every year, companies rewrite their list of dangers. We read the changes.") and subline. Two buttons: Start reading, Find a company. One quiet line: Free, official SEC filings, no cookies. On the right: the Nvidia paragraph wall (one square per paragraph of the 2026 report, in reading order, 16 columns) with its legend (72 same, 14 rewritten, 17 new, 8 removed) and the line "72 of 103 paragraphs say the same as last year. We read the 31 that changed." plus a link to Nvidia's changes.
3. **The four numbers** in one row separated by thin rules: 58 companies, 4,653 paragraphs, 17 risks, hourly 8-K checks. No boxes.
4. **The hottest risks this year.** Only the top 4 as rows: name, a thin bar (share of 58) in its heat colour, "39/58", and a heat label. Then the heat scale legend in one line. Link: "All 17 risks, hottest to coldest" to /risks.
5. **Two columns:** left, "Which company are you curious about?" with the search box, popular names, and links to Compare two and All 58. Right, "Just filed": the 3 latest annual reports as rows (company, date, new and rewritten counts), one line for risk of the day, and a link to /now.
6. **Footer index:** four groups (Risks, Companies, Right now, About) listing every page. Source line and byline.

## 6. Colour system

Hierarchy, about 60 / 30 / 10: cream neutrals for the page, ink for text and rules, heat colour only on data.

```css
:root {
  /* neutrals, about 60% */
  --paper:  #F4EFE6;  /* page background */
  --raised: #FBF8F2;  /* inputs, rare raised surfaces */
  --band:   #ECE5D8;  /* bar tracks, quiet fills */
  --rule:   #D9D0C0;  /* hairlines */
  /* ink, about 30%. Contrast on --paper */
  --ink:    #1C1A17;  /* 15:1, headings, body, buttons */
  --ink-2:  #524C44;  /* 7.4:1, secondary text */
  --ink-3:  #6B645A;  /* 5.1:1, labels and meta */
  /* heat, about 10%, data only. "Thermometer" scale (owner's choice 2026-11-30, replaces
     the one-hue browns): blue-grey -> sand -> orange -> terracotta -> true red, always light
     to dark. Preview and checks: docs/design/previews/design-preview-risk-colors.html */
  --heat-cold:     #CED8DE;
  --heat-cool:     #D9B676;
  --heat-warm:     #CA6A2B;
  --heat-hot:      #B7461C;
  --heat-veryhot:  #86120F;
  /* the only other hue: rewritten paragraphs */
  --rewritten: #3F5A73;
  /* unchanged paragraphs */
  --same: #E3DACB;
}
```

Rules:
- Colour means heat. Nothing decorative is coloured. Buttons are ink with paper text.
- New text uses the heat family. Rewritten uses --rewritten. Removed is shown with a strikethrough, never a colour fill.
- Text on --heat-hot and --heat-veryhot is white. Text on --heat-cold, --heat-cool and --heat-warm is --ink (warm: ink 4.6:1, white only 3.7:1).
- No purple, no yellow, no gradients, no shadows, no coloured top borders.
- The heat ramp was checked: one hue (26 degree spread), lightness steps evenly darker, every step at least 2:1 against --paper.
- Severity for 8-K events (/now) uses ink shades plus a text label, not heat colours, so heat keeps one meaning.

## 7. Type

- Headlines, big numbers and the wordmark: **Newsreader** (Google Fonts), weight 400 to 500, slight negative letter spacing on large sizes.
- Body and UI: **IBM Plex Sans** 400 / 500 / 600.
- Small labels, tickers, dates: **IBM Plex Mono**, uppercase, letter spacing 0.06 to 0.08em, 12 to 13px.
- Numbers use `font-variant-numeric: lining-nums tabular-nums`.
- Remove IBM Plex Sans Condensed.

## 8. Layout rules

- Group with space and thin rules (1px --rule), not with boxes. No cards on the homepage.
- Sections separated by about 100px. Content max width about 1200px.
- Every "go deeper" is a text link ending in an arrow, pointing to one of the pages in section 4.
- Works at 390px wide: columns stack, no horizontal scroll, touch targets at least 44px.

## 9. Order of work

1. Add the tokens and fonts. Remove the old colours and the condensed font.
2. Create the pages /risks, /companies, /now, /method and move each section there unchanged in content, restyled with the new rules.
3. Rebuild the homepage as in section 5.
4. Remove the bell, the badge and the chapter rail.
5. Run the checks below.

## 10. Done means

- [ ] Homepage has exactly the six parts in section 5, and nothing else.
- [ ] Every section of the old homepage is reachable in one click (check against the table in section 4).
- [ ] No number on the site changed.
- [ ] Only the colours in section 6 appear in the CSS.
- [ ] All text passes 4.5:1 contrast (3:1 for text 24px and larger).
- [ ] No box shadows, no coloured card borders, no purple, no yellow.
- [ ] Homepage works at 390px, 768px and 1440px with no horizontal scroll.
- [ ] Lighthouse accessibility score not lower than before.

Note on the Lam Research quote: "Especially during transitional periods," is the REMOVED text and "During transitional periods, as is the case with the rapid adoption of AI technologies," is the NEW text. Keep them marked that way wherever the quote appears.
