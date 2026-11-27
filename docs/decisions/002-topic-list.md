# 002. The fixed list of risk topics

- **Status:** **Accepted with changes** (2026-11-14). Proposed by Claude; decided by me. See "Decision" at the bottom.
- **Phase:** needed for the first LLM call (Week 1) and the classification (Week 2)

## Context

Step 7 of the pipeline asks the LLM: "which topics does this paragraph talk about?". The LLM must choose from a **fixed list**, for three reasons:
1. **Counting needs fixed categories.** "85% of companies disclose tariff risk" only works if every company's paragraphs are labelled with the same word, `tariffs-trade`, not "tariffs" one day and "trade barriers" the next.
2. **Validation.** `CLAUDE.md` says: always validate the LLM's output, allowed topics only. A fixed list makes that a simple check in code: `topic in ALLOWED_TOPICS`.
3. **The website.** Each topic becomes a page on the "thermometer" and, later, an explainer card for non-technical readers.

## Proposal: 15 topics + "other"

| Slug | Plain-language name | Includes | Does NOT include (goes to…) |
|---|---|---|---|
| `macroeconomy` | The economy | Recession, inflation, interest rates, consumer demand | Currency (→ `financial`) |
| `tariffs-trade` | Tariffs and trade barriers | Tariffs, export controls, trade restrictions, sanctions on trade | Wars and political tension in general (→ `geopolitics`) |
| `geopolitics` | Wars and political tension | Conflicts, US–China tensions, political instability, terrorism | Cyberattacks, unless mainly about war between states (→ `cybersecurity`) |
| `supply-chain` | Supply chain | Supplier dependence, component shortages, manufacturing outsourced to one region | How products reach customers: resellers, carriers, distributors, internet access (→ `competition` or `other`) |
| `competition` | Competition | Competitors, price pressure, new entrants, market share | |
| `cybersecurity` | Cyberattacks and data breaches | Hacking, ransomware, data leaks, system outages | Privacy *laws* (→ `regulation-legal`) |
| `artificial-intelligence` | Artificial intelligence | Risks from building, using or regulating AI | |
| `regulation-legal` | Laws, lawsuits and investigations | New laws, privacy laws, antitrust, litigation, government investigations | Taxes (→ `tax`) |
| `tax` | Taxes | Tax rate changes, tax disputes, global minimum tax | |
| `climate-environment` | Climate and natural disasters | Climate change, extreme weather, earthquakes, environmental rules | |
| `talent-labor` | Workers and talent | Hiring, key people, labor costs, strikes, workforce changes | |
| `financial` | Money and markets | Currency exchange, credit risk, debt, liquidity, investments | |
| `intellectual-property` | Patents and ideas | Patents, trademarks, IP lawsuits, counterfeits | |
| `product-quality` | Product defects and safety | Defects, recalls, product safety, quality problems | |
| `health-crises` | Pandemics and health crises | COVID-19, future pandemics, public health emergencies | |
| `other` | Other | Anything that doesn't fit | |

**Rules for the LLM**
- A paragraph can have **1 to 3 topics** (multi-label). Example: "Tariffs on components from China raise our costs" → `tariffs-trade`, `supply-chain`, maybe `geopolitics`.
- Only slugs from this list. Anything else = invalid output → retry or log as an error.

## Choices I made on purpose (please challenge them)

- **No `reputation` or `stock-price` topic.** These words are mostly *consequences*, not risks. In Apple's 2026 section, 27 of 116 paragraphs mention "reputation" and 30 mention "stock price", usually in the closing formula "…can materially adversely affect the Company's business, reputation, … and stock price". A topic that appears in almost every company's text tells the reader little, like a thermometer that always shows the same temperature. Paragraphs truly *about* stock volatility go to `financial`.
- **`tariffs-trade` separate from `geopolitics`.** Tariffs are a hot topic right now and the plan's first example. Merging them would hide the trend.
- **`artificial-intelligence` as its own topic,** even though it's new. Watching it grow is one of the main stories of the site.

## Questions for me (the owner)

1. Are 15 topics too many or too few for a beginner-friendly site? (Fewer = easier to read; more = more detail.)
2. Should `other` be shown on the site, or only used internally to find missing topics?
3. Is there a risk *I* care about as an economist that's missing (e.g. energy prices, demographics, government debt)?

## How we'll check it works

In Week 4 we hand-label 50 paragraphs. If I often hesitate between two topics, their definitions overlap and must be fixed. If many paragraphs end up in `other`, a topic is missing.

## Decision (2026-11-14)

My answers to the 3 questions:

1. **Number of topics: keep about 15.** Detailed enough for analysts; the website can group them visually for beginners later.
2. **`other` is internal only.** It is not shown on the site. We watch its share to find missing topics: if `other` grows, a topic is missing.
3. **Two topics added** (now 17 + `other`):

| Slug | Plain-language name | Includes | Does NOT include (goes to…) |
|---|---|---|---|
| `innovation-rd` | Innovation and new products | Failing to develop or launch new products and technologies, R&D spending that may not pay off, technology bets | Competitors as such (→ `competition`), AI specifically (→ `artificial-intelligence`) |
| `energy-commodities` | Energy and raw materials | Oil, gas and electricity prices, raw-material and commodity prices and availability | Shortages of finished components (→ `supply-chain`), general inflation (→ `macroeconomy`) |

**Evidence:** in the first AI run, Apple paragraph #16 (innovation and R&D investment) was labelled `competition, other`. The `other` showed a missing topic → `innovation-rd`. `energy-commodities` comes from my economics background: energy and commodity prices drive costs across sectors, and mixing them into `macroeconomy` would hide that trend.

**Not added:** reputation (a consequence, not a cause, as argued above) and government debt (rare in company 10-Ks; revisit if `other` shows it).

The list in code: `pipeline/topics.py`.


**Update 2026-11-27 (AI auditor's first list):** three "not" notes added: `supply-chain` excludes sales channels, `geopolitics` excludes cyberattacks, `regulation-legal` excludes tax laws (→ `tax` only). Slugs unchanged. 214 suspect paragraphs labelled again with `pipeline/relabel.py` (144 changed).
