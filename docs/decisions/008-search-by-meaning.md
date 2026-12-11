# Decision 008: Search by meaning

Status: ACCEPTED (2026-11-20). Chosen by the owner from `docs/research/ideas-value-2026-11-17.md` (idea 1), including the npm package and storing vectors in Supabase.

## What

`/search` (EN + ES): ask a question in your own words ("What does Nvidia say about Taiwan?") and get the closest real paragraphs from each company's latest 10-K risk section, with filters (company, sector, risk category), match strength, topic labels, "new this year" badges and links to the company page and the SEC filing.

## How

| Step | Where | Type |
|---|---|---|
| Vector per body paragraph of each LATEST 10-K | `pipeline/embed_db.py` -> table `paragraph_vectors` (`pipeline/sql/schema_search.sql`, pgvector) | [AI - embeddings], same local model and chunking as `compare.py` (all-MiniLM-L6-v2, 384 numbers) |
| Question -> vector | the visitor's browser (`web/lib/embed-browser.ts`, transformers.js + ONNX runtime) | [AI - embeddings], 8-bit version of the same model (~23 MB), matches the pipeline at ~0.99 cosine |
| Closest paragraphs | `POST /api/search` -> `search_paragraphs()` (exact scan, cosine) | [CODE] |

- 3,367 vectors today (~5 MB). Exact scan, no index: an approximate index only pays off around 100,000+ rows. At 500 companies (latest year only) it stays well under the free 500 MB.
- `embed_db.py` only embeds paragraphs without a vector and deletes vectors of reports that are no longer the latest. A second run does nothing. It runs in the nightly 10-K workflow after a load (no AI quota used).
- `load_db.py` replaces a company's paragraphs on reload; `on delete cascade` removes their vectors and the next run makes new ones.

## Privacy and security

- The question text never leaves the browser. Only the 384 numbers are sent, and they are not stored or logged. A shareable search keeps the question after `#` in the address, which browsers never send to a server.
- The model files (`web/public/models/`, pinned revision `751bff3`) and the ONNX runtime (`web/public/ort/`, copied from node_modules by `scripts/copy-ort.mjs` before dev/build) are served from our own site. Remote model downloads are switched off, so no third-party request happens (checked: every request went to our host).
- Visitors cannot read `paragraph_vectors`; `search_paragraphs()` is `security definer` and limits results to 50. `/api/search` refuses anything that is not 384 finite numbers of length ~1, and checks filters with strict patterns.
- `/api/` routes are excluded from the language proxy (`proxy.ts`).

## Limits (shown on the page)

Latest 10-Ks only; similarity ranks but does not prove relevance (weak < 0.35, strong >= 0.55, set by checking real questions); the model is English-only, so the Spanish page tells visitors to ask in English; not a prediction, not investment advice.
