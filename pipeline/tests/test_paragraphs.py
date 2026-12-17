"""Tests for paragraphs.py (bullet gluing). No model, no network.
Run: uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest

from paragraphs import MAX_GLUED_CHARS, split_paragraphs


def full_bullet(title: str, sentences: int) -> str:
    """A bullet that is a whole paragraph, like HPE's '•Manufacturing Issues. ...'."""
    body = " ".join(f"Sentence {i} about {title.lower()} could harm our business and results."
                    for i in range(sentences))
    return f"•{title}. {body}"


class BulletGluing(unittest.TestCase):
    def test_short_bullets_stay_with_their_intro(self):
        result = split_paragraphs("Attacks could come from:\n\n•nation states, or\n\n•insiders.")
        self.assertEqual(len(result), 1)

    def test_hpe_full_paragraph_bullets_do_not_make_one_giant_paragraph(self):
        # The real case (HPE, 2026 10-K): an intro ending "...are described below." followed by
        # 8 bullets of 600-2,600 characters each. They used to be glued into one 12,577-char
        # "paragraph", so the health check stopped HPE from loading.
        titles = ["Manufacturing Issues", "Supply Chain Disruption", "Component Shortages",
                  "Single Source Suppliers", "Forecasting Errors", "Contractual Terms",
                  "Product Quality", "Local Laws"]
        intro = ("Our operations depend on our ability to anticipate our needs for components. "
                 "Manufacturing and supply problems that we have faced are described below.")
        text = "\n\n".join([intro] + [full_bullet(t, 20) for t in titles])
        self.assertGreater(len(text), 12_000)

        result = split_paragraphs(text)
        self.assertTrue(all(len(p["text"]) < MAX_GLUED_CHARS for p in result),
                        [len(p["text"]) for p in result])
        self.assertTrue(result[0]["text"].startswith("Our operations depend"))
        # No text is lost: every bullet is still somewhere.
        joined = "\n".join(p["text"] for p in result)
        self.assertTrue(all(f"•{t}." in joined for t in titles))


if __name__ == "__main__":
    unittest.main()
