# Hosting plan B and a site that runs on its own

> Written 2026-11-24 (session 42), after Vercel warned "75% of Deployment Storage used".
> Facts are from the official docs read that day (links at the end). Re-check them before a migration: free plans change often.

## 1. Short answer

- **Nothing is charged.** The Hobby plan is free and has no card on it. At the limit, Vercel **blocks new deploys**, but the live site keeps working and the data keeps updating (the jobs run on GitHub, the data lives in Supabase).
- **Vercel cleans up by itself.** Since 16 Sep 2026, when a Hobby team goes over its **10 GB** of deployment storage, Vercel deletes old deployments at once (it always keeps the live one and the last 3).
- **The main cause is fixed:** 95 of the last 177 commits only changed docs or the pipeline, but each one made a full website build. From now on, Vercel skips the build when nothing in `web/` changed (`web/vercel.json`).
- **Migration is plan B, not plan A.** The other free hosts are tighter than Vercel for this site. Use them only if Vercel blocks deploys for a long time or changes its free plan.

## 2. What uses the storage

Every deployment keeps its built pages, images and server code for up to 30 days, even when nobody visits it. The site has ~100 companies × 2 languages of prebuilt pages, the logos, filing images and the search model (`web/public` is 38 MB). Many deploys a day × 30 days = several GB.

## 3. Prevention (in order of effect)

| # | Step | Who | Status |
|---|------|-----|--------|
| 1 | Skip builds when `web/` did not change (`web/vercel.json`, `ignoreCommand`) | Claude | Done, session 42 |
| 2 | Vercel → project → Settings → Build and Deployment → **Deployment Retention Policy**: Canceled, Errored, Pre-Production = shortest; Production = 7 days | Owner (account setting) | To do |
| 3 | Vercel → Settings → Environment Variables: check that **"Automatically expose System Environment Variables"** is on (step 1 needs `VERCEL_GIT_PREVIOUS_SHA`; if it is off, every commit still builds, nothing breaks) | Owner | To check |
| 4 | Push less often: group several commits into one push | Both | Habit |
| 5 | Keep big files out of `web/public` (videos, recordings stay in `docs/`, which is not deployed) | Claude | Habit |

How step 1 works: Vercel runs the command before building. It compares the last deployed commit with the new one, only inside `web/`. "No difference" = skip. If anything is unclear (first deploy, old commit not in Vercel's shallow copy), the command fails and Vercel **builds**, so it can never skip a real website change.

## 4. Action plan by level

| Level | Sign | What to do |
|-------|------|------------|
| **Green** (<80%) | Normal | Nothing. |
| **Amber** (80–100%) | Vercel email or dashboard | Check step 2 is done. Delete old deployments by hand: Vercel → Deployments → ⋯ → Delete (never the one marked "Current"). Pause pushes for a day. |
| **Red** (deploys blocked) | A push does not appear on the site; Vercel says storage is full | The site and data still work. Delete old deployments (Amber), wait up to 48 h for Vercel's cleanup, then push again. Use the time to group changes. |
| **Black** (blocked > 1 week, or Vercel pauses the project / changes the free plan) | Site offline or no deploys for days | Migrate (section 5). |

## 5. Migration (plan B and C)

Nothing in the data side moves: GitHub Actions keeps running the jobs and Supabase keeps the data. Only the **website** (`web/`, Next.js 16) changes host.

### Plan B: Cloudflare Workers + OpenNext (free)

- **Why first:** OpenNext supports every Next.js 16 version, including `"use cache"` and partial prerendering, which this site uses. No storage charge per deploy, 100,000 requests a day free.
- **Risks to test first:** free Workers get only **10 ms of CPU per request**. Our pages are mostly cached, but a cold page that builds HTML (company pages, the analyst) may go over. The script-size limit is described differently by Cloudflare (64 MiB, no compressed limit) and OpenNext (3 MiB compressed): measure our bundle. `proxy.ts` (the language redirect) is "experimental" in OpenNext.
- **Steps (about one day):**
  1. Branch `hosting/cloudflare`. In `web/`: `npm i -D @opennextjs/cloudflare wrangler` (ask the owner first: new packages).
  2. Add `wrangler.jsonc` + `open-next.config.ts` from the OpenNext guide; set the cache to KV or R2 (both free tiers).
  3. Owner creates the free Cloudflare account and the two variables (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`).
  4. `npx opennextjs-cloudflare build` + preview locally; check home, a company page, /emerging, /analyst, /affects-me, search, share image, ES pages.
  5. Deploy to `<name>.workers.dev`. Compare speed and errors for a few days while Vercel is still live.
  6. Switch: update the address in `lib/` config (site URL, share image), README, LinkedIn links.
- The project rule says: use the `cf` CLI unless the project has a Wrangler config. After step 2 it does, so Wrangler is used from then on.

### Plan C: Netlify (free, 300 credits a month)

- Supports Next.js "Cache Components". But a production deploy costs **15 credits**, so only **~20 deploys a month** on the free plan, plus bandwidth (20 credits per GB). What happens when credits run out is not documented for the free plan.
- Use only if plan B fails. Same steps: connect the repo, Root Directory `web`, the two variables.

### Not suitable

Render / Railway free plans sleep after inactivity (slow first visit) or have trial credits only. GitHub Pages and static hosts cannot run this site (it needs a server for cached pages, the analyst and search).

### The address problem

Moving host changes the address (`risk-thermometer.vercel.app` → something else), and old links (LinkedIn) break. An own domain (~€10/year, not free) would make any future move invisible. Decide when the site gets its final name.

## 6. A site that runs on its own

### What runs where (after session 42)

| Job | Where | When | Laptop needed? |
|-----|-------|------|----------------|
| Hourly 8-K check (`events_live.py`) | GitHub Actions | :20 every hour, weekdays while EDGAR is open | No |
| Daily 8-K events + alerts (`events_daily.py`, `alerts.py`) | GitHub Actions | 09:00 UTC daily | No |
| Nightly 10-K: check, download, compare, AI labels, vectors, theme cache, alerts, monthly report | GitHub Actions | 10:30 UTC daily | No |
| Website pages refresh with new data | Vercel (cached pages renew every few minutes/hours) | Automatic, no deploy needed | No |
| **Watchdog** (`job_watch.py`): emails the owner when a job is late | GitHub Actions (inside the daily 8-K and nightly 10-K jobs) | Daily | No — **new** |
| **Database backup** (`backup.py --db-only`) | GitHub Actions, kept 90 days | Sunday 06:00 UTC | No — **new**, needs the owner's one-time setup (below) |
| Old laptop backup (data/ folder + database to OneDrive) | Windows Task Scheduler | Sunday 12:00 | Yes. Keep it as a second copy; the `data/` downloads can be re-fetched from the SEC, and the AI labels are in the database |
| Labelling the backlog (Phase 0, `large` group: `label_all.py`) | Laptop, by hand | When we choose | Yes. This is **growth work**, not daily upkeep. The site stays live and updated without it. Moving it to GitHub is a later step (it reads files on disk today, not the database) |

### Remaining risks, and the answer to each

| Risk | What would happen | Answer |
|------|-------------------|--------|
| A job breaks (SEC change, package update, expired secret) | That part of the data stops updating | GitHub emails on every failed run; the watchdog also emails when a job silently stops; the site's freshness badge turns amber |
| GitHub's 60-day rule: scheduled workflows are disabled after 60 days without commits | All jobs stop | The docs say this for **public** repos; for private ones it is not stated. GitHub emails before disabling. Any commit resets the clock: commit at least once a month (we commit far more) |
| Supabase free project paused after 1 week of inactivity | Site shows no data | The jobs query the database every day, so it never goes a week idle |
| GitHub Actions free minutes (~2,000/month for a private repo) | Jobs stop at the limit until next month | Measured use ~650/month (hourly job ~400, daily ~60, nightly ~45, + new-10-K nights, + backup ~8). If it gets close: make the hourly job run every 2 hours, or make the repo public (unlimited minutes for public repos; check no secret is in the code first) |
| Gemini free quota or model retired | New 10-Ks load without AI labels | `llm_client` is the one place to switch model/provider; the nightly job keeps loading text and comparisons |
| Supabase 500 MB database limit | Writes fail | Database is 35 MB today (8 MB zipped). Check monthly |
| Vercel blocks deploys | Code changes do not go live; data still updates | Section 4 |

### Owner's one-time setup for the cloud backup

1. Supabase → SQL Editor: paste and run `pipeline/sql/roles_backup.sql`.
2. In a separate query (never saved): `alter role backup_reader with password '<a long random password>';`
3. GitHub → repository → Settings → Secrets and variables → Actions → New secret `BACKUP_DATABASE_URL` = the Session pooler string with `backup_reader` and that password.
4. Actions tab → "Weekly database backup" → Run workflow. The zip appears under Artifacts on the run's page.

(Claude can do steps 1, 2 and 3 with the owner's OK: it creates a database login and a GitHub secret, which counts as an account change.)

### Monthly 5-minute check (owner)

- Vercel dashboard: storage and usage under 80%.
- GitHub → Actions: all four workflows green; Settings → Billing: minutes used.
- Supabase → Project → database size.
- The site's freshness badge is not amber.

## Sources (read 2026-11-24)

- Vercel: [deployment storage](https://vercel.com/docs/deployment-storage), [retention](https://vercel.com/docs/deployment-retention), [Hobby retention change (16 Sep 2026)](https://vercel.com/changelog/hobby-projects-now-retain-fewer-deployments-to-free-up-storage), [Hobby plan](https://vercel.com/docs/plans/hobby), [fair use](https://vercel.com/docs/limits/fair-use-guidelines), [ignoreCommand](https://vercel.com/docs/project-configuration/vercel-json#ignorecommand), [system variables](https://vercel.com/docs/environment-variables/system-environment-variables)
- GitHub: [schedule event](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows), [Actions billing](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions)
- Supabase: [pricing](https://supabase.com/pricing)
- Cloudflare: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [OpenNext for Cloudflare](https://opennext.js.org/cloudflare)
- Netlify: [pricing](https://www.netlify.com/pricing/), [Next.js on Netlify](https://docs.netlify.com/frameworks/next-js/overview/)
