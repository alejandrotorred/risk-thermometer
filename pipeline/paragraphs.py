"""Split a Risk Factors section into clean paragraphs.

[CODE] No AI here: just rules based on how 10-K text looks.
"""

import re

# A page footer, e.g. "Apple Inc. | 2025 Form 10-K | 5"
FOOTER = re.compile(r"\|\s*\d{4} Form 10-K\s*\|\s*\d+\s*$")

# The same footer without "|" bars: "2026 FORM 10-K   15" (Nike) or
# "Pfizer Inc.  2025 Form 10-K  16" (Pfizer). The WHOLE block must be the footer,
# so a sentence that only mentions "our 2025 Form 10-K" is never dropped.
FOOTER_PLAIN = re.compile(r"^(?:[A-Z][\w.,&' ]*\s+)?\d{4}\s+Form\s+10-K\s+\d{1,3}$", re.IGNORECASE)

# A page footer that is only a page number, e.g. "13" (Coca-Cola, American Tower).
# "11." with a period is Alphabet's style.
PAGE_NUMBER = re.compile(r"^\d{1,3}\.?$")

# A page footer that is words, then 2+ spaces, then the page number, e.g.
# "The Procter & Gamble Company        5", "ConocoPhillips 2025 10-K  31",
# "McDonald's Corporation 2025 Annual Report    17". The 2+ spaces are the gap
# the HTML layout leaves between name and number; a sentence never has them.
# The WHOLE block must match, so real paragraphs are never dropped.
FOOTER_NAMED = re.compile(r"^[A-Z][\w.,&'’ -]{1,80}?\s{2,}\d{1,3}$")

# A page header: "Part I" (JPMorgan) or a "Table of Contents" link
# (Alphabet, Exxon, Nike, Intel), e.g. "Table of Contents  Alphabet Inc."
PAGE_HEADER = re.compile(r"^(Part [IV]+|Table of Contents\b.*)$")

# Bullet characters seen at the start of list items ("▪" is Intel's).
BULLETS = ("•", "▪")

# Bullets are glued to their intro only while the paragraph stays below this size.
# HPE (2026 10-K) writes each supply-chain risk as a full-paragraph bullet; glued
# together they made one 12,577-character "paragraph" and the health check failed.
MAX_GLUED_CHARS = 8_000

# A block that ends a sentence (so it is not cut by a page break).
SENTENCE_END = (".", ":", ";", "?", "!", '"', "”")


def split_paragraphs(section_text: str) -> list[dict]:
    # \xa0 is a "non-breaking space" from the HTML. Turn it into a normal space.
    text = section_text.replace("\xa0", " ")

    # 1. Blocks are separated by empty lines.
    blocks = [b.strip() for b in text.split("\n\n") if b.strip()]

    # 2. Drop the section title and page footers.
    blocks = [
        b for b in blocks
        if not b.lower().startswith("item 1a")
        and not FOOTER.search(b)
        and not FOOTER_PLAIN.match(b)
        and not FOOTER_NAMED.match(b)
        and not PAGE_NUMBER.match(b)
        and not PAGE_HEADER.match(b)
    ]

    # 3. Re-join paragraphs that a page break cut in two: if a block doesn't
    #    end a sentence and the next one starts in lowercase, they belong together.
    #    A bullet ("•...") belongs to the paragraph that introduces it, so it is
    #    glued on a new line, unless the block before is a heading. Without this,
    #    JPMorgan and Meta had hundreds of one-bullet "paragraphs".
    joined: list[str] = []
    for block in blocks:
        previous = joined[-1] if joined else ""
        # A continuation can also start with "(" (Nike: '("Information Technology
        # Systems"), may not be...'). Only after a long block, so a short heading is
        # never glued to a paragraph.
        continues = block[:1].islower() or (block.startswith("(") and len(previous) >= 100)
        if previous and not previous.endswith(SENTENCE_END) and continues:
            joined[-1] = previous + " " + block
        elif previous and block.startswith(BULLETS) and (
            previous.endswith(SENTENCE_END) or any(b in previous for b in BULLETS)
        ) and len(previous) + len(block) < MAX_GLUED_CHARS:
            joined[-1] = previous + "\n" + block
        else:
            joined.append(block)

    # 4. Label each block. Headings (e.g. "Business Risks") don't end with
    #    punctuation: we keep them as the category of the paragraphs below them.
    def is_heading(block: str) -> bool:
        return not block.endswith(SENTENCE_END) and len(block) < 100

    def is_one_short_sentence(block: str) -> bool:
        return len(block) < 300 and ". " not in block[:-1]

    paragraphs = []
    category = None
    for k, block in enumerate(joined):
        if is_heading(block):
            category = block
            continue
        # A risk title is one short sentence AND is followed by a body paragraph.
        # This rejects closing lines like "Any of the foregoing could materially
        # adversely affect...", which are followed by the next title instead.
        # (A rule of thumb: the original bold/italic formatting is lost.)
        next_block = joined[k + 1] if k + 1 < len(joined) else ""
        is_title = (
            is_one_short_sentence(block)
            and bool(next_block)
            and not is_heading(next_block)
            and not is_one_short_sentence(next_block)
        )
        paragraphs.append({
            "position": len(paragraphs),
            "category": category,
            "kind": "title" if is_title else "body",
            "text": block,
        })
    return paragraphs


if __name__ == "__main__":
    sample = (
        "Item 1A.\xa0\xa0Risk Factors\n\n"
        "Business Risks\n\n"
        "The Company depends on carriers.\n\n"
        "Carriers sell many of the Company's products, and if they\n\n"
        "Apple Inc. | 2026 Form 10-K | 9\n\n"
        "stop, sales could fall. This is a second sentence.\n\n"
        "Any of the foregoing could adversely affect the Company.\n\n"
        "The Company faces competition.\n\n"
        "Competitors are many. They are aggressive and well funded."
    )
    result = split_paragraphs(sample)
    assert len(result) == 5, result
    assert result[2]["kind"] == "body", "closing line is not a title"
    assert result[3]["kind"] == "title"
    assert result[0] == {"position": 0, "category": "Business Risks", "kind": "title",
                         "text": "The Company depends on carriers."}
    assert result[1]["kind"] == "body"
    assert result[1]["text"].startswith("Carriers sell") and result[1]["text"].endswith("second sentence.")
    assert "Form 10-K" not in result[1]["text"]

    # A bare page number between two halves of a sentence (Coca-Cola style).
    sample2 = (
        "Our business faces risks.\n\n"
        "Some ingredients are formed during the manufacturing of\n\n"
        "16\n\n"
        "Part I\n\n"
        "certain types of coloring. This could hurt sales."
    )
    result2 = split_paragraphs(sample2)
    assert len(result2) == 2, result2
    assert result2[1]["text"].endswith("manufacturing of certain types of coloring. This could hurt sales.")
    assert all(p["category"] is None for p in result2), "a page number is not a heading"

    # Bullets (JPMorgan style) stay inside the paragraph that introduces them.
    sample3 = (
        "Cyber Risks\n\n"
        "Attacks could come from:\n\n"
        "•nation states, or\n\n"
        "•cyber-criminals, or\n\n"
        "•insiders.\n\n"
        "Any attack could harm the Firm. This would be costly."
    )
    result3 = split_paragraphs(sample3)
    assert len(result3) == 2, result3
    assert result3[0]["text"] == "Attacks could come from:\n•nation states, or\n•cyber-criminals, or\n•insiders."
    assert all(p["category"] == "Cyber Risks" for p in result3), "a bullet is not a heading"
    result4 = split_paragraphs("Risks include:\n\n▪supply, and\n\n▪demand.")
    assert len(result4) == 1, "Intel-style bullets are glued too"
    result5 = split_paragraphs(
        "We build products that serve\n\n11.\n\nTable of Contents  Alphabet Inc.\n\n"
        "our users well. This matters.")
    assert len(result5) == 1 and result5[0]["text"].endswith("serve our users well. This matters.")
    # Footers without "|" bars (Nike, Pfizer) are dropped, and the cut sentence re-joined.
    for footer in ("2026 FORM 10-K   15", "Pfizer Inc.  2025 Form 10-K  16",
                   "The Procter & Gamble Company        5", "ConocoPhillips 2025 10-K  31",
                   "McDonald's Corporation 2025 Annual Report    17"):
        result6 = split_paragraphs(
            f"Risks.\n\nOur systems could fail because of cyber\n\n{footer}\n\n"
            "attacks, natural disasters or other causes. This is costly.")
        assert len(result6) == 2, (footer, result6)
        assert result6[1]["text"] == ("Our systems could fail because of cyber attacks, "
                                      "natural disasters or other causes. This is costly.")
        assert all(p["category"] is None for p in result6), "a footer is not a heading"
    # A continuation that starts with "(" after a page break is re-joined too.
    long_start = "Our systems, including our information technology systems and networks " * 2
    result8 = split_paragraphs(
        f"{long_start}\n\n2026 FORM 10-K   11\n\n"
        '("Information Technology Systems"), may not be sufficient. This is costly.')
    assert len(result8) == 1 and "networks (\"Information" in result8[0]["text"], result8
    # ...but a short heading followed by "(" stays a heading.
    result9 = split_paragraphs("Legal Risks\n\n(a) We face lawsuits. They are costly.")
    assert len(result9) == 1 and result9[0]["category"] == "Legal Risks", result9
    # A short heading with ONE space before a number is a heading, not a footer.
    result10 = split_paragraphs("Item 7 Risks 2\n\nWe face risks. They are many and costly.")
    assert len(result10) == 1 and result10[0]["category"] == "Item 7 Risks 2", result10
    # A real sentence that mentions the 10-K is kept.
    result7 = split_paragraphs("As described in our 2025 Form 10-K 4 times, risks exist.")
    assert len(result7) == 1
    print("All tests passed!")
