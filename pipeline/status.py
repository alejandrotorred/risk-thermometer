"""Write "this job finished well, just now" for the website's freshness badge.

[CODE] One row per job in pipeline_status (pipeline/sql/schema_live.sql). The site reads it and
shows "checked 12 min ago", and turns the badge amber when a job is later than expected.
Only call it at the END of a run that worked: a failed run must not look fresh.
"""

import json

import psycopg

UPSERT = """
    insert into pipeline_status (job, last_ok_at, detail) values (%s, now(), %s)
    on conflict (job) do update set last_ok_at = now(), detail = excluded.detail"""


def mark_ok(conn: psycopg.Connection, job: str, **detail: int | str) -> None:
    with conn.transaction():
        conn.execute(UPSERT, (job, json.dumps(detail)))
