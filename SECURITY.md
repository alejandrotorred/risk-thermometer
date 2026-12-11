# Security

## Reporting a problem

If you find a security problem in this project (the website, the data pipeline or the
database rules), please **do not open a public issue**. Use GitHub's private
"Report a vulnerability" button in the **Security** tab of this repository instead.

I will answer as soon as I can. This is a one-person, €0 project, so please be patient.

## How the project is protected

- **No secrets in the code.** Passwords and API keys live only in a local `.env` file
  (never committed) and in GitHub Actions secrets.
- **The website can only read.** The database uses Row Level Security, and the public
  role has no write permissions at all (`pipeline/sql/revoke_public_writes.sql`).
- **Each automated job has its own limited database user** (`pipeline/sql/roles_events.sql`,
  `pipeline/sql/roles_tenk.sql`), never the database owner.
- **GitHub Actions are pinned to exact commits**, and each workflow can only read the code.
- **AI answers are validated** (valid JSON, topics from a fixed list only). The AI has no
  tools and cannot act, so text inside a filing cannot make it do anything.

The full review, with what was checked and fixed: [`docs/operations/security-review-2026-11-17.md`](docs/operations/security-review-2026-11-17.md).
