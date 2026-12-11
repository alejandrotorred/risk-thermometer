# Decision 009: Country risk map

Status: ACCEPTED (2026-11-20). Chosen by the owner from `docs/research/ideas-value-2026-11-17.md` (section C, "Country map").

## What

`/countries` (EN + ES): which countries big US companies name in their latest 10-K risk sections. A tile map (one square per country, roughly where it is on the globe), coloured by companies naming it or by companies with new text this year; a detail panel (companies, sectors, previous vs latest 10-K for the same companies, how it is mentioned by AI topic label, one real quote); a table with every number; and a supply chain lens (countries most named in supply-chain paragraphs).

## How

- [CODE] 38 country patterns in `web/lib/countries.ts` (word matching, no AI), run by the existing database functions `theme_paragraphs` (latest 10-Ks) and `theme_counts` (previous vs latest, companies with both). No new database objects.
- Patterns follow `check_theme_patterns` (no quantified groups or backreferences; tested). Lookarounds remove known false hits: New Mexico, Northern Ireland, British Columbia, North vs South Korea, turkey the meat.
- The United States is left out (every company names it). Regions (Europe, Asia) are not counted.
- **Timeout:** Supabase stops a visitor's query after 3 s. All 38 patterns took ~2.7 s alone and timed out when run in parallel, so they run in groups of 10, one query at a time (a few seconds, once per hour thanks to the cache).
- Tile map instead of a geographic map: no map data to download or license, readable at small sizes, fits the "thermal camera" look. The table carries the same numbers for screen readers.

## Limits (shown on the page)

Counts names, not exposure; word matching can miss or over-count (e.g. "china" the dishes, matching ignores case); latest 10-Ks only; not a forecast, not investment advice.

## Navigation

The header gets a 9th link ("Countries", shown from the 2xl width); the phone menu now shows below 2xl so every page stays reachable.
