# Data journalism, finance education and personal risk tools: patterns to adapt for Risk Thermometer

Scope: what the best interactives do, what makes them sticky, how they personalise, "guess before you see" moments, live elements, and what a free, no-sign-up risk-disclosure site could copy. Research date: 2026-11-24. About 20 searches and fetches. Two pages could not be fetched (FlowingData 403, FEMA NRI connection reset), so some details come from search snippets. Those are marked.

## 1. How do the best "personal" interactives take inputs (job, location, age) and return a plain result? How many inputs, what output format?

### Takeaway
The proven pattern is **few inputs, one familiar output**: a single address, a single job title, or a short multiple-choice quiz. The result is a **1-10 score or a 5-6 step labelled scale with colours**, then a map or chart for people who want depth. Scores are usually **relative** ("compared with other places/jobs"), not absolute, and the best tools say so plainly.

### Cited Findings
**One input -> one score**
- First Street Flood Factor (part of "Risk Factor"): type one US address, get a free 1-to-10 flood score (1 = minimal, 10 = extreme), based on chance of flooding and/or maximum depth over the next 30 years. — [Fox13](https://www.fox13news.com/news/new-website-gives-homeowners-a-better-idea-of-their-flood-risk); [LSU Law coastal blog](https://sites.law.lsu.edu/coast/2020/07/floodfactor-find-your-homes-flood-factor-tool-for-determining-present-and-future-flood-risk/); [First Street help: how is my Flood Factor calculated](https://help.firststreet.org/hc/en-us/articles/360047585694)
- Flood Factor's data is also shown on Realtor.com, Redfin and Zillow, which spreads the score to where people already look. — [Kiplinger](https://www.kiplinger.com/real-estate/will-your-house-flood-we-ask-the-experts); [Redfin methodology](https://redfin.com/guides/climate-change-housing-impact/methodology)
- First Street says plainly that its score is not the official FEMA insurance map, and that scores can change as the model is updated. — [First Street help: updates](https://help.firststreet.org/hc/en-us/articles/360053574994)
- Will Robots Take My Job (willrobotstakemyjob.com): type one job title, get a probability from the Frey & Osborne (Oxford, 2013) study, which scored 702 occupations from 0 to 1. Examples reported: cashiers 97%, heavy truck drivers 79%. — [Fortune, 2017](https://fortune.com/2017/06/04/robot-job-risk-website/)
- Oxford Martin's companion list ranks the 100 most and least at-risk occupations, searchable by job title. — [Oxford Martin](https://www.oxfordmartin.ox.ac.uk/coverage/view/1641)
- Washington Post (May 2023, Yan Wu and Sergio Pecanha): "type in your current or future job" to see an AI exposure score. — [Gallaudet career library summary](https://www.careerlibrary.gallaudet.edu/post/type-in-your-job-to-see-how-much-ai-will-affect-it); [FlowingData 2023](https://flowingdata.com/2023/05/18/how-much-ai-will-affect-your-job)
- Washington Post (March 2026, Kevin Schaul and Shira Ovide): a newer "Find your job" tool plots jobs on **two axes, exposure and adaptability** (estimates from GovAI and Brookings researchers), not on one scary number. (From search snippet; page itself not fetched.) — [FlowingData, 2026-03-17](https://flowingdata.com/2026/03/17/jobs-vulnerable-to-ai/)
- The US Bureau of Labor Statistics publishes AI exposure categories by occupation (public, free). — [BLS](https://www.bls.gov/emp/publications/ai-exposure-categories.htm)

**Short quiz -> personal map**
- NYT dialect quiz "How Y'all, Youse and You Guys Talk" (Josh Katz, Dec 2013): answers to a short multiple-choice quiz produce a **personal map** of where you probably grew up, compared against 350,000+ survey responses (Harvard Dialect Survey). It was the NYT's most popular piece of 2013 and third in 2014; Peabody says it was then the most-viewed content in NYT history. — [Knight Lab](https://knightlab.northwestern.edu/2014/01/20/behind-the-dialect-map-interactive-how-an-intern-created-the-new-york-times-most-popular-piece-of-content-in-2013/); [Peabody Awards](https://peabodyawards.com/nytimesdialectquiz/)
- A Tow Center report (covered by Nieman Lab, 2015) used the dialect quiz as a case study of games and quizzes in news. — [Nieman Lab](https://www.niemanlab.org/?p=106582)

**Many inputs, but with good defaults and sliders**
- NYT "Is It Better to Rent or Buy?" (Quealy, Tse; redesign with Bostock and Carter): inputs include rent, home price, years you stay, mortgage rate, down payment, growth rates and fees. Archie Tse said the key feature is sliders that change any input and **immediately** show the new outcome. — [My Money Blog](https://www.mymoneyblog.com/best-buy-vs-rent-calculator-ever.html); [UrbanTurf](https://dc.urbanturf.com/articles/blog/the_new_and_improved_rent_v._buy_calculator/8520?page=23)
- Criticism: defaults (for example 3% home-price growth) can look too optimistic, and the tool ignores non-money factors. — [My Money Blog comments](https://www.mymoneyblog.com/best-buy-vs-rent-calculator-ever.html); [UrbanTurf](https://dc.urbanturf.com/articles/blog/the_new_and_improved_rent_v._buy_calculator/8520?page=23)

**Location -> relative rating (government standard)**
- FEMA National Risk Index: county view by default, toggle to census tracts. Scores are **relative** (where a place ranks among all communities, not absolute danger). Ratings run from "Very Low" to "Very High" with colours: dark red, red, yellow, blue, dark blue, plus white/grey for no rating or missing data. Composite combines expected loss, social vulnerability and community resilience. (From search snippets; page fetch failed.) — [FEMA: understanding scores and ratings](https://hazards.fema.gov/nri/understanding-scores-ratings); [FEMA user guide](https://hazards.fema.gov/nri/user-guide); [NOAA NCEI summary](https://www.ncei.noaa.gov/access/billions/section/risk)
- A 2026 GAO review said FEMA does not consistently run sensitivity analyses on the NRI and could do more to build user trust. — [GAO-26-107894](https://www.gao.gov/assets/gao-26-107894.pdf)

**Scale + plain action (weather / air quality)**
- US Air Quality Index: six named levels with fixed colours (Good green, Moderate yellow, Unhealthy for Sensitive Groups orange, Unhealthy red, Very Unhealthy purple, Hazardous maroon). Each level is paired with a "What can you do?" column, and the daily message names the pollutant driving the number. — [AirNow AQI basics](https://www.airnow.gov/aqi/aqi-basics/); [EPA AQI table](https://www3.epa.gov/airnow/mobile/AQItable.htm)
- The forecast says **which groups** may be affected and **what steps** people can take (for example run earlier, shorten the run, go indoors). — [EPA wildfire smoke course](https://www.epa.gov/wildfire-smoke-course/wildfire-smoke-and-your-patients-health-air-quality-index); [CDC air quality](https://www.cdc.gov/air-quality)

### Inferences
- For "Which risks affect me?", **one or two inputs** fit the best examples: (a) pick your job/sector from a list, (b) optionally pick companies you know or a place. The dialect quiz shows that a short multiple-choice quiz (no typing) also works for mass audiences.
- Output format to copy: a **short ranked list of risk topics with a 5-step labelled level** (AQI/FEMA style, words first, colour second), each with one plain sentence and a "what this means for you" line (AQI "what can you do"). Then a link to the evidence (actual 10-K sentences, company pages, heatmap) for experts.
- Make the level **relative and say so**, as FEMA does: "Tariffs are mentioned by 8 of the 10 biggest companies in your sector, more than in most sectors." This is honest because the site measures *how much companies talk about a risk*, not the chance it hits you.
- The Washington Post's move from one exposure number (2023) to **two axes, exposure and adaptability** (2026) is a model for avoiding fear: show "how much companies talk about it" next to "is that rising or cooling" (the site already has new/removed and "Cooling down").
- Mapping user inputs to data: job -> sector via a small hand-made table (BLS occupation groups -> the site's sectors) is free. Location for US users could map to companies' HQ state or to FEMA NRI county data (free public data). Non-US users (owner is in Ireland) would need a country -> "exposure through trade/tariffs" mapping; no ready free source found.

### Gaps
- Could not verify current status of willrobotstakemyjob.com or its present data source.
- Did not research health risk calculators (for example cancer or heart risk tools) or cost-of-living tools (Numbeo) in detail; no citable findings this session.
- No source found on how many inputs is "too many" in measured terms (drop-off rates by number of questions).

## 2. What makes data stories feel alive (updated dates, counters, live trackers)?

### Takeaway
"Live" in the best examples is not real-time animation. It is **a visible publishing rhythm** (a new short item every weekday), **a clear "updated on" date**, and **trackers that change when the world changes**. Short, frequent pieces beat long rare ones for return visits.

### Cited Findings
- Our World in Data launched "Data Insights" on 6 March 2024: one chart, one key detail, a takeaway headline, a short text and a link to explore. It started "every few days" and later became "Daily Data Insights" published **every weekday**. Charts are CC BY. Their reason: many insights "are best expressed succinctly". — [OWID launch post](https://ourworldindata.org/launching-data-insights); [Data Insights archive](https://ourworldindata.org/data-insights/3)
- Tariff trackers that stay current are run mostly by think tanks and universities, not (in this search) by news outlets: Brookings tariff tracker; Atlantic Council Trump Tariff Tracker; CGD effective-tariff map "updated as significant changes occur"; Yale Budget Lab open-source tracker with **daily** product-by-country tariff rates from 1 Jan 2025; UNCTAD dashboard stamped "as of 27 February 2026"; Hunton law-firm tracker searchable by country, product and legal authority. — [Brookings](https://www.brookings.edu/articles/tracking-trumps-tariffs-and-other-trade-actions); [Atlantic Council](https://www.atlanticcouncil.org/programs/geoeconomics-center/trump-tariff-tracker/); [Yale Budget Lab](https://budgetlab.yale.edu/research/introducing-tariff-rate-tracker-open-source-tool-daily-effective-tariff-rates); [UNCTAD](https://unctad.org/topic/trade-analysis/tariffs/evolution-tariff-landscape-united-states); [Hunton](https://www.hunton.com/insights/legal/huntons-interactive-tariff-tracker-charts-evolving-legal-landscape); [Hamilton Project](https://www.hamiltonproject.org/data/tracking-trade-amid-uncertain-and-changing-tariff-policies)
- AQI is reported **daily** with a forecast, so the same number means something new each day. — [AirNow](https://www.airnow.gov/aqi/aqi-basics/)
- Simply Wall St "Narratives": each user thesis has a **fair value history chart** (how the author's estimate moved against the share price over time), plus alerts when price meets your chosen fair value, and a Top Authors directory with track records. Reportedly launched 2024 (third-party source, not official). — [SWS help: Getting started with Narratives](https://support.simplywall.st/hc/en-us/articles/13416018054415-Getting-Started-with-Narratives); [SWS Community Narratives page](https://simplywall.st/features/community-narratives); [yespress profile](https://yespress.io/simply-wall-st)
- Zogo (free "Duolingo for money" app): short lessons, five quiz questions per lesson, **streaks** and points ("pineapples") redeemable for gift cards; claims 100,000+ young users and 2 million+ mini-lessons. — [Zogo blog](https://zogo.com/blog/from-games-to-gamification-why-it-works-and-why-were-obsessed); [PYMNTS](https://www.pymnts.com/?p=850833)
- Critics warn gamification in fintech can distract or mislead rather than educate. — [11:FS](https://www.11fs.com/article/gamification-in-fintech-financial-literacy-or-just-engagement)

### Inferences
- Cheapest "alive" upgrade: a **"Risk of the day" card** (OWID Data Insight format: takeaway headline + one chart + 2-3 sentences + "explore" link), generated from data the pipeline already has (daily 8-K feed, new risks this year). Weekday rhythm, dated, archive page. €0.
- Put **"Updated [date, time]"** and **"N new filings read today"** on every page that changes; trackers in the cited examples all show an as-of date.
- Copy the Simply Wall St "history chart" idea for risk topics: on a company page, show how much a topic's share of the Risk Factors moved filing by filing (a small timeline), so returning visitors see change.
- Streaks/points need accounts or local storage. A no-sign-up version: browser localStorage "you have seen 5 of 17 risks explained" progress bar. No rewards (avoid the gamification criticism).
- A tariff page could link out to Yale Budget Lab (open source, daily) instead of building a tariff database.

### Gaps
- Did not find primary sources on FT, Bloomberg, Reuters or The Economist tariff trackers or their update rhythms; search returned only think-tank trackers.
- Did not verify Finimize, Robinhood Learn, Public.com, Investopedia simulator/dictionary, or Khan Academy finance features this session. Investopedia's term dictionary and Robinhood Learn's short glossary articles are well known as plain-language references, but there is no citation here.
- No data on whether "live" counters actually increase return visits.

## 3. What quiz / prediction / comparison-with-familiar-things patterns work for non-experts?

### Takeaway
**"Guess first, then see the gap"** has real research support: predicting data in a chart and then seeing the gap improves recall and understanding, and the comparison step is the payoff. Quizzes with a personal result (dialect quiz) are among the most-read news content ever. For numbers, **icon arrays and "X in 100" framing** help people with low numeracy, with some mixed evidence.

### Cited Findings
- NYT Upshot "You Draw It" (from 2015): readers draw their guess of a trend line, then see the real data, and how their guess compares with other readers' guesses. — [FlowingData 2015, income vs college](https://flowingdata.com/2015/05/28/compare-your-curve-to-reality-for-income-percentile-versus-college-attendance/); [Distill: communicating with interactive articles](https://distill.pub/2020/communicating-with-interactive-articles/)
- Kim, Reinecke & Hullman (CHI 2017, "Explaining the Gap"): people who predicted data and then saw it next to their prediction did better on recall and comprehension than a control group; the benefit appeared for visualisations, not for text. Recall measured after a short distraction task. Only one controlled study found; effect sizes not seen. — [Northwestern MU Collective PDF](https://mucollective.northwestern.edu/files/2017-ExplainingTheGap-CHI.pdf); [UW IDL](https://idl.uw.edu/papers/explaining-the-gap); [authors' Medium summary](https://medium.com/hci-design-at-uw/explaining-the-gap-visualizing-ones-predictions-improves-recall-and-comprehension-of-data-ec848d5861d9)
- A 2022 academic study validated "You Draw It" as a method for graphical testing of linear trends. — [Robinson et al. 2022 PDF](https://earobinson95.github.io/sdss-2022-you-draw-it-manuscript/2022-sdss-you-draw-it-manuscript.pdf)
- The same group studied "They Draw It" (showing others' predictions). — [MU Collective](https://mucollective.northwestern.edu/theydrawit)
- Flourish offers a free "Draw the line" chart type that copies the format. — [Flourish blog](https://flourish.studio/blog/draw-the-line-chart/)
- The Pudding is described as asking readers to make a prediction before showing the evidence, and runs daily guessing puzzles. — [Webiano review](https://webiano.digital/the-pudding-proves-that-a-website-can-still-be-journalism/); [Product Hunt: The Pudding](https://www.producthunt.com/products/the-pudding/launches)
- Icon arrays help older and lower-numeracy people understand risk; larger arrays (1,000 icons) make risks look more serious than 100-icon arrays. — [Galesic et al. 2009](https://pure.mpg.de/pubman/item/item_2099767_5/component/file_2562291/MG_Using_2009.pdf)
- Natural frequencies ("1 in 100") improve reasoning in some studies but not in others. — [PMC4504147](https://pmc.ncbi.nlm.nih.gov/articles/PMC4504147); contradicted by [Pighin et al., Springer](https://link.springer.com/article/10.1007/s00426-018-1041-4)
- Adding icon arrays to percentages did not clearly improve exact recall; multi-colour incremental arrays did worse than simple ones. — [PMC9731905](https://pmc.ncbi.nlm.nih.gov/articles/PMC9731905)

### Inferences
- **Guess game for the homepage:** "How many of the 100 biggest US companies mention AI as a risk? Drag the slider." Then reveal the real number, the change since last year, and the average guess (stored without accounts, or skip the average). This uses the "Explaining the Gap" mechanism and the site's own data.
- **"Draw the line" per topic:** let users draw how mentions of tariffs (or pandemics) changed over years, then reveal the line. The pandemic topic (big jump in 2020, fall afterwards) is a strong first example.
- **Icon array of 100 companies:** "Out of 100 big companies, 73 mention cyberattacks." Use 100 icons (not 1,000, which exaggerates), one or two colours only.
- **Familiar comparisons:** use the company brands people know (Apple, Coca-Cola, Walmart) as anchors: "Your favourite shop worries about X." A personal-result quiz ("Which sector's worries are most like yours?") follows the dialect-quiz model.
- Show other people's guesses only if aggregate data can be stored for free (e.g. Vercel KV free tier / Supabase free tier). Otherwise compare guess vs reality only, which is the part the research supports most.

### Gaps
- No primary Upshot write-up of "You Draw It" design lessons was found.
- No study found on quizzes specifically for financial risk literacy.

## 4. What should we avoid (fear-mongering, false precision)?

### Takeaway
The main risks are **false precision** (a single exact % that looks like a prediction), **implying absolute danger from a relative score**, and **gamification that entertains instead of informs**. The best tools label scores as relative, show uncertainty, say what the score is *not*, and pair warnings with actions.

### Cited Findings
- The Frey & Osborne "47% of US jobs at high risk" figure behind Will Robots Take My Job measured whether **tasks** could be automated, not whole jobs, and was not peer-reviewed when published. — [Digital Trends](https://www.digitaltrends.com/?p=1190145)
- An OECD/World Bank-linked estimate put the share at about 9% and said automation more often changes tasks within jobs than removes jobs: a fivefold gap from the same question. — [World Economic Forum](https://www.weforum.org/stories/2016/11/a-robot-coming-to-take-your-job-probably-not/)
- AI-exposure sources stress that high exposure does not mean job loss; the Post's 2026 version adds "adaptability" to the picture. — [Yahoo Finance](https://finance.yahoo.com/news/ai-job-chart-economic-study-185325808.html); [FlowingData 2026](https://flowingdata.com/2026/03/17/jobs-vulnerable-to-ai/)
- FEMA explicitly says NRI scores are relative and ratings are qualitative with no fixed numeric cut-offs; GAO criticised missing sensitivity analysis. — [FEMA](https://hazards.fema.gov/nri/understanding-scores-ratings); [GAO-26-107894](https://www.gao.gov/assets/gao-26-107894.pdf)
- First Street states its score is not the official insurance determination and can change with model updates. — [First Street help](https://help.firststreet.org/hc/en-us/articles/360053574994)
- AQI messaging stresses who is affected and what to do, not just how bad it is. — [EPA AQI table](https://www3.epa.gov/airnow/mobile/AQItable.htm); [American Lung Association](https://lung.org/clean-air/outdoors/air-quality-index)
- 1,000-icon arrays make risks look more serious than 100-icon arrays: display choices change perceived severity. — [Galesic et al. 2009](https://pure.mpg.de/pubman/item/item_2099767_5/component/file_2562291/MG_Using_2009.pdf)
- Gamification can distract or mislead rather than educate. — [11:FS](https://www.11fs.com/article/gamification-in-fintech-financial-literacy-or-just-engagement)

### Inferences
- **Core honesty line for "Which risks affect me?":** "This shows what big companies *say worries them* in official filings, not the chance it will happen to you." Put it next to the result, not in a footer.
- Never output a single % "risk to you". Use words (Low to Very High, relative to other sectors) plus the raw fact ("mentioned by 41 of 100 companies").
- Each risk card ends with a calm, practical line (AQI style): what it could mean for prices, jobs or savings in everyday terms, and what to watch. No red-alarm styling for everything; reserve the strongest colour for real changes (new this year).
- Avoid rewards and streak pressure; keep progress indicators neutral.
- The site's classifications come from an LLM and a Claude-labelled gold set (not human). Show a short "how we know" note and avoid the word "accuracy" (see project memory).

### Gaps
- No user research found comparing fear vs neutral framing for corporate risk information specifically.
- Paid data flags: First Street detailed property data and APIs are commercial beyond the free lookup (not verified this session); FT and Bloomberg graphics sit behind paywalls; Simply Wall St Narratives requires an account. All suggestions above use only the site's own data or free public sources (BLS, FEMA NRI, OWID CC BY, Yale Budget Lab open source).
