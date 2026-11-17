"""Which companies we follow. The list itself lives in companies.csv (decision 004).

A CSV file ("comma-separated values") is a plain table that Excel, Google
Sheets and Python can all read, so adding a company = adding one line there.

Columns: ticker, name, sector, group, cik
  group = core30       the 30 companies of Week 2 (decision 003), live on the website
          ai-hardware  the AI hardware supply chain focus group (stage 1)
          large        the largest other S&P 500 companies (stage 1)
  cik   = only when a ticker must be looked up by the SEC's permanent number.
          XOM now points to "ExxonMobil Holdings Corp", a new holding company with
          no 10-K yet; the 10-K history belongs to the old "Exxon Mobil Corp".
          BRK-B: the share class letter makes ticker lookups unreliable.

What the rest of the code uses:
  COMPANIES      ticker -> (name, sector), ONLY the core30. Charts and the default
                 runs of batch/label_all/load_db use this, so they don't change
                 until we decide to grow the website.
  ALL_COMPANIES  the same for every line of the file.
  in_group(...)  the tickers of one group, e.g. in_group("ai-hardware").
"""

import csv
from pathlib import Path

_FILE = Path(__file__).resolve().parent / "companies.csv"

with _FILE.open(encoding="utf-8", newline="") as f:
    _ROWS = list(csv.DictReader(f))  # one dict per line: {"ticker": "AAPL", ...}

ALL_COMPANIES: dict[str, tuple[str, str]] = {r["ticker"]: (r["name"], r["sector"]) for r in _ROWS}
COMPANIES: dict[str, tuple[str, str]] = {
    r["ticker"]: (r["name"], r["sector"]) for r in _ROWS if r["group"] == "core30"}
CIK_OVERRIDES: dict[str, int] = {r["ticker"]: int(r["cik"]) for r in _ROWS if r["cik"]}
GROUPS: dict[str, str] = {r["ticker"]: r["group"] for r in _ROWS}


def in_group(group: str) -> list[str]:
    return [t for t, g in GROUPS.items() if g == group]
