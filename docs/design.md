# Design brief

> One page that guides every page of the website. Decided on 2026-11-16 (Sprint 1, Week 3).
> If a design question comes up, check here first. If the answer changes, update this file.

## 1. Vision

**In 10 seconds, any visitor should understand which risks big US companies are worried about, and trust the answer.**

- A beginner leaves knowing one new thing about risk, in plain words.
- An expert finds the exact numbers, the method and the original 10-K paragraph.
- Everyone can check the evidence: every claim links to the text the company wrote.

## 2. Feeling: a calm newspaper

Like a quality data-journalism page, not a trading screen and not a children's site.

- Lots of white space, one idea per section, few colours.
- Serious but friendly: short sentences, no hype, no alarm.
- **Colour means something.** Grey and ink for text and structure; colour is used almost only for the heat scale (section 3).
- Not wanted: stock photos, 3D charts, blinking numbers, emojis in the interface, red "danger" banners.

## 3. The thermometer = one colour scale

We don't draw a thermometer. The "thermometer" is a **cold-to-hot colour scale** that means the same thing everywhere (bars, badges, heatmaps):

**Heat = share of companies that disclose a risk.**

| Step | Word | Share of companies | Colour (light mode) |
|---|---|---|---|
| 1 | Cold | under 10% | `#dbe4ec` pale blue-grey |
| 2 | Cool | 10–25% | `#f3e3c3` sand |
| 3 | Warm | 25–50% | `#f2b36b` amber |
| 4 | Hot | 50–75% | `#e0703a` orange |
| 5 | Very hot | 75% or more | `#b8322a` deep red |

Rules:
- **Colour is never alone.** Every coloured mark also shows the number and/or the word ("58% · Hot"). About 1 in 12 men has some colour blindness; the text keeps the meaning.
- **Change over time is shown with arrows and words, not colour** ("▲ up 6 points since last year"), so it never gets mixed up with heat.
- The band limits above are a first guess. Check them against the real data when the Topics page is built; if almost every topic is "Cold", change the limits here.
- Dark-mode colours and contrast are checked when the colours go into the code (step 1 in section 8).

## 4. Look

- **Headlines:** a serif font, *Source Serif 4* (free, Google Fonts). Gives the "newspaper" feeling.
- **Body text and numbers:** *Geist Sans* (already loaded). Numbers in tables use equal-width digits so columns line up.
- **Neutral colours:** background `#fbfaf7` (warm off-white), text `#1c1b19`, secondary text `#5f5b54`, lines `#e6e2da`. Dark mode: background `#141413`, text `#ecebe7`.
- **Width:** text columns are at most ~70 characters wide (easy to read); charts can be wider.
- **Light and dark mode** both work. Phone width (375 px) always works.
- All colours and fonts live in **one place** (`web/app/globals.css`, as CSS variables), like the name lives in `site.config.json`. Pages never write a colour code directly.

## 5. Page pattern: takeaway first

Every page and every chart follows the same order:

1. **Takeaway:** one plain-English sentence with the main finding.
   Pattern: *"[X] of [N] companies mention [topic] risks, [up/down] from [Y] last year."*
2. **Chart:** the evidence for that sentence, simple (sorted horizontal bars before anything fancy).
3. **Why it matters:** two or three sentences for non-experts (what the risk is, a real example).
4. **Evidence:** the real 10-K paragraphs, closed by default, each with company, year and a link to the original filing.
5. **For experts** (later, with the Simple / Expert toggle): full tables, exact numbers, method notes.

Writing rules: short sentences, define a term the first time ("10-K: the annual report US companies must file"), say "companies mention" not "companies face" (we measure what they *write*, not what happens).

## 6. Navigation

Main menu, kept short: **Home · Topics · Companies · Methodology**. Emerging risks and Sectors join the menu when they are built (growth releases).

## 7. Supply chain: the featured topic

Supply chain is a topic like the others, but **always shown first and highlighted** on Home and Topics. Later it gets its own deep page (sub-topics such as tariffs, single suppliers, shipping, critical materials) and the AI-hardware focus group (chips, chip equipment, data-centre cables, robotics).

## 8. Building it (small steps)

1. Put the colours and fonts from sections 3–4 into `globals.css` (also fixes a small bug: `body` uses Arial although Geist is loaded).
2. Build reusable pieces: `Takeaway`, `HeatBadge` ("58% · Hot"), `HeatBar`, `Evidence`.
3. Build the **Topics** page with them, then restyle Home and Company to match.
4. Later releases: "What does this mean?" cards, glossary tooltips, Simple / Expert toggle, guided tour (master plan, section 2b).

## 9. Open questions (decide later, not now)

- Final project name (still a working name).
- A logo or icon.
- Exact heat band limits (after looking at real data).
