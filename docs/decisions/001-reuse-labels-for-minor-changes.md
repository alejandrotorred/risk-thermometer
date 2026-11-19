# 001. Reuse topic labels for unchanged and minor-change paragraphs

- **Status:** Accepted (thresholds still to be calibrated)
- **Date:** 2026-11-14
- **Phase:** Sprint 1, Week 1

## Context

Each year, a company's 10-K "Risk Factors" section repeats most of last year's text. Many paragraphs differ only by a date ("fiscal 2025" → "fiscal 2026"), a number, or a small rewording.

The LLM (Gemini free tier) has daily limits. Every call we avoid lets us process more companies and more history. The topic of a paragraph (tariffs, cybersecurity, AI…) does not depend on a date or a number.

## Decision

We decide whether a paragraph needs a new LLM call in two layers:

1. **[CODE] Normalized hash.** Clean the text (lowercase, collapse spaces) and replace years and other numbers with placeholders (e.g. `fiscal YEAR`, `NUM%`). Then calculate a hash. If it matches a paragraph from last year → **unchanged**: reuse last year's labels, no LLM call.
2. **[AI – embeddings] Similarity.** For the remaining paragraphs, find the most similar paragraph from last year (cosine similarity).
   - Similarity **≥ threshold** (first guess: 0.95) → **minor change**: reuse last year's labels, no LLM call.
   - Similarity **< threshold** → **changed** or **new**: send to the LLM.
   - Last year's paragraphs with no match → **removed**.

## Consequences

**Good**
- Far fewer LLM calls. Boilerplate costs nothing to process.
- Same input → same labels across years, so trends don't jump because the LLM answered differently.

**Risks and how we handle them**
- **Small wording, big meaning.** "may affect us" → "has affected us" means a risk became reality. The topic stays the same, so reusing labels is still correct. But the change matters to readers. So we **keep the "minor change" status and both texts** in the database, and the Company page can show them. Reusing labels must never hide a change.
- **Numbers that matter (known limitation).** Layer 1 turns *every* number into `NUM`, so "lost $5 million" → "lost $500 million" gets the same hash and counts as **unchanged**. The topic is still valid, so reusing labels is fine, but a big change in an amount is invisible today. Showing number changes is a separate, later feature.
  - *Why the order of the steps in `normalize()` matters for this:* years are replaced (`YEAR`) **before** other numbers (`NUM`). If the order were swapped, years would also become `NUM` and the hash would still work, but we would lose the difference between a **date change** (ignore) and an **amount change** (maybe flag). Keeping them apart leaves the door open for that later feature: compare the real numbers of two "unchanged" paragraphs and flag large differences. (Found by me while reviewing `normalize.py`, 2026-11-14.)
- **Wrong threshold.** 0.95 is a guess. Before trusting it, we manually review real pairs near the threshold (e.g. 0.90–0.98) from Apple's filings and tune it. We record the final value and the evidence here.

## Alternatives considered

- **(a) Send every non-identical paragraph to the LLM.** Simpler, but wastes free-tier calls on date changes.
- **Exact hash only, no normalization.** Every year-number change would count as a change, so almost every paragraph would go to the LLM.

## Addendum (2026-11-19): the other direction

The rule also works backwards: last year's unchanged/minor paragraph gets the topics of its partner in this year's 10-K (`copy_labels_to_old` in `load_db.py`), but only when it has no label of its own. This gives the "before" year labels for Trends without AI calls (first run: +1,172 label rows, last year's coverage 2% → 26%). Only last year's "changed" and "removed" paragraphs still need the LLM.
