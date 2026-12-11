# Backup and restore

> **Since 2026-11-24 there is also a cloud backup:** `.github/workflows/backup-weekly.yml` runs `backup.py --db-only` every Sunday on GitHub and keeps the zip 90 days (needs the one-time setup in `docs/operations/hosting-and-independence.md`). The laptop task below stays as a second copy that also includes `data/`.

## What is backed up
`pipeline/backup.py` makes one zip per week in `OneDrive\Backups\risk-thermometer\`. OneDrive copies it to the cloud. It keeps the newest 8 zips (about two months).

| In the zip | What it is |
|---|---|
| `data/...` | the whole `data/` folder: SEC downloads, **AI labels** (`data/processed/topics/`), summaries |
| `db/<table>.csv` | every table in the database, exported with Postgres `COPY` |
| `db/sql/*.sql` | the files that create the tables and their security rules |
| `manifest.json` | date, database version, row count of each table |

Size today: about 10 MB per zip.

## When it runs
- A Windows Task Scheduler task called **"Risk Thermometer weekly backup"** runs every **Sunday at 12:00**. If the laptop is off then, it runs at the next start.
- It runs with no window (`uvw.exe`) and writes the result to `last_run.log` next to the zips. "Backup OK" there = it worked.
- By hand, any time: `uv run --env-file .env python pipeline/backup.py`
- To stop it: Task Scheduler → Task Scheduler Library → right-click the task → Disable or Delete.

## Safety checks inside the script
- It writes to `...zip.partial` first, then checks the zip (every file's checksum, and the row count of every table) before giving it the real name. A broken run never replaces a good backup.
- If the database can't be reached, it stops after 30 seconds and deletes the partial file.

## How to restore
**The `data/` folder:** unzip and copy `data/` back into the project folder.

**The database** (for example, into a new Supabase project):
1. In the SQL Editor, run the files from `db/sql/` in this order: `schema.sql`, `schema_events.sql`, `roles_events.sql`, `revoke_public_writes.sql`.
2. Load the tables, parents before children (a "child" row points to a "parent" row, so the parent must exist first): `companies`, `topics`, `event_types`, `filings`, `paragraphs`, `paragraph_topics`, `paragraph_diff`, `event_days`, `risk_events`. For each one, in Python with psycopg:
   ```python
   with conn.cursor().copy('copy public.companies from stdin with (format csv, header)') as cp:
       cp.write(open("db/companies.csv", "rb").read())
   ```
3. Move the id counters (sequences) past the restored ids, for each table with an `id` column:
   `select setval(pg_get_serial_sequence('public.paragraphs', 'id'), max(id)) from public.paragraphs;`
4. Check the row counts against `manifest.json`.

**Tested on 2026-11-18:** every CSV was loaded into a temporary copy of its table (inside a transaction that was cancelled at the end) and compared with the live table: 11,104 rows, 0 differences. All 648 data files in the zip are byte-for-byte identical to the originals.
Also tested: COPY can load the saved ids into the `generated always as identity` id columns, and the `setval` line in step 3 works on them.
