"""Compare two years of risk paragraphs: unchanged / minor / changed / new / removed.

Usage (from the project folder):
    uv run python pipeline/compare.py AAPL 2025 2026

Follows decision 001, in three layers (cheapest first):
  1. [CODE] Same normalized hash              -> "unchanged" (reuse labels)
  2. [CODE] Almost the same words (>= MINOR)  -> "minor"     (reuse labels)
  3. [AI - embeddings] For what is left, compare MEANING:
       same meaning (>= EMB_MINOR) and every part covered -> "minor"   (reuse labels)
       related      (>= EMB_CHANGED)                      -> "changed" (send to LLM)
       nothing related                                    -> "new"     (send to LLM)
  4. [CODE] Before calling a paragraph "new", look for its SENTENCES anywhere in last
     year's report (added 2026-11-30). A report can cut one paragraph in two mid-sentence
     (Coca-Cola 2025), so half a paragraph has no partner although every word is old:
       >= SENT_SAME of its sentences already there    -> "minor"   (method "sentences")
       >= SENT_CHANGED                                 -> "changed" (method "sentences")
     Both still go to the LLM for labels (an old paragraph may cover more topics).
  Last year's paragraphs left without a match -> "removed"

Embeddings: the small local model all-MiniLM-L6-v2 turns a text into 384
numbers. Texts with the same meaning get similar numbers, even with
different words ("harm to our reputation" ~ "reputational harm").

Long paragraphs: the model reads only the first ~256 tokens (about 1,000
characters), and some paragraphs have 6,000 characters. So we cut each
paragraph into CHUNKS of whole sentences (at most CHUNK_CHARS), embed every
chunk, and use them twice:
  - the paragraph's vector = the average of its chunk vectors. It is used to
    pair this year's paragraphs with last year's.
  - "coverage" = how close the WORST-matched chunk (on either side) is to its
    best partner on the other side. A long paragraph with one new sentence
    (e.g. about AI) keeps a high average but gets a low coverage, so it goes
    to the LLM instead of silently reusing last year's labels.
"""

import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np

from normalize import normalize, paragraph_hash
from paragraphs import split_paragraphs

MINOR = 0.95        # word matching: almost identical wording (decision 001)
EMB_MINOR = 0.90    # embeddings: same meaning -> reuse labels
# Related but changed -> LLM; below this -> "new". Both go to the LLM, so this
# only decides what we CALL a new risk. Pairs at 0.60-0.64 were different
# subjects; 0.69-0.76 was mixed. To re-check with the Week 4 gold set.
EMB_CHANGED = 0.70
# For "minor", every chunk of THIS year must have a partner at least this close.
# Set by looking at Apple + JPMorgan pairs (learning log, session 4b): between
# 0.80 and 0.87 real new sentences slipped through (Apple's ERP system,
# JPMorgan's loan payments); above 0.88 the added text repeated the same idea.
# A wrong "minor" hides a new risk; a wrong "changed" costs one free LLM call.
COVER = 0.88
CHUNK_CHARS = 800   # safely under the model's ~256-token limit
# Layer 4 (sentences found word for word in last year's report). Measured 2026-11-30 on all
# 461 "new" paragraphs: 28 had >= 90% old sentences, 35 had 50-90%, 398 under 50%.
SENT_SAME = 0.90
SENT_CHANGED = 0.50
SENT_MIN_WORDS = 6  # shorter sentences ("We may fail.") are too common to prove anything
MODEL_NAME = "all-MiniLM-L6-v2"
# The exact model version (a commit on Hugging Face), so an update there can never
# silently change our comparisons. This is the version every result so far used.
MODEL_REVISION = "1110a243fdf4706b3f48f1d95db1a4f5529b4d41"

RAW_DIR = Path("data/raw")
OUT_DIR = Path("data/processed")

_model = None


def get_model():
    # Load the model once per process, and only when needed (it uses ~450 MB).
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        _model = SentenceTransformer(MODEL_NAME, revision=MODEL_REVISION, device="cpu")
    return _model


def chunks(text: str) -> list[str]:
    # Cut a paragraph into pieces of whole sentences, each at most CHUNK_CHARS.
    sentences = [s.strip() for s in re.split(r"(?<=[.;:!?])\s+|\n", text) if s.strip()]
    pieces: list[str] = []
    for sentence in sentences:
        # A single sentence longer than the limit: cut it between words.
        while len(sentence) > CHUNK_CHARS:
            cut = sentence.rfind(" ", 0, CHUNK_CHARS)
            cut = cut if cut > 0 else CHUNK_CHARS
            pieces.append(sentence[:cut])
            sentence = sentence[cut:].strip()
        if pieces and len(pieces[-1]) + 1 + len(sentence) <= CHUNK_CHARS:
            pieces[-1] += " " + sentence
        elif sentence:
            pieces.append(sentence)
    return pieces or [text]


def embed(texts: list[str]) -> tuple[np.ndarray, list[np.ndarray]]:
    """Return (one vector per paragraph, the chunk vectors of each paragraph)."""
    if not texts:
        return np.zeros((0, 384)), []
    pieces, owner = [], []
    for k, text in enumerate(texts):
        for piece in chunks(text):
            pieces.append(piece)
            owner.append(k)
    vectors = get_model().encode(pieces, batch_size=32, normalize_embeddings=True)
    owner = np.array(owner)
    chunk_vecs = [vectors[owner == k] for k in range(len(texts))]
    para_vecs = np.array([v.mean(axis=0) for v in chunk_vecs])
    # Back to length 1, so a dot product = cosine similarity (1.0 = same meaning).
    para_vecs /= np.linalg.norm(para_vecs, axis=1, keepdims=True)
    return para_vecs, chunk_vecs


def coverage(new_chunks: np.ndarray, old_chunks: np.ndarray) -> float:
    # For every chunk of THIS year's paragraph, its closest chunk last year.
    # Return the WORST of those: one new chunk with no partner (an added
    # sentence) is enough to lower it. Only this direction counts: deleted
    # text can't hide a new risk, added text can.
    return float((new_chunks @ old_chunks.T).max(axis=1).min())


def sentences(text: str) -> list[str]:
    """Normalized sentences of at least SENT_MIN_WORDS words (quotes removed, years/numbers
    replaced like the hash, so "fiscal 2025" and "fiscal 2026" count as the same sentence)."""
    clean = re.sub(r"[“”‘’\"']", "", normalize(text))
    parts = re.split(r"(?<=[.?!;])\s+", clean)
    return [s.strip() for s in parts if len(s.split()) >= SENT_MIN_WORDS]


def sentence_index(paragraphs: list[dict]) -> list[str]:
    """Last year's paragraphs, cleaned the same way as sentences(), one string each."""
    return [" ".join(sentences(p["text"])) for p in paragraphs]


def old_sentence_share(text: str, index: list[str]) -> tuple[float, int | None]:
    """(share of this paragraph's sentences found INSIDE one of last year's paragraphs, the
    paragraph holding most of them). "Inside", not "equal": the first piece of a paragraph cut
    mid-sentence is only the end of an old sentence. (0.0, None) when nothing is found."""
    own = sentences(text)
    if not own:
        return 0.0, None
    hits = []
    for s in own:
        i = next((k for k, old in enumerate(index) if s in old), None)
        if i is not None:
            hits.append(i)
    if not hits:
        return 0.0, None
    best = max(set(hits), key=hits.count)
    return len(hits) / len(own), best


def pair_up(scored: list[tuple[float, int, int]], threshold: float):
    # Best score first, so each paragraph is used at most once.
    used_new, used_old = set(), set()
    for score, j, i in sorted(scored, reverse=True):
        if score < threshold:
            break  # sorted, so every remaining pair is below the threshold too
        if j in used_new or i in used_old:
            continue
        used_new.add(j)
        used_old.add(i)
        yield score, j, i


def compare(old: list[dict], new: list[dict]) -> list[dict]:
    results = []
    old_left = list(range(len(old)))  # positions of last year's paragraphs not matched yet

    # Layer 1: exact matches by normalized hash.
    old_by_hash: dict[str, list[int]] = {}
    for i in old_left:
        old_by_hash.setdefault(paragraph_hash(old[i]["text"]), []).append(i)

    new_left = []
    for j, p in enumerate(new):
        candidates = old_by_hash.get(paragraph_hash(p["text"]))
        if candidates:
            i = candidates.pop(0)
            old_left.remove(i)
            results.append({"status": "unchanged", "method": "hash", "similarity": 1.0,
                            "new": p, "old": old[i]})
        else:
            new_left.append(j)

    # Layer 2: almost the same words. quick_ratio() is a cheap upper bound of
    # ratio(), so we skip the slow exact score when a pair can't reach MINOR.
    old_words = {i: normalize(old[i]["text"]).split() for i in old_left}
    word_pairs = []
    for j in new_left:
        words = normalize(new[j]["text"]).split()
        for i in old_left:
            sm = SequenceMatcher(None, words, old_words[i])
            if sm.quick_ratio() >= MINOR and (score := sm.ratio()) >= MINOR:
                word_pairs.append((score, j, i))
    for score, j, i in pair_up(word_pairs, MINOR):
        results.append({"status": "minor", "method": "words", "similarity": round(score, 3),
                        "new": new[j], "old": old[i]})
        new_left.remove(j)
        old_left.remove(i)

    # Layer 3: embeddings for everything still unmatched.
    new_vecs, new_chunks = embed([new[j]["text"] for j in new_left])
    old_vecs, old_chunks = embed([old[i]["text"] for i in old_left])
    sims = new_vecs @ old_vecs.T
    scored = [(float(sims[a, b]), a, b) for a in range(len(new_left)) for b in range(len(old_left))]
    matched_new, matched_old = set(), set()
    for score, a, b in pair_up(scored, EMB_CHANGED):
        matched_new.add(a)
        matched_old.add(b)
        cover = coverage(new_chunks[a], old_chunks[b])
        status = "minor" if score >= EMB_MINOR and cover >= COVER else "changed"
        results.append({"status": status, "method": "embeddings", "similarity": round(score, 3),
                        "coverage": round(cover, 3), "new": new[new_left[a]], "old": old[old_left[b]]})

    # Layer 4: before "new", look for the paragraph's sentences anywhere in last year's report.
    index = sentence_index(old)
    kept_old: set[int] = set()  # old paragraphs whose text lives on in a "sentences" match
    for a, j in enumerate(new_left):
        if a not in matched_new:
            share, i = old_sentence_share(new[j]["text"], index)
            if i is not None and share >= SENT_CHANGED:
                results.append({"status": "minor" if share >= SENT_SAME else "changed",
                                "method": "sentences", "similarity": round(share, 3),
                                "new": new[j], "old": old[i]})
                kept_old.add(i)
                continue
            results.append({"status": "new", "method": None, "similarity": None, "new": new[j], "old": None})
    for b, i in enumerate(old_left):
        if b not in matched_old and i not in kept_old:  # its text moved: not "removed"
            results.append({"status": "removed", "method": None, "similarity": None, "new": None, "old": old[i]})

    return results


def load(ticker: str, year: str) -> list[dict]:
    return split_paragraphs((RAW_DIR / ticker / f"{year}.txt").read_text(encoding="utf-8"))


def print_report(ticker: str, old_year: str, new_year: str, results: list[dict]) -> None:
    counts: dict[str, int] = {}
    for r in results:
        counts[r["status"]] = counts.get(r["status"], 0) + 1
    total_new = sum(v for k, v in counts.items() if k != "removed")
    to_llm = counts.get("changed", 0) + counts.get("new", 0)

    print(f"\n=== {ticker}: Risk Factors {new_year} vs {old_year} ===")
    print(f"Paragraphs in {new_year}: {total_new}")
    for status in ("unchanged", "minor", "changed", "new", "removed"):
        n = counts.get(status, 0)
        share = f"({n / total_new:.0%})" if status != "removed" else ""
        print(f"  {status:<10} {n:>4} {share}")
    print(f"LLM calls needed: {to_llm} of {total_new} ({to_llm / total_new:.0%}), "
          f"saved: {total_new - to_llm} ({1 - to_llm / total_new:.0%})")

    print(f"\n--- New risk titles in {new_year} ---")
    for r in results:
        if r["status"] == "new" and r["new"]["kind"] == "title":
            print(f"  + [{r['new']['category']}] {r['new']['text']}")

    print(f"\n--- Risk titles removed since {old_year} ---")
    for r in results:
        if r["status"] == "removed" and r["old"]["kind"] == "title":
            print(f"  - [{r['old']['category']}] {r['old']['text']}")


if __name__ == "__main__":
    ticker, old_year, new_year = (sys.argv[1:4] + ["AAPL", "2025", "2026"][len(sys.argv[1:4]):])
    results = compare(load(ticker, old_year), load(ticker, new_year))
    print_report(ticker, old_year, new_year, results)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / f"{ticker}_{old_year}_{new_year}.json"
    out.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nFull results saved to {out}")
