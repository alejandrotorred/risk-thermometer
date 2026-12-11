"""Find "risk events" in 8-K filings, for ALL US public companies (decision 005).

The 10-K says "this COULD happen to us" (once a year). The 8-K says "this HAPPENED"
(within 4 business days of the event). This script finds the 8-Ks whose items are real
risk events (a material cyberattack, "don't trust our old numbers", bankruptcy...).

Usage (from the project folder):
    uv run --env-file .env python pipeline/events.py 2026-11-16            # one day
    uv run --env-file .env python pipeline/events.py 2026-11-10 2026-11-16  # a range

How it works:
  1. [EXTERNAL] SEC EDGAR daily index: every 8-K filed that day (~400-600), through
                edgartools (our name + email identity, under 10 requests per second).
  2. [EXTERNAL] Each 8-K's header lists its items BY NAME ("ITEM INFORMATION: ...").
                One small request per 8-K.
  3. [CODE]     Keep only the risk items (RISK_ITEMS below) and save the day to
                data/processed/events/<day>.json. No AI: the item tells us the type.

A day that is already saved is skipped, so running the script twice costs nothing
and never counts the same event twice.
"""

import json
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path

from edgar import get_filings

OUT_DIR = Path("data/processed/events")

# The 8-K items we call "risk events": the name exactly as the SEC header writes it
# -> (item number, short plain-English label).
# Left out on purpose: 5.02 (executive changes, ~1 in 4 of all 8-Ks: mostly routine)
# and 8.01 ("other events": anything at all, it would need AI to read).
RISK_ITEMS = {
    "Material Cybersecurity Incidents": ("1.05", "Material cyberattack"),
    "Non-Reliance on Previously Issued Financial Statements or a Related Audit Report or Completed Interim Review": (
        "4.02",
        "Past financial statements can't be trusted",
    ),
    "Material Impairments": ("2.06", "Big loss in the value of something it owns"),
    "Changes in Registrant's Certifying Accountant": ("4.01", "Auditor change"),
    "Bankruptcy or Receivership": ("1.03", "Bankruptcy"),
    # The SEC header says "Cost" (singular); the official item name says "Costs". Both work
    # because matching uses key() below.
    "Cost Associated with Exit or Disposal Activities": ("2.05", "Restructuring or closure"),
    "Notice of Delisting or Failure to Satisfy a Continued Listing Rule or Standard; Transfer of Listing": (
        "3.01",
        "Stock exchange listing problem or move",
    ),
    "Termination of a Material Definitive Agreement": ("1.02", "Important contract ended"),
    "Triggering Events That Accelerate or Increase a Direct Financial Obligation or an Obligation under an Off-Balance Sheet Arrangement": (
        "2.04",
        "Debt became due early",
    ),
}


def key(name: str) -> str:
    """A forgiving form of an item name: lower case, letters only, no final "s" on words.
    So "Costs Associated..." and "Cost Associated..." give the same key."""
    words = "".join(c if c.isalpha() else " " for c in name.lower()).split()
    return " ".join(w.removesuffix("s") for w in words)


# Measured 2026-11-17 on 1,647 8-Ks (10-16 Nov 2026): the header names, checked one by one.
RISK_BY_KEY = {key(name): value for name, value in RISK_ITEMS.items()}


def items_of(filing) -> list[str]:
    """The item names in an 8-K's header, e.g. ["Material Cybersecurity Incidents", ...]."""
    lines = filing.header.text.splitlines()
    return [
        line.split(":", 1)[1].strip()  # "ITEM INFORMATION:\t\tName" -> "Name"
        for line in lines
        if line.strip().upper().startswith("ITEM INFORMATION")
    ]


# Speed: each header takes ~1 s to arrive (measured from Ireland, 2026-12-11), so one at a time
# a busy day took 4 minutes. WORKERS fetch in parallel; the limiter below keeps the total under
# MAX_PER_SECOND, safely below the SEC's 10 requests per second (edgartools also throttles).
WORKERS = 6
MAX_PER_SECOND = 8


class Limiter:
    """At most `rate` starts per second across all threads."""

    def __init__(self, rate: float):
        self.gap, self.next, self.lock = 1 / rate, 0.0, threading.Lock()

    def wait(self) -> None:
        with self.lock:
            now = time.monotonic()
            start = max(now, self.next)
            self.next = start + self.gap
        time.sleep(max(0.0, start - now))


LIMIT = Limiter(MAX_PER_SECOND)


def _items_or_none(filing) -> list[str] | None:
    LIMIT.wait()
    try:
        return items_of(filing)
    except Exception:  # one broken header must not stop the whole day
        return None


def events_on(day: str) -> dict:
    """All risk events filed on one day, plus counts so we can check the run."""
    try:
        filings = list(get_filings(form="8-K", filing_date=day))
    except Exception as e:  # no index for that day (weekend, holiday, not published yet)
        print(f"  {day}: no daily index ({type(e).__name__})")
        filings = []

    with ThreadPoolExecutor(WORKERS) as pool:
        all_names = list(pool.map(_items_or_none, filings))  # same order as filings

    events, failed = [], 0
    for f, names in zip(filings, all_names):
        if names is None:
            failed += 1
            continue
        risky = [RISK_BY_KEY[key(n)] for n in names if key(n) in RISK_BY_KEY]
        if risky:
            events.append({
                "cik": int(f.cik),
                "company": f.company,
                "filed": day,
                "accession": f.accession_no,
                "items": [{"item": num, "label": label} for num, label in risky],
                "url": f.homepage_url,  # the SEC page with all documents of this filing
            })
    return {"day": day, "n_8k": len(filings), "n_failed": failed, "events": events}


def days_between(first: str, last: str) -> list[str]:
    start, end = date.fromisoformat(first), date.fromisoformat(last)
    return [(start + timedelta(n)).isoformat() for n in range((end - start).days + 1)]


def main() -> None:
    if len(sys.argv) not in (2, 3):
        sys.exit("Usage: python pipeline/events.py FIRST_DAY [LAST_DAY]   (dates like 2026-11-16)")
    days = days_between(sys.argv[1], sys.argv[-1])
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    for day in days:
        path = OUT_DIR / f"{day}.json"
        if path.exists():
            print(f"  {day}: already saved, skipped")
            continue
        if date.fromisoformat(day).weekday() >= 5:  # 5 = Saturday, 6 = Sunday: SEC closed
            continue
        result = events_on(day)
        # Save only days that had filings: a day with 0 8-Ks may simply not be published
        # yet (or a holiday), and we want to try it again next time.
        if result["n_8k"]:
            path.write_text(json.dumps(result, indent=1, ensure_ascii=False), encoding="utf-8")
        print(f"  {day}: {result['n_8k']} 8-Ks, {len(result['events'])} risk events, {result['n_failed']} failed")


if __name__ == "__main__":
    main()
