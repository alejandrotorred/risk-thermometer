# Lesson 04: Databases and SQL

Reading time: about 10 minutes. This is the idea behind Week 3: our data moves from JSON files into a database, so the website can ask it questions.

---

## 1. What is a database?

A **database** is a program that stores data and answers questions about it. Think of a set of very strict spreadsheets:

| Spreadsheet | Database |
|---|---|
| a sheet | a **table** |
| a column header | a **column**, with a fixed **type** (`INTEGER` = whole number, `TEXT` = words) |
| a line | a **row** (one record, e.g. one company) |
| anyone can type anything anywhere | **rules** refuse bad data |

**SQL** (Structured Query Language) is the language we use to talk to a database. We practised with **SQLite** (built into Python). Supabase uses **PostgreSQL** ("Postgres"), which speaks almost the same SQL.

## 2. The first commands

```sql
CREATE TABLE companies (
    id     INTEGER PRIMARY KEY,     -- unique ID, given out by the database
    ticker TEXT NOT NULL UNIQUE,    -- can't be empty, no duplicates
    name   TEXT NOT NULL,
    sector TEXT NOT NULL
);

INSERT INTO companies (ticker, name, sector) VALUES ('NKE', 'Nike', 'Consumer');

SELECT name FROM companies WHERE sector = 'Financials';
```

- `CREATE TABLE` makes a table. `INSERT` adds a row. `SELECT … FROM … WHERE …` asks a question: "these columns, from this table, only rows that match".
- **Primary key:** the unique ID of each row.
- **Constraints** (rules): `NOT NULL`, `UNIQUE`. When we inserted Nike twice, the database answered `UNIQUE constraint failed: companies.ticker` and refused. Same idea as `validate()` checking the AI's answers: **bad data is stopped at the door**.

## 3. Two tables connected: foreign keys and JOIN

Each paragraph belongs to one company. We don't copy "Nike, Consumer" into every paragraph. The paragraph stores only the company's `id`:

```sql
CREATE TABLE paragraphs (
    id         INTEGER PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES companies(id),  -- foreign key
    topic      TEXT NOT NULL
);
```

A **foreign key** is a pointer to a row in another table. Why not copy? If a company changes its sector, we fix **one** row, not hundreds.

To use both tables together:

```sql
SELECT c.sector, COUNT(*) AS n
FROM paragraphs p
JOIN companies c ON c.id = p.company_id
WHERE p.topic = 'supply-chain'
GROUP BY c.sector;
```

Read it in this order:
1. `FROM paragraphs p` … `WHERE` keeps only the supply chain paragraphs (`p` and `c` are short nicknames).
2. `JOIN companies c ON c.id = p.company_id` finds each paragraph's company, so each row also knows its sector.
3. `GROUP BY c.sector` + `COUNT(*)` makes one group per sector and counts it.

Result with our practice data: `('Consumer', 1)`, `('Industrials', 1)`. **Financials does not appear**: no JPMorgan paragraph survived step 1. A sector with zero matches is missing, not shown as 0 (important when we draw charts).

This query does what `chart_supply_sectors.py` does in Python, in a few lines. And changing one word (`'regulation-legal'`) answers a new question at once. That's why the website will use a database: each click is a new question.

## Words to remember
- **Table, row, column, type**
- **Primary key:** unique ID of a row
- **Foreign key:** a column that points to another table's primary key
- **Constraint:** a rule the database enforces (`NOT NULL`, `UNIQUE`, `REFERENCES`)
- **Query:** a question written in SQL
- **JOIN:** connect rows of two tables
- **GROUP BY / COUNT:** group rows and count each group
