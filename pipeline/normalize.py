"""Clean risk paragraphs and fingerprint them (see docs/decisions/001).

If two paragraphs differ only in spacing, capital letters, years or other
numbers, they get the same hash, so we can reuse last year's topic labels
instead of calling the LLM again.
"""

import hashlib
import re


def normalize(text: str) -> str:
    # 1. Lowercase FIRST, so the placeholders below (YEAR, NUM) stay uppercase
    #    and can never be confused with real words like "year".
    text = text.lower()

    # 2. Years: a 4-digit number starting with 19 or 20 (1900-2099) -> "YEAR".
    #    \b = word boundary, so we don't match the middle of a longer number.
    text = re.sub(r"\b(?:19|20)\d{2}\b", "YEAR", text)

    # 3. Any other number -> "NUM". This also matches "12.5" and "3,000".
    #    Years are already gone, so this step can't touch them.
    text = re.sub(r"\d+(?:[.,]\d+)*", "NUM", text)

    # 4. Spaces, tabs and line breaks: collapse each group into one space,
    #    then remove the spaces at the start and the end.
    text = re.sub(r"\s+", " ", text).strip()

    return text


def paragraph_hash(text: str) -> str:
    # Clean the text, turn it into bytes (hashing works on bytes, not text),
    # and return its SHA-256 fingerprint as a string of 64 hex characters.
    return hashlib.sha256(normalize(text).encode("utf-8")).hexdigest()


# This block runs only when you run this file directly:
#   python pipeline/normalize.py
# Each assert checks one result. If it is wrong, Python stops with an error.
if __name__ == "__main__":
    assert normalize("  Fiscal 2025   results ") == "fiscal YEAR results"
    assert normalize("Sales fell 12.5% in 2024.") == "sales fell NUM% in YEAR."
    assert normalize("We have 3,000 employees") == "we have NUM employees"

    # Only the year changed -> same hash -> reuse labels, no LLM call.
    assert paragraph_hash("Fiscal 2025 risks") == paragraph_hash("fiscal 2026   risks")

    # The meaning changed -> different hash -> goes to the next check.
    assert paragraph_hash("This may affect us") != paragraph_hash("This has affected us")

    # Your insight: lowercasing first keeps "YEAR" apart from the word "year".
    assert normalize("Fiscal 2025 results") != normalize("Fiscal year results")

    print("All tests passed!")
    print(normalize("  Fiscal 2025   RESULTS  "))
    print(paragraph_hash("  Fiscal 2025   RESULTS  "))
