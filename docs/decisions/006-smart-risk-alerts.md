# Decision 006: Smart Risk Alerts

Status: ACCEPTED (2026-11-19). Feature 4.

## What

An in-app notification center (`/alerts`) that tells visitors when something meaningful changed in the real filings, with a watchlist, preferences, read / archive marks, filters and a detail page that explains every alert.

## How alerts are made

`pipeline/alerts.py` runs as the last step of both nightly GitHub jobs (8-K at 09:00 UTC, 10-K at 10:30 UTC). It reads only what is already in the database: no AI call, no AI score.

| Kind | Rule | Needs AI labels? |
|---|---|---|
| `tenk-filed` | every latest 10-K: new / rewritten / removed paragraphs vs the previous one | no |
| `new-topic` | a topic with 0 paragraphs last year and 1+ now | yes, 70%+ in both reports |
| `topic-rewrite` | 3+ paragraphs and 50%+ of a topic new or rewritten; only the 2 biggest per 10-K | yes |
| `sector-spread` | 2+ companies of one sector started covering the same topic | yes |
| `market-trend` | 3+ companies and 20%+ of a 5+ sample started covering a topic; or an 8-K item filed 2x+ its usual rate (needs 120 days of 8-K history, so silent until ~March 2027) | 10-K part: yes |
| `eightk-event` | last 30 days: any risk item for our companies; items 1.05, 4.02, 1.03 for every US company | no |

"Changes in companies you follow" (request item 7) is not a separate row: the website matches every alert against the visitor's watchlist (the **Following** tab, +25 relevance points).

**No duplicates:** `dedup_key` is unique (accession number + topic, or sector + topic + the companies). Inserts say `on conflict do nothing`. Running twice made 0 new alerts (tested 2026-11-19). Alerts keep the accession number and URL, never paragraph ids, because `load_db.py` recreates paragraphs on reload.

**Record:** `alert_runs` keeps one row per run (checked, new, already there, error), also when nothing was new.

## Priority (transparent)

`novelty + magnitude + breadth` (fixed rules, stored with the alert) `+ relevance` (watchlist) `+ recency` (days since filing), computed in the browser. Top = 60+, Notable = 35+, FYI = the rest. The page says "priority is not risk" and shows every part with its rule. No AI score is used anywhere.

## Who follows what: the browser, not accounts

The site has no accounts (Privacy page: "we don't know who you are"). The watchlist, preferences, read and archive marks are kept in `localStorage` (`lib/alert-store.ts`), never sent anywhere. The Privacy page was updated to say so.

Trade-off: marks do not follow you to another device, and we cannot send email. Accepted because accounts need an auth service and personal data, which is a separate decision for the owner.

## Later: email, daily / weekly summaries, push

They need to know where to send, so they come after optional accounts. Plan when that happens:
1. Supabase Auth (free tier) + a `subscriptions` table with the same shape as `UserState` (watch, prefs).
2. A `deliveries` table (alert_id, user_id, channel, sent_at, unique) so each alert is sent once per channel.
3. A step after `alerts.py` that groups new alerts per user by `prefs.frequency` (already used in-app) and sends them through an email provider. Needs an account with a provider: ask the owner first (budget €0).
