# Decision 007: Portfolio Risk Monitor

Status: ACCEPTED (2026-11-20). Feature 3.

## What

`/portfolio` (EN + ES): visitors type their holdings (ticker + allocation, or shares × price) and see the corporate risks those companies disclose, weighted by how much money sits in each. Several portfolios, edit / remove holdings, saved between visits.

## Where portfolios live: the browser, not accounts

The site has no accounts (decision 006, Privacy page). Portfolios are kept in `localStorage` (`web/lib/portfolio-store.ts`, key `rt-portfolios-v1`) and analysed in the browser. The page is pre-built and identical for everyone: it carries the risk data of every covered company (~100, about 15 KB gzipped), so holdings are never sent to the server and one visitor can never see another's. Saved data is re-validated on every read (`parseStore`).

Trade-off: portfolios do not follow you to another device. Syncing would need optional accounts (Supabase Auth + a `portfolios` table with row level security `user_id = auth.uid()`), which is a separate decision for the owner.

## The numbers (web/lib/portfolio.ts, tested)

Three measures, always labelled apart:

| Measure | Formula |
|---|---|
| Companies | holdings whose latest 10-K has 1+ paragraph on the topic |
| % of holdings | companies / holdings with risk data |
| % of portfolio value | weight of those holdings / WHOLE portfolio (not-covered money stays in the denominator) |
| Weighted text share (expert) | Σ weight × (topic paragraphs / labelled paragraphs) / analysed weight |

- **Coverage:** covered = latest 10-K 70%+ labelled; partial = labelled but under 70% (found risks are real, missing ones may be unread); unavailable = not in our data or nothing labelled. Never guessed.
- **Sector concentration:** weight per sector, flag above 40%, HHI.
- **New disclosures:** topics with paragraphs that are new vs the previous 10-K; 10-Ks filed in the last 120 days; emerging-theme early movers (from the Emerging page).
- **History:** previous vs latest 10-K, only holdings with two 70%+ labelled 10-Ks, today's weights.
- **Since your previous analysis:** a snapshot is saved when a portfolio is opened (only if the result changed, max 12); the page compares with the latest different one.
- **Themes:** the brief's 8 themes map to our topics. Interest rates are not a topic: they sit in `macroeconomy`, and the page says so. Geopolitics = `geopolitics` + `tariffs-trade`.

No prices are fetched (budget €0, and we do not invent data): weights come only from what the visitor types.

## Honesty

The page states: disclosures are not probabilities of loss, not investment advice, AI labels are checked against an AI-labelled sample (not yet a person), ~100 companies covered.
