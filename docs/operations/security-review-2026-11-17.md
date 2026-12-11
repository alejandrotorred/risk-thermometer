# Security review: 2026-11-17

Done by Claude while the owner was away. Scope: everything in the repository (pipeline, website, database rules, git history, packages), plus the plans for GitHub Actions and the S&P 500 scale-up. **Nothing was changed** by this review. Every fix below is a proposal for me (the owner) to approve.

**Short answer:** no serious problems. The secrets are handled well, and the database can only be read by the public. The main things to do are small "defence in depth" steps (a second lock behind the first one) and preparing safely for GitHub Actions and a public repository.

## What was checked, and the result

| # | Check | How | Result |
|---|---|---|---|
| 1 | Secrets in git (now and in all 63 past commits) | searched the full history for Gemini keys (`AIza…`), database URLs with passwords, Supabase keys | ✅ **None.** The only match is the placeholder `PASSWORD` in `.env.example`. |
| 2 | `.env` files ignored by git | `.gitignore`, `web/.gitignore` | ✅ `.env`, `.env.*` and `web/.env*` are ignored; only the `.env.example` files are tracked. |
| 3 | My email or personal data in tracked files | searched for email addresses | ✅ None (only `example.com` and the commit attribution). |
| 4 | Website key reaching the browser | `web/lib/supabase.ts` | ✅ Uses the **publishable** (read-only) key, in variables without the `NEXT_PUBLIC_` prefix, so it stays on the server. |
| 5 | Database: Row Level Security (RLS) on every table | `pg_class`, `pg_policies` | ✅ RLS on for all 6 tables; each has only one rule: "anyone can read". No public functions or views. |
| 6 | Database: can the public role really NOT write? | as role `anon` inside a transaction that was always rolled back: insert, update, delete | ✅ Insert **refused** by RLS; update and delete changed **0 rows**; reading works. Data unchanged afterwards. |
| 7 | Database: grants | `information_schema.role_table_grants` | ⚠️ `anon` still holds INSERT/UPDATE/DELETE/TRUNCATE **grants** (Supabase's default). RLS blocks them today, but it is a single lock. See fix A. **✅ Fixed 2026-11-18** (`pipeline/sql/revoke_public_writes.sql`). |
| 8 | Cross-site scripting (XSS = a page running someone else's code) | searched `web/` for `dangerouslySetInnerHTML`, `innerHTML`, `eval` | ✅ None. React shows 10-K text as plain text. External links use `rel="noreferrer"`. |
| 9 | Company page with a strange ticker in the URL | `web/app/company/[ticker]` | ✅ The ticker goes into a Supabase filter (a parameter, never pasted into SQL), so SQL injection is not possible. |
| 10 | Website packages with known problems | `npm audit --omit=dev` | ⚠️ 4 "moderate", all inside `shadcn` (a command-line helper that adds UI components; the live site never runs it). See fix C. **✅ Fixed 2026-11-18:** production audit now 0. |
| 11 | Python packages with known problems | not checked: needs a tool we don't have (`pip-audit`) | ⏳ Ask before installing (fix D). **✅ Checked 2026-11-18:** 0 known problems (`uv audit`). |
| 12 | Security headers on the website | `web/next.config.ts` | ⚠️ None set (for example, a rule that stops other sites from showing ours inside a frame). See fix E. **✅ Fixed 2026-11-18.** |
| 13 | AI input from 10-K text ("prompt injection" = text that tries to give the AI orders) | `classify.py` | ✅ Low risk: the AI has no tools and cannot act. Its answer must be valid JSON with topics from our fixed list, or it is thrown away. |
| 14 | GitHub repository visibility | `gh repo view` | ✅ **Private** today. Going public is fine (history is clean), but read fix G first. |
| 15 | Backups | — | ⚠️ The free Supabase plan has no backups I can download, and `data/` (including the AI labels, which cost days of quota) exists only on this laptop. See fix B. **✅ Fixed 2026-11-18:** weekly zip to OneDrive (`pipeline/backup.py`). |

## Proposed fixes (in order of value)

**A. Remove the unused write grants from the public role (5 minutes, database).** RLS already blocks writes; this adds a second lock, so a future mistake in a policy cannot open the tables. In Supabase → SQL Editor:

```sql
revoke insert, update, delete, truncate, references, trigger
  on all tables in schema public from anon, authenticated;
alter default privileges in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from anon, authenticated;
```
The website only reads, so nothing breaks. The Python loader uses the `postgres` role, which is not affected. I can run it and test it again in the next session.

> **✅ Done 2026-11-18** with `pipeline/sql/revoke_public_writes.sql` (all 9 tables). Two things this review had missed, now fixed in the same file:
> - **RLS does not cover `TRUNCATE`** (empty a whole table). For truncate, the grant was the only rule in Postgres. Visitors were still safe, because Supabase's web API has no truncate command, but that was a property of the tool, not a rule of ours.
> - **Sequences** (the id counters): the public could use and change them. Now they have no access.
>
> Tested as `anon` (always rolled back): reads work; insert, update, delete, truncate and `setval` are all "permission denied"; row counts unchanged. From outside, with the publishable key: read 200, insert refused (`42501`). Live site 200 in English, Spanish and on a company page. Limit: Supabase's own default rules for tables created by `supabase_admin` can't be changed by us; our tables are created by `postgres`, so they start read-only now.

**B. Back up the expensive data (10 minutes, laptop).** The AI labels (`data/processed/topics/*.json`) cost days of free quota; the downloads can be made again. Proposal: a small script that copies `data/processed/topics/` and a database export (`pg_dump`, a file with all the tables) into a dated folder in my OneDrive or Google Drive once a week. No new account needed.

> **✅ Done 2026-11-18** with `pipeline/backup.py` (guide: `docs/operations/backup.md`). Two changes from the plan: (1) no `pg_dump` (not installed; installing it was not worth it): each table is saved as CSV with Postgres `COPY` through psycopg, and the table designs come from our own `.sql` files; (2) OneDrive only. One zip (about 10 MB) holds all of `data/`, every table and the `.sql` files; the newest 8 are kept. A Windows task runs it every Sunday at 12:00 with no window (`uvw.exe`), writing `last_run.log`. Tested: restore of every table into a temporary copy (rolled back) = 11,104 rows, 0 differences; 648 data files identical; a run with an unreachable database stops after 30 s and leaves no half-written zip.

**C. Move `shadcn` to `devDependencies` (2 minutes, `web/package.json`).** It is a tool used while building, not part of the live site. Then the production audit is clean. Wait until the other session's Supabase step 3 is committed.

> **✅ Done 2026-11-18.** By then the audit had grown to 10 problems (8 "high"), all in shadcn's chain (`@shadcn/registry`, `@dotenvx/dotenvx`, `ts-morph`, and file-matching tools like `picomatch`). They are ReDoS problems (a crafted file pattern makes the tool very slow), which the live site never runs. Note: `app/globals.css` imports `shadcn/tailwind.css`, so shadcn IS used during the build. That is fine as a dev dependency, because Vercel installs dev dependencies before building. Checked: no package version changed (the lockfile only got 227 `"dev": true` marks), `npm audit --omit=dev` = 0, `next build` passes and the CSS contains the shadcn styles. The full audit (with build tools) still lists them; they go away when shadcn updates its packages.

**D. Check the Python packages.** `uvx pip-audit` runs the checker without installing it in the project, but it downloads it, so **ask first**.

> **✅ Done 2026-11-18.** No download was needed: uv 0.13 has its own `uv audit` command (still marked "experimental"). `uv audit --locked` checked the exact versions in `uv.lock` (106 packages, including PyTorch and everything the daily 8-K job uses) against OSV, Google's public database of known security problems. Result: **no known vulnerabilities**. Only package names and versions are sent, nothing personal. A new problem can be published any day, so this is a snapshot: run it again after every `uv add` / `uv lock --upgrade`, or add it to the GitHub Action later.

**E. Security headers (15 minutes, `web/next.config.ts`).** Add: `X-Frame-Options: DENY` (no framing of our site), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and later a Content Security Policy (a list of where the page may load things from). Vercel already adds HTTPS-only (HSTS).

> **✅ Done 2026-11-18** in `web/next.config.ts`, for every address: the three headers above, plus `Content-Security-Policy: frame-ancestors 'none'` (the modern form of "no framing") and `Permissions-Policy` (no camera, microphone, location). Tested on the local server: all 5 headers on pages, the Spanish page and a static file; a test frame was blocked by the browser; pages render with no other console errors. The **full** Content Security Policy (where scripts and styles may load from) is still to do, as its own careful step.

**F. Before GitHub Actions (the nightly job):**
- Put `GEMINI_API_KEY`, `DATABASE_URL` and `EDGAR_IDENTITY` in **GitHub repository secrets**, never in the workflow file.
- Give the workflow the smallest rights: `permissions: contents: read`.
- Pin every action to an exact version (better: its commit hash), so a hacked action update can't run in our job.
- Make a separate database user for the loader, with rights only on our 6 tables, instead of the main `postgres` user. If the GitHub secret ever leaks, the damage stays small.
- Note: GitHub Actions is free without limit for **public** repositories; a private one has 2,000 free minutes a month. Our nightly job should use far less, but check.

**G. Before making the repository public:** history is clean today (check 1). Run the same search again just before, and add a short `SECURITY.md` ("how to report a problem").

> **✅ Done 2026-11-19:** history searched again (101 commits): no keys, tokens, JWTs or database passwords; the email appears only as the commit author. `SECURITY.md` added.

**H. Gemini key safety.** Keep billing **off** on the Google project, so a leaked key can only use up the free quota, never cost money. In Google AI Studio, the key can be limited to the Gemini API only.

**I. Small items.**
- `compare.py` downloads its model from Hugging Face each time it isn't cached ("unauthenticated requests" warning). Pin the model version (`revision=`), so a changed model can't silently change our results. **✅ Done 2026-11-19** (`MODEL_REVISION` in `compare.py`, the version all results used).
- Links to the SEC come from our own database. If we ever accept data from elsewhere, check that each link starts with `https://www.sec.gov/` before showing it.

## For the S&P 500 scale-up (decision 004)

- More companies = more untrusted text going through the parser and the AI. The protections above (fixed topic list, JSON check, no AI tools, plain-text display) already cover it.
- The heavy website queries (decision 004) are also a security issue: a page that downloads ~150 MB per refresh is easy to overload. The summary tables fix both problems.
