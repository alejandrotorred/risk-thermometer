"""Risk Factors that a 10-K leaves in its Annual Report (Exhibit 13).

Wells Fargo's Item 1A is only a note ("can be found ... in the Annual Report to Shareholders
... incorporated into this item by reference"). The real text is the "Risk Factors" section of
Exhibit 13. download.py calls this module when it sees such a note.

[CODE] No AI, no internet. The layout handled here is Wells Fargo's. If the section's start or
end is not exactly where we expect it, the answer is None: better no text than half a section.
"""

import re

from market_risk import html_to_text

HEADING = "Risk Factors"
FIRST_WORDS = "An investment in the Company involves risk"  # opens the section
LAST_WORDS = "Any factor described in this Report"          # opens its closing paragraph
NEXT_HEADING = "Controls and Procedures"

# Page header/footer lines, e.g. "Wells Fargo & Company | 63", "| Wells Fargo & Company |", "62".
PAGE_NOISE = re.compile(
    r"^(\|?\s*Wells Fargo & Company\s*\|\s*\d*|Risk Factors \(continued\)|\d{1,3}|\||\* \* \*)$")

SENTENCE_END = (".", ":", ";", "?", "!", '"', "”")


def is_reference_note(item_1a: str) -> bool:
    """True if Item 1A only points to the Annual Report instead of listing the risks."""
    text = " ".join(item_1a.split()).lower()
    return (len(text) < 2_000 and "annual report" in text
            and "incorporated" in text and "by reference" in text)


def risk_factors_from_exhibit(exhibit_html: str) -> str | None:
    """The Risk Factors section, one paragraph per block (split by empty lines), or None."""
    lines = [" ".join(line.split()) for line in html_to_text(exhibit_html).split("\n")]
    lines = [line for line in lines if line and not PAGE_NOISE.match(line)]

    starts = [i for i, line in enumerate(lines[:-1])
              if line == HEADING and lines[i + 1].startswith(FIRST_WORDS)]
    if len(starts) != 1:
        return None
    start = starts[0] + 1
    end = next((i for i in range(start, len(lines))
                if lines[i].rstrip(" |") == NEXT_HEADING), None)
    if end is None or not any(line.startswith(LAST_WORDS) for line in lines[start:end]):
        return None

    # A long line that does not end a sentence was cut by the page layout: join the next one.
    blocks: list[str] = []
    for line in lines[start:end]:
        if blocks and len(blocks[-1]) >= 100 and not blocks[-1].endswith(SENTENCE_END):
            blocks[-1] += " " + line
        else:
            blocks.append(line)
    return "\n\n".join(blocks)
