"""Download a company's latest 10-K filings and save their Risk Factors section.

Usage (from the project folder):
    uv run --env-file .env python pipeline/download.py AAPL

[EXTERNAL] SEC EDGAR, through the edgartools library. edgartools reads our
identity (name + email) from the EDGAR_IDENTITY variable in .env and keeps
us under the SEC limit of 10 requests per second.
"""

import json
import sys
from pathlib import Path

from edgar import Company

from companies import CIK_OVERRIDES
from exhibit13 import is_reference_note, risk_factors_from_exhibit

# Where we save the text files. The data/ folder is in .gitignore,
# so downloaded filings never go into git.
DATA_DIR = Path("data/raw")


def from_annual_report(filing) -> str | None:
    """Risk Factors from Exhibit 13, for a 10-K whose Item 1A only points there."""
    for attachment in filing.attachments:
        if attachment.document_type == "EX-13":
            return risk_factors_from_exhibit(attachment.content)
    return None


def download_risk_factors(ticker: str, how_many: int = 2) -> list[Path]:
    company = Company(CIK_OVERRIDES.get(ticker.upper(), ticker))
    # Keep only original 10-Ks. A "10-K/A" is an amendment: it usually adds
    # only missing parts (e.g. executive pay), with no Risk Factors. Tesla files
    # one every April, so without this filter "the 2 latest" were 1 year only.
    filings = [f for f in company.get_filings(form="10-K").head(how_many * 3)
               if f.form == "10-K"][:how_many]

    saved = []
    for filing in filings:
        tenk = filing.obj()  # turn the raw filing into a 10-K object
        text = tenk.risk_factors  # the "Item 1A. Risk Factors" section

        if text and is_reference_note(text):
            text = from_annual_report(filing)
            if not text:  # never save the note (or half a section) as if it were the risks
                print(f"  ! Item 1A of {filing.accession_no} points to the Annual Report and "
                      "its section could not be read, skipped")
                continue
            print("  Item 1A points to the Annual Report: read from Exhibit 13")

        if not text:
            print(f"  ! No Risk Factors found in filing {filing.accession_no}, skipped")
            continue

        # The fiscal year is the year the reporting period ended.
        # Apple's year ends in September: period 2026-09-26 -> fiscal year 2026.
        fiscal_year = str(filing.period_of_report)[:4]

        folder = DATA_DIR / ticker.upper()
        folder.mkdir(parents=True, exist_ok=True)

        # Save the text as UTF-8, so characters like curly quotes survive.
        text_path = folder / f"{fiscal_year}.txt"
        text_path.write_text(text, encoding="utf-8")

        # Save where the text came from, so every number can be traced back.
        meta = {
            "ticker": ticker.upper(),
            "company": company.name,
            "cik": company.cik,
            "form": filing.form,
            "fiscal_year": fiscal_year,
            "period_of_report": str(filing.period_of_report),
            "filing_date": str(filing.filing_date),
            "accession_no": filing.accession_no,
            "url": filing.homepage_url,
            "characters": len(text),
        }
        meta_path = folder / f"{fiscal_year}.json"
        meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")

        print(f"  Saved {text_path} ({len(text):,} characters, filed {filing.filing_date})")
        saved.append(text_path)

    return saved


if __name__ == "__main__":
    # sys.argv is the list of words typed after "python": [script, ticker]
    ticker = sys.argv[1] if len(sys.argv) > 1 else "AAPL"
    print(f"Downloading the latest 10-K Risk Factors for {ticker}...")
    download_risk_factors(ticker)
