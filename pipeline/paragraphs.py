"""Split a Risk Factors section into clean paragraphs.

[CODE] No AI here: just rules based on how 10-K text looks.
"""

import re

# A page footer, e.g. "Apple Inc. | 2025 Form 10-K | 5"
FOOTER = re.compile(r"\|\s*\d{4} Form 10-K\s*\|\s*\d+\s*$")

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
        if not b.lower().startswith("item 1a") and not FOOTER.search(b)
    ]

    # 3. Re-join paragraphs that a page break cut in two: if a block doesn't
    #    end a sentence and the next one starts in lowercase, they belong together.
    joined: list[str] = []
    for block in blocks:
        if joined and not joined[-1].endswith(SENTENCE_END) and block[:1].islower():
            joined[-1] = joined[-1] + " " + block
        else:
            joined.append(block)

    # 4. Label each block. Headings (e.g. "Business Risks") don't end with
    #    punctuation: we keep them as the category of the paragraphs below them.
    paragraphs = []
    category = None
    for block in joined:
        if not block.endswith(SENTENCE_END) and len(block) < 100:
            category = block
            continue
        # A risk title is one short sentence; a body paragraph is longer.
        # (A simple rule of thumb: the original bold/italic formatting is lost.)
        is_title = len(block) < 300 and ". " not in block[:-1]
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
        "stop, sales could fall. This is a second sentence."
    )
    result = split_paragraphs(sample)
    assert len(result) == 2, result
    assert result[0] == {"position": 0, "category": "Business Risks", "kind": "title",
                         "text": "The Company depends on carriers."}
    assert result[1]["kind"] == "body"
    assert result[1]["text"].startswith("Carriers sell") and result[1]["text"].endswith("second sentence.")
    assert "Form 10-K" not in result[1]["text"]
    print("All tests passed!")
