# LinkedIn post #2: DRAFT v2 (not scheduled, not published)

Written by Claude on 2026-11-14, for me to rewrite in my own words. Posting is my decision.

> ✅ **2026-11-18: final version is in `week-2-ready/post-text.txt`** (shorter, less "AI-sounding", starts with "I wondered" because post #1 did not literally ask a question). Images are now the website look (`*_web.png`, `chart_*.py web`). Same version is an unscheduled Typefully draft. The text below is the older long version.

> ✅ **2026-11-16: image 3 is fixed and final.** After the page-footer fixes and the last 4 labels (Pfizer 3, Boeing 1), `chart_supply_sectors.py` runs with no WARNING. Headline changed from "Chip, shoe and plane makers…" to **"Plane and chip makers…"**: Consumer fell to 17% (Nike 10 → 2) once page-break fragments were removed.

**All numbers are final.** Images 1 and 2 use plain word counts. Image 3 uses the AI topic labels (all new/changed paragraphs labelled, 2026-11-16). Before posting, check: can I explain every number? (See "Where each number comes from" below.)

**Images** (in this order, warm look, 1080 × 1350):
1. `images/week2_ai-spread.png`: "AI is now a risk for oil, power and burger companies". Answers post #1's question. Made by `uv run python pipeline/chart_ai_spread.py`.
2. `images/week2_supply-chain-shift.png`: "Big US companies are worried about new things". My own angle. Made by `uv run python pipeline/chart_supply_shift.py`.
3. `images/week2_supply-chain-sectors.png`: "Plane and chip makers rewrote their supply chain risks. Banks and drug makers barely did." Uses the AI labels. Made by `uv run python pipeline/chart_supply_sectors.py`.

Voice: same as post #1. Human, first person, short sentences, little jargon.

---

## Post text

> Last week I asked: is AI showing up in every company's list of risks, or just at Apple?
>
> I checked 30 of the biggest US companies, from Nvidia to Coca-Cola to JPMorgan.
>
> 23 of 30 mention AI more than they did the year before.
>
> The surprise is where. Chevron went from 0 mentions to 6. ExxonMobil, 0 to 4. NextEra, an electricity company, 1 to 11. McDonald's, 2 to 7. AI is no longer only a tech risk.
>
> Then I looked at supply chain, the topic I care most about (I've worked in it, and it's where I want to grow).
>
> I expected it to grow. It didn't. Mentions of "supply chain" were almost the same as last year.
>
> But what's inside changed:
> → COVID: 16% fewer mentions
> → Tariffs: 30% more
> → Export controls on chips and tech: 20% more
> → Data centers: 44% more
> → Rare earths and critical minerals: from 1 company to 4
>
> Apple even writes that it expects shortages to intensify for memory and storage components.
>
> Who rewrote their supply chain risks? Plane and chip makers: about 1 in 4 of their new or rewritten paragraphs. Banks: about 1 in 20. Drug makers: about 1 in 40. About half of theirs were about laws and rules instead.
>
> Put the two together and you get one story: AI isn't just software. It runs on chips, memory, power and minerals, and companies are starting to list that as a risk.
>
> One technical lesson from this week:
>
> Most of a risk report doesn't change from one year to the next. Companies reword ("harm to our reputation" becomes "reputational harm"), but the risk is the same. Sending all of that to an AI model wastes time and money.
>
> So before any AI reads a paragraph, a small model that runs on my laptop for free compares its MEANING with last year's. Only what is really new or changed goes to the AI.
>
> Result: 78% of the text never needs the AI at all.
>
> Next: the first version of the website.
>
> Which would you want to see first: AI risks or supply chain risks, by sector?
>
> #SupplyChain #RiskManagement #AI #Python #LearningInPublic

---

## Where each number comes from

| Number | Source |
|---|---|
| 23 of 30 mention AI more | `chart_ai_spread.py`: "artificial intelligence" or "AI" (capitals), with "artificial intelligence (AI)" counted once. Previous vs latest 10-K, Item 1A. |
| Chevron 0 → 6, ExxonMobil 0 → 4, NextEra 1 → 11, McDonald's 2 → 7 | Same count. Checked by eye: real AI risks. |
| Supply chain flat (163 → 170, +4%) | `chart_supply_shift.py`. Total text grew only 1%, so the changes below are real. |
| COVID −16%, tariffs +30%, export controls +20%, data centers +44% | Same script, mentions across the 30 companies. |
| Rare earths / critical minerals 1 → 4 companies | Same script. New: Intel, Tesla, Goldman Sachs. |
| Apple "expects these trends to intensify for memory and storage components" | Apple's 2026 10-K, Item 1A (`data/raw/AAPL/2026.txt`). |
| Plane and chip makers: about 1 in 4 | `chart_supply_sectors.py`, AI labels: share of each sector's new/rewritten paragraphs labelled `supply-chain`. Industrials 26% (7 of 27, all Boeing), Technology 25% (36 of 146; Intel 12, Apple 11). |
| Banks 1 in 20, drug makers 1 in 40 | Same script. Financials 5% (7 of 140), Health care 2% (1 of 40). |
| About half about laws and rules | Same script. 97 of their 180 rewritten paragraphs labelled `regulation-legal` (54%). |
| 78% never needs the AI | `compare.py` with embeddings: 614 of 2,793 paragraphs go to the LLM (22%). |

## Notes for me

- **Don't use the old "24 of 30".** The earlier number counted "artificial intelligence (AI)" twice. 23 is correct.
- **If someone asks "is this the AI's opinion?":** the numbers in images 1 and 2 are word counts anyone can check. The sector numbers (image 3) use topics the AI (Gemini) chose, from a fixed list of topics, with every answer checked by code (valid JSON, allowed topics only). I checked some by hand (e.g. Pfizer's "supply" mentions really are passing mentions). The proper accuracy test (hand-labelled paragraphs) comes in week 4: say so honestly.
- **"Plane makers" = Boeing alone.** UPS and Caterpillar had 0 (Caterpillar had only 1 rewritten paragraph). Be ready to say so.
- **"1 in 4" is of the rewritten paragraphs**, not of all risk text. A company that rewrote little (IBM, Linde: 1 paragraph each) can't show much either way.
- **Data centers +44%** mixes two meanings: data centers as a risk to run (Apple) and AI data centers as new energy demand (ExxonMobil). Both fit "AI runs on physical things", but be ready to explain.
- **Small numbers** (0 → 4, 1 → 4): say "signals" if someone pushes back; it's 30 companies, not the whole market.
- **Links:** if I share the GitHub link, put it in the first comment, not in the post.
