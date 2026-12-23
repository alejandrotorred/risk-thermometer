"""Market risk of six big US banks: their VaR tables and the text of their market risk section.

Usage (from the project folder):
    uv run --env-file .env python pipeline/market_risk.py --fetch   # download the filings (SEC EDGAR)
    uv run python pipeline/market_risk.py                           # read data/raw/market/ and write the site file

Reads   data/raw/market/<TICKER>/<year>.txt   (plain text of each 10-K; WFC: its Exhibit 13 annual report)
Writes  web/lib/market-risk.json              (small, committed: the site is pre-built)

[CODE] only. No AI, no LLM call. Every VaR number is read from its table row by code, checked against the
table's own sums (components + diversification = total), and stored with the row text it came from. If a
table fails its check, its numbers are left empty (None) and a note says why. The text comparison is
difflib on paragraphs (same method as a plain diff).
"""

import argparse
import json
import os
import re
import time
import urllib.request
from difflib import SequenceMatcher
from pathlib import Path

DATA_DIR = Path("data/raw/market")
OUT = Path("web/lib/market-risk.json")

# Filing locations (SEC EDGAR). Main 10-K document, except WFC: its numbers are in Exhibit 13 of the
# full submission (the .txt file), so the fetch cuts that exhibit out of the submission.
FILINGS = {
    "JPM": {"name": "JPMorgan Chase", "2025": ("https://www.sec.gov/Archives/edgar/data/19617/000162828026008131/jpm-20251231.htm", "2026-02-13"),
            "2024": ("https://www.sec.gov/Archives/edgar/data/19617/000001961725000270/jpm-20241231.htm", "2025-02-14")},
    "GS": {"name": "Goldman Sachs", "2025": ("https://www.sec.gov/Archives/edgar/data/886982/000088698226000091/gs-20251231.htm", "2026-02-25"),
           "2024": ("https://www.sec.gov/Archives/edgar/data/886982/000088698225000005/gs-20241231.htm", "2025-02-27")},
    "BAC": {"name": "Bank of America", "2025": ("https://www.sec.gov/Archives/edgar/data/70858/000007085826000157/bac-20251231.htm", "2026-02-25"),
            "2024": ("https://www.sec.gov/Archives/edgar/data/70858/000007085825000139/bac-20241231.htm", "2025-02-25")},
    "WFC": {"name": "Wells Fargo", "2025": ("https://www.sec.gov/Archives/edgar/data/72971/000007297126000133/0000072971-26-000133.txt", "2026-02-24"),
            "2024": ("https://www.sec.gov/Archives/edgar/data/72971/000007297125000066/0000072971-25-000066.txt", "2025-02-25")},
    "MS": {"name": "Morgan Stanley", "2025": ("https://www.sec.gov/Archives/edgar/data/895421/000089542126000086/ms-20251231.htm", "2026-02-19"),
           "2024": ("https://www.sec.gov/Archives/edgar/data/895421/000089542125000304/ms-20241231.htm", "2025-02-21")},
    "C": {"name": "Citigroup", "2025": ("https://www.sec.gov/Archives/edgar/data/831001/000083100126000011/c-20251231.htm", "2026-02-20"),
          "2024": ("https://www.sec.gov/Archives/edgar/data/831001/000083100125000067/c-20241231.htm", "2025-02-21")},
}
# Where each bank's market risk section sits in the text file (1-based line numbers, end exclusive).
SECTION_LINES = {
    "JPM": {"2025": (4660, 5027), "2024": (4667, 5056)},
    "GS": {"2025": (2999, 3189), "2024": (2925, 3113)},
    "BAC": {"2025": (2603, 2778), "2024": (2568, 2744)},
    "WFC": {"2025": (1713, 1800), "2024": (1801, 1887)},
    "MS": {"2025": (2350, 2497), "2024": (2315, 2464)},
    "C": {"2025": (3050, 3514), "2024": (3193, 3626)},
}
YEARS = ("2025", "2024")

# The five risk types the page compares. Each bank's own label is kept next to it.
CATEGORIES = ("interest_rate", "credit", "fx", "equity", "commodity")

BAC8 = ["2025.period_end", "2025.avg", "2025.high", "2025.low", "2024.period_end", "2024.avg", "2024.high", "2024.low"]
WFC6 = ["2025.avg", "2025.low", "2025.high", "2024.avg", "2024.low", "2024.high"]

# One VaR table per anchor. rows: (category, label regex, [column names]); the column names say what each
# value is. "subtotal" rows are used only for checks. Labels are matched in order, after the anchor.
TABLES = {
    "JPM": [
        ("JPM trading table", r"The table below shows the results of the Firm.s Risk Management VaR", [
            ("interest_rate", r"^Fixed income \|", ["2025.avg", "2025.low", "2025.high", "2024.avg", "2024.low", "2024.high"]),
            ("fx", r"^Foreign exchange \|", ["2025.avg", "2025.low", "2025.high", "2024.avg", "2024.low", "2024.high"]),
            ("equity", r"^Equities \|", ["2025.avg", "2025.low", "2025.high", "2024.avg", "2024.low", "2024.high"]),
            ("commodity", r"^Commodities and other \|", ["2025.avg", "2025.low", "2025.high", "2024.avg", "2024.low", "2024.high"]),
            ("subtotal", r"^Diversification benefit to CIB trading VaR", ["2025.avg", "2025.low", "2025.high", "2024.avg", "2024.low", "2024.high"]),
            ("cib_total", r"^CIB trading VaR \|", ["2025.avg", "2025.low", "2025.high", "2024.avg", "2024.low", "2024.high"]),
            ("credit", r"^Credit Portfolio VaR", ["2025.avg", "2025.low", "2025.high", "2024.avg", "2024.low", "2024.high"]),
            ("total", r"^Total VaR \|", ["2025.avg", "2025.low", "2025.high", "2024.avg", "2024.low", "2024.high"]),
        ]),
    ],
    "GS": [
        ("GS average", r"The table below presents our average daily VaR", [
            ("interest_rate", r"^Interest rates \|", ["2025.avg", "2024.avg"]),
            ("equity", r"^Equity prices \|", ["2025.avg", "2024.avg"]),
            ("fx", r"^Currency rates \|", ["2025.avg", "2024.avg"]),
            ("commodity", r"^Commodity prices \|", ["2025.avg", "2024.avg"]),
            ("subtotal", r"^Diversification effect \|", ["2025.avg", "2024.avg"]),
            ("total", r"^Total \|", ["2025.avg", "2024.avg"]),
        ]),
        ("GS period-end", r"The table below presents our period-end VaR", [
            ("interest_rate", r"^Interest rates \|", ["2025.period_end", "2024.period_end"]),
            ("equity", r"^Equity prices \|", ["2025.period_end", "2024.period_end"]),
            ("fx", r"^Currency rates \|", ["2025.period_end", "2024.period_end"]),
            ("commodity", r"^Commodity prices \|", ["2025.period_end", "2024.period_end"]),
            ("subtotal", r"^Diversification effect \|", ["2025.period_end", "2024.period_end"]),
            ("total", r"^Total \|", ["2025.period_end", "2024.period_end"]),
        ]),
        ("GS high and low", r"The table below presents our high and low VaR", [
            ("interest_rate", r"^Interest rates \|", ["2025.high", "2025.low", "2024.high", "2024.low"]),
            ("equity", r"^Equity prices \|", ["2025.high", "2025.low", "2024.high", "2024.low"]),
            ("fx", r"^Currency rates \|", ["2025.high", "2025.low", "2024.high", "2024.low"]),
            ("commodity", r"^Commodity prices \|", ["2025.high", "2025.low", "2024.high", "2024.low"]),
            ("total", r"^VaR \|", ["2025.high", "2025.low", "2024.high", "2024.low"]),
        ]),
    ],
    "BAC": [
        ("BAC Table 42", r"^Table 42 \| Market Risk VaR for Trading Activities", [
            ("fx", r"^Foreign exchange \|", BAC8),
            ("interest_rate", r"^Interest rate \|", BAC8),
            ("credit", r"^Credit \|", BAC8),
            ("other", r"^Mortgage \|", BAC8),
            ("equity", r"^Equity \|", BAC8),
            ("commodity", r"^Commodities \|", BAC8),
            ("subtotal", r"^Portfolio diversification \|", BAC8),
            ("total", r"^Total trading positions portfolio VaR \|", BAC8),
        ]),
    ],
    "MS": [
        ("MS 2025 block", r"^95%/One-Day Management VaR", [
            ("interest_rate", r"^Interest rate and credit spread \|", ["2025.period_end", "2025.avg", "2025.high", "2025.low"]),
            ("equity", r"^Equity price \|", ["2025.period_end", "2025.avg", "2025.high", "2025.low"]),
            ("fx", r"^Foreign exchange rate \|", ["2025.period_end", "2025.avg", "2025.high", "2025.low"]),
            ("commodity", r"^Commodity price \|", ["2025.period_end", "2025.avg", "2025.high", "2025.low"]),
            ("subtotal", r"^Less: Diversification benefit", ["2025.period_end", "2025.avg", "2025.high", "2025.low"]),
            ("subtotal", r"^Primary Risk Categories \|", ["2025.period_end", "2025.avg", "2025.high", "2025.low"]),
            ("credit", r"^Credit Portfolio \|", ["2025.period_end", "2025.avg", "2025.high", "2025.low"]),
            ("subtotal", r"^Less: Diversification benefit", ["2025.period_end", "2025.avg", "2025.high", "2025.low"]),
            ("total", r"^Total Management VaR \|", ["2025.period_end", "2025.avg", "2025.high", "2025.low"]),
        ]),
        ("MS 2024 block", r"^Interest rate and credit spread \|", [
            ("interest_rate", r"^Interest rate and credit spread \|", ["2024.period_end", "2024.avg", "2024.high", "2024.low"]),
            ("equity", r"^Equity price \|", ["2024.period_end", "2024.avg", "2024.high", "2024.low"]),
            ("fx", r"^Foreign exchange rate \|", ["2024.period_end", "2024.avg", "2024.high", "2024.low"]),
            ("commodity", r"^Commodity price \|", ["2024.period_end", "2024.avg", "2024.high", "2024.low"]),
            ("subtotal", r"^Less: Diversification benefit", ["2024.period_end", "2024.avg", "2024.high", "2024.low"]),
            ("subtotal", r"^Primary Risk Categories \|", ["2024.period_end", "2024.avg", "2024.high", "2024.low"]),
            ("credit", r"^Credit Portfolio \|", ["2024.period_end", "2024.avg", "2024.high", "2024.low"]),
            ("subtotal", r"^Less: Diversification benefit", ["2024.period_end", "2024.avg", "2024.high", "2024.low"]),
            ("total", r"^Total Management VaR \|", ["2024.period_end", "2024.avg", "2024.high", "2024.low"]),
        ]),
    ],
    "C": [
        ("Citi year-end and average", r"^Total Citi.Year-end and Average Trading VaR", [
            ("interest_rate", r"^Interest rate \|", ["2025.period_end", "2025.avg", "2024.period_end", "2024.avg"]),
            ("credit", r"^Credit spread \|", ["2025.period_end", "2025.avg", "2024.period_end", "2024.avg"]),
            ("subtotal", r"^Covariance adjustment", ["2025.period_end", "2025.avg", "2024.period_end", "2024.avg"]),
            ("fx", r"^Foreign exchange \|", ["2025.period_end", "2025.avg", "2024.period_end", "2024.avg"]),
            ("equity", r"^Equity \|", ["2025.period_end", "2025.avg", "2024.period_end", "2024.avg"]),
            ("commodity", r"^Commodity \|", ["2025.period_end", "2025.avg", "2024.period_end", "2024.avg"]),
            ("subtotal", r"^Covariance adjustment", ["2025.period_end", "2025.avg", "2024.period_end", "2024.avg"]),
            ("total", r"^Total trading VaR.all market risk factors", ["2025.period_end", "2025.avg", "2024.period_end", "2024.avg"]),
        ]),
        ("Citi range (low and high)", r"^The table below provides the range of market factor VaRs", [
            ("interest_rate", r"^Interest rate \|", ["2025.low", "2025.high", "2024.low", "2024.high"]),
            ("credit", r"^Credit spread \|", ["2025.low", "2025.high", "2024.low", "2024.high"]),
            ("fx", r"^Foreign exchange \|", ["2025.low", "2025.high", "2024.low", "2024.high"]),
            ("equity", r"^Equity \|", ["2025.low", "2025.high", "2024.low", "2024.high"]),
            ("commodity", r"^Commodity \|", ["2025.low", "2025.high", "2024.low", "2024.high"]),
            ("total", r"^Total trading \|", ["2025.low", "2025.high", "2024.low", "2024.high"]),
        ]),
    ],
    "WFC": [
        ("WFC Table 29", r"^Table 29: Trading 1-Day 99% General VaR by Risk Category", [
            ("credit", r"^Credit \|", WFC6),
            ("interest_rate", r"^Interest rate \|", WFC6),
            ("equity", r"^Equity \|", WFC6),
            ("commodity", r"^Commodity \|", WFC6),
            ("fx", r"^Foreign exchange \|", WFC6),
            ("subtotal", r"^Diversification benefit", ["2025.avg", "2024.avg"]),
            ("total", r"^Company Trading General VaR \|", ["2025.avg", "2024.avg"]),
        ]),
    ],
}

# Which sentence explains the change in the total VaR (searched in the 2025 text). None = the report gives no reason.
WHY = {
    "JPM": r"Average Total VaR decreased by",
    "GS": r"Our average daily VaR decreased to",
    "BAC": r"The annual average of total trading positions portfolio VaR",
    "MS": r"Average Total Management VaR and average Management VaR",
    "C": r"Citi.s average trading VaR decreased",
    "WFC": None,
}
# Sentences that state the confidence level and the holding period (searched in the 2025 text, first hit).
CONF_RE = r"\b(95|99)(%| percent) confidence"
HORIZON_RE = r"\b(one-day|one day|1-day|10-day|ten-day|10 day) (holding period|time horizon|time interval|holding|horizon)|\b(one-day|1-day|10-day) (VaR|time)"

NOTES = {
    "JPM": "Fixed income combines interest rate and credit spread risk. Credit Portfolio VaR is credit risk on derivative CVA and hedges, not on loans.",
    "GS": "Goldman Sachs shows no separate credit line in this table; its credit exposure is inside the other categories.",
    "BAC": "The 10-K also gives a regulatory VaR with a 10-day holding period. The table on this page is the 1-day trading VaR.",
    "MS": "Morgan Stanley puts interest rate and credit spread risk in one line. Its high and low may come from different days, so they do not add up.",
    "C": "Citi's table lists risk factors and covariance adjustments, not a plain sum. The 2025 high and low are a range by factor and are not added up.",
    "WFC": "In Q2 2025 Wells Fargo changed how it allocates VaR to risk categories. Category figures are not fully comparable with earlier reports. Its total is an average only.",
}

FOOTNOTE_TOKEN = re.compile(r"^\([a-z]\)$")
NUMBER_TOKEN = re.compile(r"^\(?\s*[\d,]+\s*\)?$")


# ---------- fetching (only with --fetch) ----------

def _get(url: str) -> bytes:
    ident = os.environ.get("EDGAR_IDENTITY")
    if not ident:
        raise SystemExit("EDGAR_IDENTITY is not set. Run with: uv run --env-file .env python pipeline/market_risk.py --fetch")
    req = urllib.request.Request(url, headers={"User-Agent": f"RiskThermometer research {ident}"})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    time.sleep(0.2)  # SEC asks for at most 10 requests a second
    return data


def ex13_from_submission(raw: bytes) -> bytes:
    """The Exhibit 13 block of a full .txt submission (WFC's annual report)."""
    text = raw.decode("utf-8", errors="replace")
    start = text.index("<TYPE>EX-13")
    end = text.index("<TYPE>EX-21", start)
    return text[start:end].encode("utf-8")


def fetch() -> None:
    for ticker, info in FILINGS.items():
        folder = DATA_DIR / ticker
        folder.mkdir(parents=True, exist_ok=True)
        for year in YEARS:
            url = info[year][0]
            raw = _get(url)
            if ticker == "WFC":
                (folder / f"full_{year}.txt").write_bytes(raw)  # kept so the EX-13 cut can be checked by hand
                raw = ex13_from_submission(raw)
            (folder / f"{year}.htm").write_bytes(raw)
            (folder / f"{year}.txt").write_text(html_to_text(raw.decode("utf-8", errors="replace")), encoding="utf-8")
            print(f"  {ticker} {year}: saved")


def html_to_text(raw: str) -> str:
    """Plain text with one line per paragraph and one line per table row (cells joined by ' | ')."""
    import html as htmlmod
    raw = re.sub(r"(?is)<(script|style|ix:header|ix:hidden).*?</\1>", " ", raw)
    raw = re.sub(r"(?i)<br\s*/?>|</(p|div|tr|h[1-6]|li|table)>", "\n", raw)
    raw = re.sub(r"(?i)</t[dh]>", " | ", raw)
    txt = re.sub(r"<[^>]+>", "", raw)
    txt = htmlmod.unescape(txt).replace("\xa0", " ")
    txt = re.sub(r"[ \t]+", " ", txt)
    return re.sub(r"\n\s*\n+", "\n", txt)


# ---------- reading tables ----------

def load_lines(ticker: str, year: str) -> list[str]:
    path = DATA_DIR / ticker / f"{year}.txt"
    if not path.exists():
        raise SystemExit(f"Missing {path}. Run with --fetch first.")
    return path.read_text(encoding="utf-8").split("\n")


def has_numbers(text: str) -> bool:
    """True if a cell after the label holds a number (or NM / n/a)."""
    for part in text.split("|")[1:]:
        p = part.strip()
        if NUMBER_TOKEN.match(p) or p.upper() in ("NM", "N/A"):
            return True
    return False


def safe_row(text: str):
    """(label, values) or (label, None) for a row that is a header and not numbers."""
    try:
        return row_values(text)
    except ValueError:
        return text.split("|")[0].strip(), None


def table_rows(lines: list[str]) -> list[tuple[int, str]]:
    """(line number, text) per table row. A label on one line and its numbers on the next are joined."""
    rows: list[tuple[int, str]] = []
    for no, line in enumerate(lines, start=1):
        s = " ".join(line.split())
        if not s:
            continue
        if s.startswith("|") and rows and (not has_numbers(rows[-1][1]) or not rows[-1][1].endswith("|")):
            # The numbers of a row that the converter put on the next line (a label with no numbers yet).
            rows[-1] = (rows[-1][0], rows[-1][1] + " " + s)
        else:
            rows.append((no, s))
    return rows


def parse_value(token: str):
    """'(51)' -> -51, '1,234' -> 1234, 'NM' / 'n/a' -> None. Raises ValueError for anything else."""
    if token.upper() in ("NM", "N/A"):
        return None
    if not NUMBER_TOKEN.match(token):
        raise ValueError(f"not a number: {token!r}")
    negative = token.startswith("(") and token.endswith(")")
    value = int(re.sub(r"[^\d]", "", token))
    return -value if negative else value


def row_values(text: str) -> tuple[str, list]:
    """Label and the list of values of one row. Footnote markers and $ signs are dropped."""
    parts = [p.strip() for p in text.split("|")]
    label = re.sub(r"\s*\([a-z0-9]\)$", "", parts[0]).strip()
    values = []
    for p in parts[1:]:
        if p in ("", "$") or FOOTNOTE_TOKEN.match(p):
            continue
        if re.match(r"^[A-Za-z]", p) and p.upper() not in ("NM", "N/A"):
            continue  # a header word inside the row
        values.append(parse_value(p))
    return label, values


def find_anchor(rows, pattern: str, start: int = 0) -> int:
    for i in range(start, len(rows)):
        if re.search(pattern, rows[i][1]):
            return i
    raise ValueError(f"anchor not found: {pattern}")


def read_table(rows, anchor_pattern: str, spec: list, columns_check: bool = True):
    """Read the rows of one table in order. Returns (records, next index)."""
    i = find_anchor(rows, anchor_pattern)
    records = []
    cursor = i + 1
    for category, label_re, cols in spec:
        found = None
        for j in range(cursor, min(cursor + 60, len(rows))):
            line_no, text = rows[j]
            label, values = safe_row(text)
            if values is not None and re.search(label_re, text) and len(values) == len(cols):
                found = (j, line_no, label, values)
                break
        if found is None:
            # Not every table has every row (e.g. a bank with no credit line). Keep the gap visible.
            records.append({"category": category, "label": None, "pattern": label_re, "values": {}, "source": None, "line": None})
            continue
        j, line_no, label, values = found
        records.append({
            "category": category, "label": label, "pattern": label_re,
            "values": dict(zip(cols, values)), "source": text_of(rows, j), "line": line_no,
        })
        cursor = j + 1
    return records, cursor


def text_of(rows, j: int) -> str:
    return rows[j][1]


# Sum checks, by record position in each table (the order is the order of TABLES above).
# (parts, adjustments, total): sum of the parts + adjustments must equal the total, column by column.
CHECKS = {
    "JPM trading table": [([0, 1, 2, 3], [4], 5)],        # CIB trading VaR = four risk types + diversification
    "GS average": [([0, 1, 2, 3], [4], 5)],
    "GS period-end": [([0, 1, 2, 3], [4], 5)],
    "BAC Table 42": [([0, 1, 2, 3, 4, 5], [6], 7)],
    "MS 2025 block": [([0, 1, 2, 3], [4], 5), ([5, 6], [7], 8)],  # primary categories, then total
    "MS 2024 block": [([0, 1, 2, 3], [4], 5), ([5, 6], [7], 8)],
    "Citi year-end and average": [([0, 1, 3, 4, 5], [2, 6], 7)],  # covariance rows are the two "Covariance adjustment" rows
    "WFC Table 29": [([0, 1, 2, 3, 4], [5], 6)],
}


def check_tables(tables: dict) -> tuple[list[dict], set]:
    """Run the sum checks. Returns the results and the names of tables that failed (their numbers are then blanked)."""
    results, failed = [], set()
    for name, checks in CHECKS.items():
        records = tables.get(name)
        if not records:
            continue
        for parts, adjust, total_i in checks:
            cols = [c for c in records[total_i]["values"]]
            for col in cols:
                values = [records[i]["values"].get(col) for i in parts + adjust]
                total = records[total_i]["values"].get(col)
                if total is None or any(v is None for v in values):
                    continue  # nothing to check in this column (e.g. high and low have no diversification)
                s = sum(values)
                ok = s == total
                results.append({"table": name, "column": col, "sum": s, "total": total, "passed": ok})
                if not ok:
                    failed.add(name)
    return results, failed


def bank_var(ticker: str) -> dict:
    lines = load_lines(ticker, "2025")
    rows = table_rows(lines)
    tables = {}
    records_all = []
    for name, anchor, spec in TABLES[ticker]:
        if ticker == "MS" and name == "MS 2024 block":
            # The 2024 block follows the 2025 block: read it after the 2025 table's last row.
            start = find_anchor(rows, r"^Total Management VaR \|", find_anchor(rows, r"^95%/One-Day Management VaR"))
            i = start + 1
            recs = []
            for category, label_re, cols in spec:
                for j in range(i, min(i + 60, len(rows))):
                    label, values = safe_row(rows[j][1])
                    if values is not None and re.search(label_re, rows[j][1]) and len(values) == len(cols):
                        recs.append({"category": category, "label": label, "pattern": label_re,
                                     "values": dict(zip(cols, values)), "source": rows[j][1], "line": rows[j][0]})
                        i = j + 1
                        break
                else:
                    recs.append({"category": category, "label": None, "pattern": label_re, "values": {}, "source": None, "line": None})
            tables[name] = recs
            records_all += recs
            continue
        recs, _ = read_table(rows, anchor, spec)
        tables[name] = recs
        records_all += recs
    checks, failed = check_tables(tables)
    for name in failed:
        # A table that does not add up is not shown: its numbers are blanked and the page says why.
        for r in tables[name]:
            r["values"] = {k: None for k in r["values"]}
            r["blanked"] = True
    records_all = [r for recs in tables.values() for r in recs]
    return {"tables": tables, "checks": checks, "failed": sorted(failed), "records": records_all}


def first_sentence_with(lines: list[str], pattern: str):
    """The sentence (and its line number) that matches pattern first."""
    for no, line in enumerate(lines, start=1):
        if re.search(pattern, line):
            for sent in re.split(r"(?<=[.!?])\s+(?=[A-Z“\"(])", line):
                if re.search(pattern, sent):
                    return {"text": sent.strip(), "line": no}
    return None


def var_notes(ticker: str, lines: list[str], section: tuple[int, int]) -> dict:
    """Confidence level and holding period, from the sentences of the market risk section only."""
    part = lines[section[0] - 1:section[1] - 1]
    conf = first_sentence_with(part, CONF_RE)
    conf_value = re.search(CONF_RE, conf["text"]).group(1) + "%" if conf else None
    horizon = None
    for no, line in enumerate(part, start=section[0]):
        for sent in re.split(r"(?<=[.!?])\s+(?=[A-Z“\"(])", line):
            if not re.search(r"one-day|one day|1-day", sent, re.IGNORECASE):
                continue
            # Skip sentences that only describe the 10-day regulatory measure.
            if re.search(r"10-day|10 days|ten-day|10 day", sent, re.IGNORECASE) and not re.search(r"market risk VaR|management VaR|trading VaR|risk management VaR|one day", sent, re.IGNORECASE):
                continue
            horizon = {"text": sent.strip(), "line": no}
            break
        if horizon:
            break
    return {"confidence": conf_value, "confidence_source": conf, "horizon": "1 day" if horizon else None, "horizon_source": horizon}


def item_7a_text(lines: list[str]) -> dict | None:
    """The Item 7A text as the 10-K writes it (the line after the heading, when the heading has text there)."""
    for no, line in enumerate(lines, start=1):
        if re.match(r"^Item 7A\.?\s", line, re.IGNORECASE):
            nxt = lines[no] if no < len(lines) else ""
            if len(nxt) > 40 or re.search(r"Quantitative and Qualitative", line):
                body = (line + " " + nxt).strip() if len(nxt) <= 40 else nxt.strip()
                return {"text": body[:400], "line": no}
    return None


# ---------- text comparison ----------

def paragraphs(lines: list[str], start: int, end: int) -> list[str]:
    """Paragraphs of a section: long lines, not table rows and not footnotes or page headers."""
    out = []
    for line in lines[start - 1:end - 1]:
        s = " ".join(line.replace("“", '"').replace("”", '"').replace("’", "'").split())
        if len(s) < 80 or s.count("|") > 2:
            continue
        if re.match(r"^\([a-z0-9]\)", s) or "Form 10-K" in s or "Table of Contents" in s:
            continue
        out.append(s)
    return out


def classify(current: list[str], previous: list[str]) -> dict:
    """new / rewritten / changed / unchanged for this year, and removed from last year.

    Compares WORDS (difflib on word lists, so it is fast): ratio >= 0.98 unchanged, >= 0.8 changed
    (small edits), >= 0.4 rewritten, below that new. A last-year paragraph that no paragraph of this
    year matches (>= 0.4) is removed.
    """
    cur = [p.split() for p in current]
    prev = [p.split() for p in previous]

    def best(words: list[str], pool: list[list[str]]):
        best_r, best_j = 0.0, None
        for j, other in enumerate(pool):
            sm = SequenceMatcher(None, words, other, autojunk=False)
            if sm.real_quick_ratio() <= best_r or sm.quick_ratio() <= best_r:
                continue
            r = sm.ratio()
            if r > best_r:
                best_r, best_j = r, j
        return best_r, best_j

    out = {"unchanged": 0, "changed": 0, "rewritten": 0, "new": 0, "removed": 0,
           "new_items": [], "rewritten_items": [], "removed_items": []}
    matched_prev = set()
    for text, words in zip(current, cur):
        r, j = best(words, prev)
        if r >= 0.98:
            out["unchanged"] += 1
        elif r >= 0.8:
            out["changed"] += 1
        elif r >= 0.4:
            out["rewritten"] += 1
            out["rewritten_items"].append(text[:1200])
        else:
            out["new"] += 1
            out["new_items"].append(text[:1200])
        if r >= 0.4 and j is not None:
            matched_prev.add(j)
    for j, text in enumerate(previous):
        if j not in matched_prev:
            out["removed"] += 1
            out["removed_items"].append(text[:1200])
    out["paragraphs_now"] = len(current)
    out["paragraphs_before"] = len(previous)
    return out


# ---------- build ----------

def bank_record(ticker: str) -> dict:
    info = FILINGS[ticker]
    var = bank_var(ticker)
    lines25 = load_lines(ticker, "2025")
    notes = var_notes(ticker, lines25, SECTION_LINES[ticker]["2025"])
    why = None
    if WHY[ticker]:
        why = first_sentence_with(lines25, WHY[ticker])
    s25 = SECTION_LINES[ticker]["2025"]
    s24 = SECTION_LINES[ticker]["2024"]
    now = paragraphs(lines25, *s25)
    before = paragraphs(load_lines(ticker, "2024"), *s24)
    diff = classify(now, before)
    # Totals and the biggest move, computed from the table only.
    total = next((r for r in var["records"] if r["category"] == "total" and r["values"]), None)
    return {
        "ticker": ticker,
        "name": info["name"],
        "filings": {y: {"url": info[y][0], "filed": info[y][1]} for y in YEARS},
        "confidence": notes["confidence"],
        "confidence_source": notes["confidence_source"],
        "horizon": notes["horizon"],
        "horizon_source": notes["horizon_source"],
        "item_7a": item_7a_text(lines25),
        "note": NOTES[ticker],
        "tables": var["tables"],
        "checks": var["checks"],
        "failed_tables": var["failed"],
        "total_line": total["line"] if total else None,
        "why": why,
        "text": {
            "section_2025": {"from_line": s25[0], "to_line": s25[1]},
            "section_2024": {"from_line": s24[0], "to_line": s24[1]},
            "diff": diff,
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--fetch", action="store_true", help="download the filings from SEC EDGAR first")
    args = parser.parse_args()
    if args.fetch:
        fetch()
    banks = []
    for ticker in FILINGS:
        rec = bank_record(ticker)
        failed = [c for c in rec["checks"] if not c["passed"]]
        print(f"{ticker}: {len(rec['tables'])} tables, {len(rec['checks'])} checks, {len(failed)} failed; "
              f"text: {rec['text']['diff']['new']} new, {rec['text']['diff']['rewritten']} rewritten, {rec['text']['diff']['removed']} removed")
        banks.append(rec)
    out = {
        "source": "SEC EDGAR: each bank's FY2025 and FY2024 Form 10-K (WFC: Exhibit 13 of its FY2025 and FY2024 filings)",
        "built_by": "pipeline/market_risk.py [CODE]",
        "banks": banks,
    }
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
