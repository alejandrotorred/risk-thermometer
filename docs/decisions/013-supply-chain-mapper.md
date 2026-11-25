# 013: The supply-chain mapper agent

Date: 2026-11-25. Status: shipped (agents roadmap P2).

## Problem
The supply-chain page counted words ("supplier", "Taiwan") but never said WHO a company depends
on. A reader could not see that several chip companies name the same factory or country, or which
company says a supplier is its only source. This is the owner's main interest (supply chain + AI
hardware) and few free sites show it.

## Decision
An agent (`pipeline/supply_mapper.py`, same loop as decision 012: `llm_client.run_agent`) reads each
company's latest 10-K risk section and lists every NAMED dependency.

- Code first picks the paragraphs that can name one (labelled supply-chain, or words like supplier,
  foundry, sole source, customer, a country where factories are), up to ~60k characters.
- Tool: `find(words)`: paragraphs of the same 10-K with these words. The model uses it to follow a
  hint ("manufacturing in Asia" -> search "Taiwan, Malaysia"). Plain word search, so the step needs
  no embedding model and runs in the light install.
- `finish(links)`: kind (supplier / manufacturer / customer / material / place), the name as
  written, dependency (sole / key / named), a 3-12 word role in EN + ES, paragraph id, exact quote.
- Checks per link: the paragraph was shown, the quote is real text of it (same matcher as 012),
  the name is in the quote, company names are proper names ("our suppliers" is rejected), the
  company is not listing itself, roles have no invented numbers. "Sole source" needs words that
  say so, otherwise code LOWERS it to key or named (the claim is never stronger than the text).
- The first time links fail, they go back to the model with the reasons. After that (or on the
  last step, `last_resort`), the good links are kept and the bad ones dropped and counted
  (`supply_maps.n_dropped`).
- One display name per entity by code (`canonical`: "Taiwan Semiconductor Manufacturing Company
  Limited (TSMC)" -> "TSMC"), so the same name from different companies joins up.

## What visitors see
- Company page, "Who and what it depends on": chips by kind with "Only source" / "Relies on it";
  picking one shows the role and the 10-K sentence, "also named by N other companies", and a link
  when the name is one of our companies.
- Supply-chain page, "Who depends on whom": every name with a bar of the companies that name it
  (dark = only source), filter by kind, and each company's role and quote. Customers are left out
  there (they are company-specific).
- Places and materials are shown in Spanish on the Spanish site (country list of decision 009).

## Limits (said on the page or here)
- Only the risk section (Item 1A) is read. Many companies name suppliers only in Item 1 or not at
  all: NVIDIA's risk section never names TSMC. "Names nothing" is a real result, shown as such.
- An AI finds the links; code checks the quote and the name, not the meaning of the role line.
  The AI quality auditor (P1) can sample these later.

## Model and cost
`MODEL` (gemini-3.5-flash-lite, the labelling quota, ~500 a day). ~2-5 calls per 10-K. Backfill on
2026-11-25: 29 of 58 companies mapped (Google answered "503 busy" for hours, the run stopped cleanly
twice); the nightly step maps at most 10 unmapped 10-Ks a night, so the rest follow in ~3 nights.
After that only new latest 10-Ks, so most nights 0 calls. Database: 2 small tables.

First results (29 companies): 58 checked links, 15 companies name nothing specific. The code then
removed 17 "places" whose sentence was about taxes, markets or wars, not supply (rule added to the
checks and the prompt). Most named: China (7 companies), Taiwan (6), TSMC (3). One sole source:
Intel names ASML as its only supplier of EUV lithography tools.
