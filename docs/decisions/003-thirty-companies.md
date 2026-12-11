# 003. The 30 companies for Week 2

- **Status:** **Proposed** (draft by Claude, 2026-11-14). I decide: accept, change or reject.
- **Phase:** Sprint 1, Week 2

## Context

Week 2 scales from 1 company (Apple) to 30. The plan says "30 well-known companies from different sectors". The list decides what our first cross-company finding can say: if all 30 were tech companies, "AI is everywhere" would be a biased result.

## Proposal

About 3 companies per sector, all household names, so non-technical readers recognise them. The list in code: `pipeline/companies.py`.

| Sector | Companies |
|---|---|
| Technology | Apple, Microsoft, Nvidia, Intel, IBM |
| Communication | Alphabet (Google), Meta, Netflix, Disney |
| Consumer | Amazon, Tesla, Nike, McDonald's |
| Consumer staples | Coca-Cola, Procter & Gamble, Walmart |
| Health care | Johnson & Johnson, Pfizer, UnitedHealth |
| Financials | JPMorgan Chase, Visa, Goldman Sachs |
| Energy | ExxonMobil, Chevron |
| Industrials | Boeing, Caterpillar, UPS |
| Materials | Linde (replaced Dow, see Changes) |
| Utilities | NextEra Energy |
| Real estate | American Tower |

## Choices made on purpose (please challenge them)

- **Tech is over-represented (5 of 30).** These are the names readers know best. Counter-argument: it pushes "AI" counts up. When we report "X of 30 companies added AI risks", we should also show it by sector.
- **Fiscal years differ.** Apple's year ends in September; most others end in December. We always compare each company's **two latest 10-Ks**, so the years can differ by company (for example 2025 vs 2024).

## Questions for me (the owner)

1. Swap any company for one I care about (for example a European company with US filings, or a bank I know)?
2. Keep 5 tech companies, or cut to 3 for balance?

## Changes

- **2026-11-14, owner's choice: Linde replaces Dow.** edgartools could not find Item 1A in Dow's 10-K filed 2026-02-03: the file it reads is almost only hidden XBRL data. Linde is the largest US-listed materials company and downloads cleanly.
- **2026-11-14, owner's answer to question 1:** keep this broad list for Week 2. Later, add a **focus group on AI hardware & infrastructure** (chips, semiconductors, robotics, cables, AI); see `docs/master-plan.md`, growth release 1.
- **2026-11-14: ExxonMobil is looked up by CIK 34088** (`CIK_OVERRIDES` in `pipeline/companies.py`). The ticker XOM now points to a new holding company with no 10-K yet.
