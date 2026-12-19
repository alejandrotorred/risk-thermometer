# Owner to-do (when you have a moment)

Things only the owner can do (accounts, settings, posts). Claude adds items here and ticks them when you say they are done.

## Vercel (5 minutes, from `docs/operations/hosting-and-independence.md`)
- [x] Project → Settings → Build and Deployment → **Deployment Retention Policy**: Canceled, Errored, Pre-Production = shortest option; Production = 7 days. Done 2026-11-30: 1 day, 1 day, 1 day, Production 1 week.
- [x] Project → Settings → Environment Variables: check **"Automatically expose System Environment Variables"** is on (needed to skip builds when `web/` did not change). (confirmed 2026-11-30: the skip check read VERCEL_GIT_PREVIOUS_SHA and skipped abe8eb5)

## Monthly check (5 minutes)
- [ ] Vercel dashboard: storage and usage under 80%.
- [ ] GitHub → Actions: the four workflows are green; (the repo is public since 2026-11-30, so Actions minutes are free and unlimited).
- [ ] Supabase: database size (40 MB on 2026-11-29, limit 500 MB).

## Supabase (1 minute)
- [x] (done by Claude, 2026-11-29, owner's OK) `grant usage on schema extensions to tenk_loader;` (lets the nightly job save search vectors).
- [x] (done by Claude, 2026-11-27) Supabase → SQL Editor → paste and Run: `grant delete on risk_summaries to tenk_loader;` (lets the nightly job remove "In short" lines for topics a company no longer has; until then the old lines stay, nothing breaks).

## Waiting for your decision
- [x] Outside timer for the GitHub jobs: done 2026-11-29 (Cloudflare Worker `jobs-timer`, timer/README.md).
- [ ] **Before 2027-11-29:** renew the timer's GitHub token (timer/README.md, "New token").
- [ ] **Mon 21 Dec, LinkedIn post idea (Max, 2026-12-19, owner liked it):** the source check from /year/2026/world. One question ("is the tariff jump real or one database's error?"), the bars (GDELT +370%, Guardian +494%, BBC +437%, CNBC +647%, Fed index +307%), and the honest part: on 3 risks the sources split, so the page makes no claim. Image: the tariff bars section. Re-check numbers on the day; draft in private/linkedin/.
- [ ] LinkedIn post #3 (`private/linkedin/week-3-ready/post-text.txt`): approved, not posted. Re-record the demo first if the homepage changed (`npm run demo`).
- [ ] Contact link + LinkedIn launch post: say when the site feels ready.
- [ ] Reconnect Google Calendar in Claude's connector settings with write access, so Claude can add the token-renewal reminder (22 Nov 2027).
- [ ] Logo/favicon colour: keep the old brown or switch to the new warm orange? (heat colours changed 2026-11-30)
