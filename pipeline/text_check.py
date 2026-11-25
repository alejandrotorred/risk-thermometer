"""Checks shared by the AI agents (8-K reader, supply-chain mapper): find an agent's quote in the
real source text, check its numbers, tidy form names. Standard library only, so every pipeline
step can import it, even with the light installs ("report", "events" groups).
"""

import re
from difflib import SequenceMatcher


def words(s: str) -> list[str]:
    """Letters and digits only, lower case: curly vs straight quotes, dashes, line breaks and
    table spacing never matter when comparing a quote with the source."""
    return re.findall(r"[a-z0-9]+", s.lower())


def sentences(text: str) -> list[str]:
    """Split a document into sentences (and lines), keeping the original text of each."""
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z\"“(])|\n\s*\n", text)
    return [re.sub(r"\s+", " ", p).strip() for p in parts if len(p.strip()) >= 20]


def match_quote(quote: str, text: str) -> str | None:
    """The REAL sentence (or two) of `text` that the agent's quote comes from, or None.

    A small model often changes a word or two when it copies, so the agent's quote is only used to
    FIND the passage: what we save and show is always the source's own words. A passage counts as
    found if it contains at least 85% of the quote's words, in the same order (difflib).
    """
    q = words(quote)
    if len(q) < 4:
        return None
    sents = sentences(text)
    cands = sents + [f"{a} {b}" for a, b in zip(sents, sents[1:])]
    best, best_score = None, 0.0
    qs = set(q)
    for c in cands:
        w = words(c)
        if len(qs & set(w)) < 0.85 * len(qs):
            continue
        m = SequenceMatcher(None, q, w, autojunk=False)
        score = sum(b.size for b in m.get_matching_blocks()) / len(q)
        if score > best_score or (score == best_score and best and len(c) < len(best)):
            best, best_score = c, score
    if best is None or best_score < 0.85:
        return None
    return best if len(best) <= 600 else best[:597].rsplit(" ", 1)[0] + "..."


def digits(s: str) -> str:
    return re.sub(r"(?<=\d)[,.](?=\d)", "", s)


NUMBER = re.compile(r"\d[\d,.]*\d|\d")


def numbers_ok(text: str, source: str) -> str | None:
    """Every number in `text` must appear in `source` (separators ignored, so 1,200 = 1.200)."""
    src = digits(source)
    for n in NUMBER.findall(text):
        if not re.search(rf"(?<!\d){re.escape(digits(n))}(?!\d)", src):
            return f"the number {n} does not appear in the documents you read"
    return None


def clean(s: str | None) -> str | None:
    """Trimmed text, with the site's non-breaking hyphen in form names (8‑K, 10‑K, 10‑Q)."""
    s = re.sub(r"\b(8|10)-(K|Q)\b", "\\1\u2011\\2", (s or "").strip())
    return s or None
