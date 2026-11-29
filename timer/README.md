# Jobs timer (Cloudflare Worker)

**Why:** GitHub starts scheduled jobs hours late, or skips them, when it is busy (seen
2026-11-28: daily jobs ~8 h late, a 9 h gap in the hourly job). Cloudflare's cron triggers
run on time, so this tiny Worker asks GitHub to start each job at the right minute.

**How it works**

| Piece | What it does |
|---|---|
| `cloudflare.config.ts` | One cron trigger, every 10 minutes (free plan: 5 triggers, 100,000 requests/day) |
| `src/schedule.ts` | Pure function: which workflow is due at this minute (UTC). Tested in `src/schedule.test.ts` |
| `src/index.ts` | Calls GitHub's `workflow_dispatch` API (the same as the "Run workflow" button) |
| `.github/workflows/*.yml` | Daily jobs keep a GitHub schedule **3 hours later** as a backup. A small `gate` job skips it when the on-time run already worked. The hourly job has no GitHub schedule (a backup every hour would double the Actions minutes) |
| `pipeline/job_watch.py` | Still the alarm: if any job is late, the daily job fails and GitHub emails the owner |

| Job | On time (Cloudflare) | Backup (GitHub, skipped if not needed) |
|---|---|---|
| `events-daily.yml` | 09:00 UTC daily | 12:00 UTC |
| `tenk-nightly.yml` | 10:30 UTC daily | 13:30 UTC |
| `backup-weekly.yml` | Sunday 06:00 UTC | Sunday 09:00 UTC |
| `events-live.yml` | :20 each hour, 10:00-03:59 UTC, while EDGAR is open | none (job_watch alarm after 10 h) |

**Secret:** `GITHUB_TOKEN`, a GitHub *fine-grained* token with access to **this repository
only** and one permission: **Actions: Read and write**. It lives only in Cloudflare (Worker
→ Settings → Variables and Secrets), never in the repository.

**When the token expires** the Worker's calls fail (401 in the Worker's logs). The daily jobs
still run from their GitHub backup lines, and job_watch reports the hourly job as late, so
you get an email. Fix: make a new token with the same settings and replace the secret.

**Commands** (in `timer/`):

```
npm test         # schedule tests
npx cf deploy    # publish the Worker (cf CLI, signed in with `cf auth login`)
```

New token (yearly, it expires 2027-11-29): Cloudflare dashboard → Workers → `jobs-timer` →
Settings → Variables and secrets → edit `GITHUB_TOKEN`. Or run `.\set-token.ps1` in `timer/`
(hidden prompt; deploys with a temp git-ignored file, then deletes it). Redeploys keep the secret.

To change a time: edit `src/schedule.ts` + its test, and the backup cron line and comment in
the matching workflow file.
