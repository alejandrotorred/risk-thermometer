# Lesson 05: Loading data into a database safely

Reading time: about 8 minutes. The four ideas behind `pipeline/load_db.py`, which copies our JSON files into Supabase. Practised in SQLite, which writes `?` where psycopg (Postgres) writes `%s`.

---

## 1. Connection
A **connection** is an open line between Python and the database. With psycopg:

```python
import os, psycopg
with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
    rows = conn.execute("select count(*) from companies").fetchall()
```

`DATABASE_URL` comes from `.env` (address + user + password). `with` closes the line at the end, even after an error.

## 2. Parameters: never glue values into SQL
```python
conn.execute("INSERT INTO companies (ticker, name) VALUES (%s, %s)", (ticker, name))
```
The SQL and the values travel **separately**. The database never confuses a value with a command.

Why it matters: **SQL injection**. If you glue text into SQL with an f-string, a value can change the command. In the lesson, the "ticker" `x' OR '1'='1` turned
`WHERE ticker = 'x' OR '1'='1'`, which is always true, so it returned Nike. With a parameter, the same text found nothing, which is correct. Our 10-K paragraphs are full of quotes and apostrophes, so even by accident, glued SQL would break.

## 3. Commit and rollback: all or nothing
Changes are a **package** (a *transaction*) until you **commit**. **Rollback** throws the package away. In the lesson, Boeing was inserted, then rolled back, and it was gone.

For the loader this means: load one company in one transaction. If anything fails halfway, nothing of that company is saved, and we never get half a company in the database. (psycopg's `with psycopg.connect(...)` commits at the end if there was no error, and rolls back if there was.)

## 4. Upsert: safe to run again
```sql
INSERT INTO companies (ticker, name) VALUES (%s, %s)
ON CONFLICT (ticker) DO UPDATE SET name = excluded.name
RETURNING id
```
- **Upsert** = "update or insert". If the ticker is new, insert it. If it already exists (the `UNIQUE` rule would refuse it), update it instead. `excluded` means "the values I just tried to insert".
- **`RETURNING id`** gives back the row's ID, new or old. We need it: a filing must store its company's `id`, a paragraph its filing's `id`.
- In the lesson, running it twice gave **the same id and one row**. Like `label_all.py`, the loader can be stopped and re-run without making duplicates.

## Words to remember
- **Connection**, **parameter**, **SQL injection**
- **Transaction**, **commit**, **rollback**
- **Upsert** (`ON CONFLICT … DO UPDATE`), **`RETURNING`**
