# 012: The 8-K reader agent

Date: 2026-11-25. Status: shipped (not pushed yet at writing).

## Problem
For 8-Ks we only used the item codes ("2.05 = restructuring"). Nobody read the text, so the site
could not say what actually happened, and it never connected an event to the risk factors the
company had written before.

## Decision
A real agent (`pipeline/event_reader.py`, loop in `llm_client.run_agent`): the model gets the task and
tools, and decides itself which to call and when to stop.

- Tools: `list_documents`, `read_document(name, part)` (SEC, our identity), `search_10k(query)`
  (local embeddings over the last 10-K **before** the 8-K, not the latest one), `finish(...)`.
- `finish` is checked by code before it is accepted; a rejected answer goes back to the model with
  the reason (self-correction, at most 10 steps). Checks: lengths, yes / partly / no / none, the 10-K
  paragraph id must come from a search result, every number must appear in what it read, and the
  agent must have searched before saying "no".
- Quotes: a small model often changes a word when it copies. So the model's quote is only used to
  FIND the passage (85% of its words, in order); what we save and show is the source's own sentence.
- Output: `event_readings` (what / why / "did they warn?" in EN + ES, both quotes, the steps).
  Shown in the company timeline, with "How the AI read it" listing the steps.

## Model and cost
`gemini-3.5-flash` read best, but its free tier is 20 requests a day; `2.5-flash-lite` is closed to
new keys. Chosen: `gemini-3.1-flash-lite` (shares the report's quota). One 8-K takes ~4 calls.
At most 8 per night. €0.

## First run
29 risk 8-Ks of our companies (2025-2026) read: warned yes 9, partly 9, no 6, no earlier 10-K 5;
1 rejected (a Spanish number format), tried again next night. Average 4.3 steps.

## Limits
- Only our companies, only 8-Ks with a risk item. Older 8-Ks (before our first 10-K) get no
  "warned?" answer.
- "Warned" is the model's judgement on the closest paragraphs; the quote lets readers check it.
