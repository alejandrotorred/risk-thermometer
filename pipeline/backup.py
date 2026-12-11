"""Weekly backup: the data/ folder + every database table, in one dated zip.

Why: the AI labels in data/processed/topics/ cost days of free Gemini quota, and
the free Supabase plan has no backups we can download. If this laptop dies or
the database is lost, this zip is how we get everything back.

What goes in the zip (security review, fix B):
  data/...            the whole data/ folder (downloads, AI labels, summaries)
  db/<table>.csv      every table in the "public" schema, exported with COPY
  db/sql/*.sql        the files that create the tables and their rules
  manifest.json       date, database version, row count of each table

Where: OneDrive\\Backups\\<project-name>\\, so OneDrive copies it to the cloud.
Only the newest KEEP zips are kept. Change the folder with BACKUP_DIR in .env.

Run:      uv run --env-file .env python pipeline/backup.py
          (add --log to write the output to last_run.log in the backup folder;
          the weekly Windows task does this, because it runs with no window)
          --db-only: only the database (no data/ folder). The weekly GitHub job
          (.github/workflows/backup-weekly.yml) uses it, so backups no longer need
          this laptop; BACKUP_DIR then points to a folder the job uploads.
Restore:  see docs/operations/backup.md
"""

import csv
import io
import json
import os
import re
import sys
import zipfile
from datetime import datetime
from pathlib import Path

import psycopg

from config import PROJECT_NAME

ROOT = Path(__file__).resolve().parent.parent  # the project folder
KEEP = 8  # about two months of weekly backups

# Never exported (security review 2026-11-24): analyst_config holds the analyst's secret
# rate-limit token (set again by hand after a restore, see pipeline/sql/schema_analyst.sql), and
# analyst_calls only holds hashed visitor IDs for the hourly limit (no value in a backup).
# The weekly zips are uploaded to GitHub, so no secret may be inside.
SKIP_TABLES = {"analyst_config", "analyst_calls"}
# Safety net (2026-11-29): backup_reader now reads NEW tables automatically
# (roles_backup.sql), so a future table whose name looks secret is skipped too, with a
# warning, even if nobody remembered to add it above. Fail safe, not fail open.
SECRET_NAME = re.compile(r"secret|token|password|credential|api_?key|config|session")


def skipped(name: str) -> bool:
    return name in SKIP_TABLES or bool(SECRET_NAME.search(name))

# "Risk Thermometer" -> "risk-thermometer" (the name lives in one place only).
SLUG = re.sub(r"[^a-z0-9]+", "-", PROJECT_NAME.lower()).strip("-")


def backup_dir() -> Path:
    """BACKUP_DIR from .env if set, otherwise <OneDrive>/Backups/<slug>."""
    if os.environ.get("BACKUP_DIR"):
        return Path(os.environ["BACKUP_DIR"])
    onedrive = os.environ.get("OneDrive")  # Windows sets this when OneDrive is installed
    if not onedrive:
        sys.exit("No OneDrive folder found. Set BACKUP_DIR in .env.")
    return Path(onedrive) / "Backups" / SLUG


def add_data_folder(zf: zipfile.ZipFile) -> int:
    """Copy every file under data/ into the zip. Returns the number of files."""
    count = 0
    for path in sorted((ROOT / "data").rglob("*")):
        if path.is_file():
            zf.write(path, path.relative_to(ROOT).as_posix())
            count += 1
    return count


def add_database(zf: zipfile.ZipFile) -> dict:
    """Export each public table as CSV with COPY. Returns info for the manifest."""
    tables = {}
    # connect_timeout: with no internet, fail after 30 seconds instead of hanging.
    with psycopg.connect(os.environ["DATABASE_URL"], connect_timeout=30) as conn:
        version = conn.execute("show server_version").fetchone()[0]
        all_names = [r[0] for r in conn.execute(
            "select tablename from pg_tables where schemaname = 'public' order by 1")]
        names = [n for n in all_names if not skipped(n)]
        for n in sorted(set(all_names) - set(names) - SKIP_TABLES):
            print(f"WARNING: skipped table {n!r} (name looks secret). Add it to SKIP_TABLES "
                  "if that is right, or rename it.")
        for name in names:
            buffer = io.BytesIO()
            # COPY sends the whole table as CSV in one stream (fast, exact).
            # sql.Identifier would be stricter, but the names come from pg_tables itself.
            with conn.cursor().copy(f'copy public."{name}" to stdout with (format csv, header)') as copy:
                for chunk in copy:
                    buffer.write(chunk)
            zf.writestr(f"db/{name}.csv", buffer.getvalue())
            tables[name] = conn.execute(f'select count(*) from public."{name}"').fetchone()[0]
    return {"server_version": version, "tables": tables}


def check_zip(path: Path, manifest: dict) -> None:
    """Open the finished zip again and prove it is complete and readable."""
    with zipfile.ZipFile(path) as zf:
        bad = zf.testzip()  # reads every file and checks its checksum
        if bad:
            sys.exit(f"Backup is damaged: {bad}")
        for name, expected in manifest["database"]["tables"].items():
            with zf.open(f"db/{name}.csv") as f:
                rows = sum(1 for _ in csv.reader(io.TextIOWrapper(f, encoding="utf-8"))) - 1
            if rows != expected:
                sys.exit(f"Table {name}: {rows} rows in the zip, {expected} in the database")


def remove_old(folder: Path) -> list[str]:
    """Keep only the newest KEEP backups. The date in the name sorts correctly."""
    zips = sorted(folder.glob(f"{SLUG}_*.zip"))
    old = zips[:-KEEP]
    for path in old:
        path.unlink()
    return [p.name for p in old]


def main() -> None:
    folder = backup_dir()
    folder.mkdir(parents=True, exist_ok=True)
    if "--log" in sys.argv:
        # The weekly task runs with no window (uvw.exe), so print() has nowhere to go.
        # Send all output, including error messages, to a log file next to the backups.
        sys.stdout = sys.stderr = open(folder / "last_run.log", "w", encoding="utf-8")
        print(f"Started {datetime.now().isoformat(timespec='seconds')}")
    stamp = datetime.now().strftime("%Y-%m-%d")
    final = folder / f"{SLUG}_{stamp}.zip"
    # Write to a ".partial" name first: a half-written file never looks like a real backup.
    partial = final.with_suffix(".zip.partial")
    try:
        make_backup(partial)
    except BaseException:  # any error, also Ctrl+C: don't leave half a zip behind
        partial.unlink(missing_ok=True)
        raise
    partial.replace(final)  # replaces today's earlier backup, if there is one
    removed = remove_old(folder)

    with zipfile.ZipFile(final) as zf:
        manifest = json.loads(zf.read("manifest.json"))
    tables = manifest["database"]["tables"]
    size_mb = final.stat().st_size / 1_000_000
    print(f"Backup OK: {final} ({size_mb:.1f} MB)")
    print(f"  {manifest['data_files']} data files, {len(tables)} tables, {sum(tables.values())} rows")
    if removed:
        print(f"  Removed old backups: {', '.join(removed)}")


def make_backup(partial: Path) -> None:
    """Write the zip to `partial` and check it. Stops with an error if anything is wrong."""
    with zipfile.ZipFile(partial, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        files = 0 if "--db-only" in sys.argv else add_data_folder(zf)
        database = add_database(zf)
        for sql in sorted((ROOT / "pipeline" / "sql").glob("*.sql")):
            zf.write(sql, f"db/sql/{sql.name}")
        manifest = {
            "project": PROJECT_NAME,
            "created": datetime.now().isoformat(timespec="seconds"),
            "data_files": files,
            "database": database,
        }
        zf.writestr("manifest.json", json.dumps(manifest, indent=2))

    check_zip(partial, manifest)


if __name__ == "__main__":
    main()
