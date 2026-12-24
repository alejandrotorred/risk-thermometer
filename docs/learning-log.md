# Learning log

One entry per session: what we did, what I learned, and what comes next.

---

## 2026-11-14 · Sprint 1, Week 1 · Session 1: Project setup

### What we did
- Read the project plan (`docs/master-plan.md`) and the working rules (`CLAUDE.md`).
- Checked my tools: git, gh, Python 3.13, Node.js 26 and npm are installed. `uv` is missing.
- Created the folder structure: `docs/`, `pipeline/`, `web/`, `eval/`, `.github/workflows/`.
- Wrote a first `README.md` and a `.gitignore`.
- Initialized git, made the first commit, and pushed it to a public GitHub repository.
- Installed `uv` with winget.
- Decided how to tell unchanged, changed and new paragraphs apart (decision 001).

### Concepts I learned
- **git:** tracks every version of my files on my computer. A *commit* is a saved snapshot with a message.
- **GitHub / gh:** GitHub stores my repository online. `gh` is the command-line tool to talk to GitHub.
- **.gitignore:** a list of files git must never track. `.env` is there because it will hold secret API keys.
- **.gitkeep:** git does not track empty folders, so we put a small empty file inside to keep them.
- **uv:** a fast tool that installs Python packages and keeps each project's packages separate (a *virtual environment*).
- **Hash:** a short fingerprint of a text. Same text gives the same hash, so it finds exact matches instantly.
- **Embedding + cosine similarity:** a paragraph's meaning as numbers. The similarity score is close to 1 when two paragraphs say almost the same thing.
- **Design decision record:** a short document that explains a decision, why we made it, and its risks. My first one: [001](decisions/001-reuse-labels-for-minor-changes.md). Unchanged and minor-change paragraphs reuse last year's labels to save LLM calls.

### My prediction
Only 5–15% of Apple's risk paragraphs will be completely new. Most is reused legal text. To check when we run it.

### Python first steps (same day, later)
I discovered I'm a complete Python beginner, so we slowed down. Noted in `docs/master-plan.md` and `CLAUDE.md`: every new step starts with a short lesson.

- **Terminal vs. Python:** `PS C:\...>` is PowerShell (commands like `python file.py`, `cd`). `>>>` is Python (code like `company = "Apple"`). I mixed them up twice; the error messages told me where I was.
- **Variable, string, function, import:** practiced each one in `>>>`.
- **Reading an error:** start from the last line. `NameError: name 'geet' is not defined` → a typo. I fixed it myself.
- **Each run starts from zero:** variables from `>>>` disappear after `exit()`. A file only does what is written in it.
- **No output + exit code 0 = success.** `None` = a function that forgot to `return`.
- **Order matters:** lowercase first, so the placeholder `YEAR` is never confused with the word "year".

I typed the first lines of `pipeline/normalize.py` (imports, `def normalize`, `.lower()`). At the end of the session, Claude finished the function and `paragraph_hash` with comments and 6 tests (all pass).

- Answer key for the last question: with only `.lower()` + `return`, `normalize('  Fiscal 2025   RESULTS  ')` gives `'  fiscal 2025   results  '` (spaces still there).

---

## 2026-11-14 · Sprint 1, Week 1 · Session 1b: Claude worked while I was away

I asked Claude to advance as far as possible. I approved: installing Python tools with uv, using my name + email for SEC requests (stored only in `.env`), and keeping commits local (no push).

### What Claude built (I still need to review all of it)
| File | What it does | Label |
|---|---|---|
| `docs/lessons/01-api-llm-tokens.md` | Lesson: API, LLM, tokens, what an LLM call looks like | — |
| `pyproject.toml`, `uv.lock` | The project's Python packages (edgartools) | [CODE] |
| `pipeline/download.py` | Downloads the latest 10-Ks and saves Item 1A to `data/raw/` | [EXTERNAL] SEC EDGAR |
| `pipeline/paragraphs.py` | Splits the text into paragraphs; removes page footers; finds risk titles | [CODE] |
| `pipeline/compare.py` | Compares two years: unchanged / minor / changed / new / removed | [CODE] |

How to run it (from the project folder, in PowerShell):
```
uv run --env-file .env python pipeline/download.py AAPL
uv run python pipeline/compare.py AAPL 2025 2026
```

### Problems we hit, and what they taught
- **uv's Python 3.12 install broke.** The Claude desktop app runs inside a Windows "container" (MSIX package). Files that programs write to `AppData` get silently redirected into the app's private folder ("file system virtualization"), so the shortcut uv created pointed to an empty place. Fix: use the normal system Python 3.13. Lesson: read the error, then *look* at the files before changing anything.
- **`.env` values with spaces need quotes.** `EDGAR_IDENTITY=Alejandro Torre ...` failed to parse; `EDGAR_IDENTITY="..."` works.
- **Page footers cut paragraphs** ("Apple Inc. | 2025 Form 10-K | 5"). We remove them and rejoin split paragraphs.
- **"Any of the foregoing could…"** looked like a risk title. Fix: a real title is always followed by a body paragraph.

### First results: Apple, fiscal 2026 vs 2025
- The risk section grew from 68,163 to 86,660 characters (+27%), and from 101 to 116 paragraphs.
- unchanged 35 (30%) · minor 13 (11%) · changed 45 (39%) · new 23 (20%) · removed 8.
- LLM calls needed: 68 of 116 (59%), so 41% saved. Less than the plan's 70–90% estimate, because Apple rewrote a lot this year.
- **A genuinely new risk title:** "Issues related to artificial intelligence may result in reputational, competitive and financial harm…". AI also now appears in the product-defects risk.
- **My prediction (5–15% new) vs. 20% measured:** the 20% is too high. 4 of the 6 "new" titles are rewordings of 2025 titles (same meaning, different words). The Week 1 method measures shared *words*, not *meaning*. Embeddings (Week 2) should fix this, and then we re-check my prediction.

### What comes next
1. **Review everything above** until I can explain it, starting with `normalize.py` steps 2–4, then `paragraphs.py`, then `compare.py`.
2. **Calibrate the thresholds** (decision 001): look at pairs near 0.50 and 0.95 in `data/processed/AAPL_2025_2026.json`. Is adding the word "reputation" a "minor" change?
3. **I must create a free Gemini API key** (Google AI Studio). Claude can't create accounts for me. Then: the `llm_client` module and the first LLM call to label paragraphs.
4. **Week 1 demo:** record the `compare.py` output ("what Apple added to its risks this year") and write LinkedIn post #1.
5. Decide whether to push the 4 local commits.

---

## 2026-11-14 · Sprint 1, Week 1 · Session 2: Reviewing `normalize.py`, then Claude worked overnight

### What I did (with Claude)
- Re-read the plan and the log. Started item 1 of "What comes next": reviewing the code.
- Short lesson on **regular expressions** (regex), with examples run in Python.
- Predicted three regex results. **All three correct**, with the right reasons.
- Explained why `normalize()` replaces years **before** other numbers.

### Concepts I learned
- **Regex basics:** `\d` (a digit), `+` (one or more), `{2}` (exactly two), `\b` (word boundary), `\s` (whitespace), `(?:19|20)` (19 or 20), `[.,]` (a dot or a comma), `*` (zero or more). `re.sub(pattern, replacement, text)` replaces every match.
- **`\b` protects longer numbers:** in `"phone 1999555"`, `1999` is not a year because more digits follow. Step 3 turns the whole number into `NUM`.
- **My own insight: step order keeps information.** If numbers were replaced first, years would also become `NUM`. The hash would still work, but we would lose the difference between a *date change* (ignore) and an *amount change* (maybe flag). Added to decision 001 as a known limitation and a door for a future feature.

`normalize.py` review: ✅ done.

### What Claude prepared while I slept (all local, nothing pushed, nothing installed)
| File | What it is | What I need to do |
|---|---|---|
| [decisions/001](decisions/001-reuse-labels-for-minor-changes.md) | Added my amount-change limitation | Read it, check it says what I meant |
| [lessons/02-reading-paragraphs-py.md](lessons/02-reading-paragraphs-py.md) | Guided review of `paragraphs.py`: 9 concepts with examples, questions, answer key | Do it in `>>>` (30–40 min) |
| [lessons/03-reading-compare-py.md](lessons/03-reading-compare-py.md) | Guided review of `compare.py`: 10 concepts, questions, and a small coding exercise (rewrite line 116) | Do it after lesson 02 (40 min) |
| [calibration/AAPL_2025_2026.md](research/calibration-aapl-2025-2026.md) | 20 pairs near `MINOR` (0.95), 8 near `CHANGED` (0.50), 8 "new" paragraphs with their closest old one, each with a word diff and tick boxes | Be the judge: tick the boxes, then choose the thresholds |
| [decisions/002-topic-list.md](decisions/002-topic-list.md) | **Proposed** list of 15 topics + `other` for the LLM | Accept, change or reject; answer the 3 questions |
| `linkedin/week-1-draft.md` (now private) | Demo recording script + post #1 draft | Rewrite in my words; post only when I can explain every number |

### Things Claude noticed (not fixed, for me to look at)
- **A wrong match, found by the calibration sheet.** Look at Part B, pair 4 (score 0.582). Why did the code pair those two paragraphs? Hint: in 2026 Apple split one paragraph into two. Which part of the text do they share? (Ties to Lesson 03, question 4: greedy matching.)
- **Short texts move a lot.** "this may affect us" → "this has affected us" scores exactly 0.50 with our word similarity. Titles are short, so a few changed words drop them below 0.50 and they become "new". This explains part of the 20% "new".
- **`�` instead of `’`** when the script's output goes through a pipe. It's a text-encoding issue on Windows, explained at the bottom of the LinkedIn draft. Probably fine in a normal PowerShell window.
- **A great story for post #1:** Apple's cybersecurity title moved from "could subject the Company" (2025) to "The Company experiences cybersecurity incidents" (2026). From "could" to "does".

### What comes next
1. Lesson 02 (`paragraphs.py`), then Lesson 03 (`compare.py`).
2. Fill in the calibration sheet → update `MINOR` / `CHANGED` and record the evidence in decision 001.
3. Decide on the topic list (decision 002).
4. **Create a free Gemini API key** (Google AI Studio), still needed for the first LLM call. Then: lesson on `llm_client` and JSON output, and we build it line by line. (Installing Google's Python package will need my OK.)
5. Record the demo, rewrite the post, decide whether to push (now 10 local commits).

---

## 2026-11-14 · Sprint 1, Week 1 · Session 3: Gemini key, Lesson 02 (Concepts 1–3)

### What I did (with Claude)
- **Created my free Gemini API key** (Google AI Studio) and saved it in `.env`. Claude tested it without printing it: a free "list models" request returned **HTTP 200** (OK). `.env` is ignored by git.
- Started [Lesson 02](lessons/02-reading-paragraphs-py.md) (`paragraphs.py`). Did Concepts 1–3, which together explain **line 20**:
  `blocks = [b.strip() for b in text.split("\n\n") if b.strip()]`

### Concepts I learned
- **API key:** a password for a program. It tells Google who is calling, and the free limits are counted against it. It lives only in `.env`, never in chat or git.
- **HTTP status code:** a short number the server sends back. 200 = OK.
- **`.split("\n\n")`:** cuts text at every empty line. `\n` is one invisible character (a line break). **pieces = separators + 1.** Extra empty lines create empty pieces `''`.
- **List comprehension:** `[WHAT for ITEM in LIST if CONDITION]`. WHAT changes each item; `if` is a gate that decides which items stay (it never changes values).
- **`.strip()`:** removes spaces and line breaks at the start and end only, never in the middle.
- **Truthy / falsy:** `''` is False, any other text is True, even `' '` and `'0'`. So `if b.strip()` drops blocks that are empty *after cleaning*; `if b` would let space-only blocks through.
- **Python details:** one space after commas is the standard style (spaces between items are ignored); use straight quotes `'` or `"`, never curly `‘ ’` from Word or chat apps (SyntaxError).

### Where I struggled (to review)
- Counting separators vs. pieces: I first counted 6 line breaks as 6 separators (it's 3 pairs).
- I first thought `if n < 12` changes the values; it only filters.
- **Not finished:** explaining line 20 in plain words. I matched each job to the right code (cut = `split`, clean = `strip`, drop = `if b.strip()`), but still need to say it without code: "cut at every empty line, remove the spaces at the start and end, drop blocks that are empty after cleaning".

### What comes next
1. Say line 20 in plain words (1 minute), then Lesson 02 Concepts 4–9 and the review questions.
2. Lesson 03 (`compare.py`).
3. Calibration sheet → thresholds (decision 001). Topic list (decision 002).
4. Lesson on `llm_client` + JSON output; install Google's Python package (needs my OK); first LLM call.
5. Record the demo, rewrite LinkedIn post #1, decide whether to push.

### Later in session 3: lessons paused, first LLM call built (Claude wrote, I reviewed)
I chose to pause the lessons and move the project forward. Claude writes the code and explains it briefly; I review.

| File | What it does | Label |
|---|---|---|
| `pipeline/topics.py` | The 15 topics + `other` (DRAFT copy of decision 002). One single source for prompt and validation | [CODE] |
| `pipeline/llm_client.py` | The only file that talks to the LLM. `ask_json(prompt, system)` → a Python dict. JSON mode, temperature 0, retries on 429/503, 60 s time limit | [EXTERNAL] Gemini |
| `pipeline/classify.py` | Sends only `new`/`changed` paragraphs to the LLM, validates the answer (JSON, 1–3 topics, allowed slugs only), retries once, saves `data/processed/AAPL_2026_topics.json` | [AI] + [CODE] |

Run it: `uv run --env-file .env python pipeline/classify.py AAPL 2025 2026 5`
Installed (with my OK): `google-genai`.

**Result:** 5 of 68 new/changed paragraphs labelled, **5/5 valid answers**.

### Problems we hit, and what they taught
- **404 NOT_FOUND on `gemini-2.5-flash`:** the model still appears in the list but is closed to new API keys. Lesson: a model being listed doesn't mean you can use it.
- **The newest models hung** (`gemini-3.8-flash`, `3.7-flash`: no answer in 45–90 s). We timed each model with `curl` (a tiny command-line tool) to separate "Google problem" from "our code problem". `gemini-3.5-flash-lite` answered in 1.3 s → chosen. Added a 60 s time limit so it can never hang silently.
- **MemoryError:** the computer had only 0.3 GB of free RAM (of 5.8 GB). Not a code bug. Close other apps/tabs if it happens again.
- **Output hidden by `| tail`:** a pipe can hold back all output until the program ends, so a slow program looks dead.

### First AI labels: worth a look
- #16 (innovation and R&D spending) got `competition, other`. **`other` = a possible missing topic** ("innovation / R&D"?). Input for decision 002.
- #94 got `cybersecurity` and `competition` mostly from consequence words ("privacy and security", "loss of competitive advantage"). The prompt says to ignore generic closing phrases, but this shows the line between *cause* and *consequence* is hard, even for the AI.

### What comes next
1. Look at the 5 labels in `data/processed/AAPL_2026_topics.json`: do I agree?
2. Decide on decision 002 (add "innovation"? the 3 questions), then label all 68 paragraphs (about 5 minutes).
3. Week 1 demo: record `compare.py` + `classify.py`, rewrite LinkedIn post #1.
4. Calibration sheet (thresholds) and the paused lessons (02 from Concept 4, then 03) when I want.
5. Decide whether to push the local commits.

### Decision 002 accepted, all 68 paragraphs labelled
- **Decision 002:** keep about 15 topics; `other` internal only; added `innovation-rd` and `energy-commodities` (17 + `other`). Paragraph #16 moved from `other` to `innovation-rd`.
- **Full run:** 68/68 valid answers, 0 errors, 1.88 topics per paragraph on average.
- **Top topics among Apple's new/changed paragraphs:** regulation-legal 27 (40%), artificial-intelligence 17 (25%), competition 16, supply-chain 15, cybersecurity 12.
- **Checked the AI labels:** all 17 `artificial-intelligence` paragraphs really mention AI. 3 of the 4 `other` are generic closing lines ("Any of the foregoing could…"), which is correct. The 4th (#65) is about acquisitions and new business strategies: a possible future topic.
- **Demo finding:** "artificial intelligence" appears **6 times in 6 paragraphs** of Apple's 2025 risk section and **45 times in 22 paragraphs** in 2026.
- Next: Week 1 demo + LinkedIn post #1 (this finding is a strong headline).

### First charts for LinkedIn post #1
- Installed `matplotlib` (with my OK). New `pipeline/chart.py` [CODE] makes two 1200×1200 PNGs in `docs/linkedin/images/`: AI mentions 6 → 45, and topics of the 68 new/changed paragraphs. Every number is computed from the data files.
- New `pipeline/config.py`: the project display name lives only there. `topics.py` now also has plain-language topic names.
- Design choices: one accent colour (blue) for the point of the chart, gray for context; "Apple" instead of "AAPL"; `other` hidden (decision 002); top 9 topics, because places 10–12 tie.
- Bug found by looking at the image: the title overlapped the subtitle. Lesson: always open the output, not just check that the code ran.

---

## 2026-11-14 · Sprint 1, Week 2 starts · Session 3c: scaling to 30 companies (Claude worked while I was leaving)

LinkedIn post #1 is **scheduled for Monday 8:30** (I posted it myself, with "Next:" instead of "Next week"). Typefully is connected (MCP, free plan, 10 posts/month) and holds an unscheduled backup draft.

### What Claude built
| File | What it does | Label |
|---|---|---|
| `pipeline/companies.py` | The 30 companies, about 3 per sector | [CODE] |
| [decisions/003](decisions/003-thirty-companies.md) | **Proposed** list of 30 companies + 2 questions for me | — |
| `pipeline/batch.py` | For each company: download 2 latest 10-Ks (skip if on disk), compare the years, count AI words. One failure doesn't stop the rest. Writes `data/processed/batch_summary.json` | [EXTERNAL] + [CODE] |

Run it: `uv run --env-file .env python pipeline/batch.py` (all 30) or `... batch.py MSFT KO` (some).

### Things learned
- **Two ways to say AI.** Microsoft writes "artificial intelligence" only 1 → 2 times but **"AI" 51 → 82 times**. Apple is the opposite (6 → 45 for the full words, "AI" 0 → 1). So the batch counts both, separately. Post #1's 6 → 45 stays a "full words" number.
- **A bug that looked like a finding:** a script turned the regex `\b` into an invisible character, so every "AI" count was 0. Always ask "is this number believable?" before trusting it.
- **First full run: 28 of 30 failed with "not enough memory".** The computer has about 0.5 GB of free RAM, and one long Python process kept memory between companies. Proof: Coca-Cola alone, in a fresh process, worked in 25 s. **Fix:** `batch.py` now runs each company in its own process (memory is freed when it ends) and skips companies already done, so a re-run only retries failures. Results per company: `data/processed/summary/`, failures: `data/processed/errors/`.

### What comes next (for the new chat)
1. Check the batch result: `data/processed/batch_log.txt` and `batch_summary.json`. Re-run `batch.py` to retry any failures (done companies are skipped).
2. Decide on decision 003 (the 30 companies, 2 questions).
3. Check that `paragraphs.py` (built on Apple's format) splits other companies' texts well, e.g. page footers differ.
4. Week 2 core: embeddings for the comparison, AI labels for the 30 (watch the free daily limit), first cross-company chart, LinkedIn post #2.
- **Second run: 4 of 30 done (AAPL, MSFT, KO, AMT), 26 crashed.** This time Windows itself said *"the paging file is too small to complete the operation"*: the computer was out of memory even to **load** the libraries (pyarrow, OpenBLAS). Free RAM 0.7 GB, free page file 0.8 GB. The **page file** is space on the disk that Windows uses as extra memory when RAM is full; both were nearly empty. This is a limit of the computer, not of the code.
- `batch.py` now also records a crash as an error ("child process crashed… probably out of memory"), so failures are never silent.
- **To finish the 26:** close other apps (browser tabs, the Claude desktop app uses about 1 GB) and re-run `batch.py`; done companies are skipped. Options to discuss: run it at night with nothing else open; ask the computer's owner to increase the page file (a Windows setting I can't change); or run it in the cloud for free (GitHub Actions, planned for Week 4).
- Early hint from the 4 done: **all 4 mention AI more than the year before**, but in different words (Apple: full phrase; Microsoft and American Tower: "AI").

---

## 2026-11-14 · Sprint 1, Week 2 · Session 4: all 30 companies done, data bugs fixed (Claude worked, no lesson)

No time for a lesson today, so Claude worked and explained briefly. The page file now had about 16 GB free (it was 0.8 GB), so the batch could finally run all companies.

### Result
- **All 30 companies compared** (each company's two latest 10-Ks). Dow was replaced by Linde (my choice; see below and decision 003).
- **2,793 paragraphs; 984 (35%) would go to the LLM.** So the cheap text comparison already saves about 65% of LLM calls, before embeddings.
- **24 of 30 companies mention AI more than the year before** (counting "artificial intelligence" and "AI" separately, as before).
- Apple's numbers did not change (116 paragraphs, 68 to the LLM), so LinkedIn post #1 is still correct.

### Bugs found by checking the numbers, not the code
| Problem | Who | Cause | Fix |
|---|---|---|---|
| Sentences cut in two, fake categories like "13" | Coca-Cola, American Tower, Nvidia | Page footer is a bare page number, not Apple's "Apple Inc. \| 2025 Form 10-K \| 5" | `paragraphs.py` drops blocks that are only a number |
| Same, with "Part I" | JPMorgan | Page header "Part I" on every page | `paragraphs.py` drops blocks that are only "Part I/II/…" |
| One "paragraph" per bullet point; bullets used as categories (340 times at JPMorgan) | JPMorgan, Meta, Amazon, Nvidia… | Each "•" line was its own block | Bullets are glued to the paragraph that introduces them. JPMorgan 394 → 208 paragraphs, Meta 322 → 174 |
| Only 1 year found | Tesla | Tesla files a **10-K/A** (an amendment, usually executive pay only, no Risk Factors) every April. edgartools counts it as a 10-K | `download.py` keeps only original 10-Ks |
| Same, with "11." + "Table of Contents  Alphabet Inc." | Alphabet, Exxon, Nike, Intel | Page number with a period, plus a header linking to the table of contents | Both dropped. Alphabet 152 → 114 paragraphs |
| Intel bullets not glued | Intel | Intel uses "▪", not "•" | Both characters count as bullets. Intel 154 → 91 paragraphs |
| No 10-K at all | ExxonMobil | Ticker XOM now points to a **new holding company** (CIK 2115436, filed an 8-K12B) with no 10-K yet | `companies.py` has `CIK_OVERRIDES`: XOM → 34088, the old Exxon Mobil Corp |

### Concepts
- **CIK:** the SEC's permanent number for a company. A ticker can move to a new company; the CIK never changes. Looking up by CIK is safer.
- **10-K/A:** an amendment to a 10-K. It does not replace the original, it adds to it.
- **Unit of analysis:** what counts as "one paragraph" changes every number later (paragraph counts, % changed, LLM calls). A bullet list is one risk, not five.
- **A believable-number check finds bugs:** JPMorgan "82% changed" and Coca-Cola "15 categories" looked wrong, and both led to real bugs.

### Still open
- **Dow → Linde (done).** edgartools reads Dow's newest 10-K (filed 2026-02-03) as almost only hidden XBRL data (machine-readable financial tags), so Item 1A is not found. I chose to replace Dow with Linde.
- **JPMorgan:** still 185 of 208 paragraphs to the LLM. With the bugs fixed this looks like a real rewrite (e.g. "artificial intelligence" 8 → 1 but "AI" 0 → 22; "harm to JPMorganChase's reputation" → "reputational harm"). Worth a quick look by eye; embeddings should treat rewordings as "unchanged" better than word matching.

### What comes next
1. Accept or change the rest of decision 003 (2 questions still open).
2. Embeddings for the comparison (needs `sentence-transformers`: install only with my OK; it is large, check memory first).
3. AI labels for the ~1,000 new/changed paragraphs, in batches that stay under Gemini's free daily limit.
4. First cross-company chart and LinkedIn post #2 ("24 of 30 companies mention AI more than last year", by sector).

### End of session 4: embeddings ready, supply chain focus
- **Installed `sentence-transformers`** (with my OK, after checking memory, disk and Python 3.13 support). It brings PyTorch (CPU version), 24 packages, about 1 GB on disk. Recorded in `pyproject.toml` / `uv.lock`.
- **[AI] First embedding test** with the small model `all-MiniLM-L6-v2` (vectors of 384 numbers): two reputation sentences with almost no shared words got similarity **0.70**; reputation vs tariffs got **0.35**. Used about 455 MB of memory. This is why embeddings should fix JPMorgan's "everything changed" result: they compare meaning, not words.
- **My focus for the future:** supply chain is my main interest (CV experience, maybe a master's). Recorded in `docs/master-plan.md` ("Supply chain lens"): a supply chain chart in Week 2, a supply chain topic page in Week 3, and after v1 a focus group on the **AI hardware supply chain** (chips, chip equipment, robotics, data-center cables, AI). Decision 003: the broad 30 stay for Week 2.

### What comes next (new chat)
1. Use embeddings in `compare.py` (instead of, or next to, word matching); re-run the 30; compare "to LLM" numbers before/after, JPMorgan especially.
2. AI topic labels for the new/changed paragraphs, in batches under Gemini's free daily limit.
3. Two charts: AI and supply chain across the 30 companies, by sector. Then LinkedIn post #2.

---

## 2026-11-14 (night) · Sprint 1, Week 2 · Session 4b: embeddings in the comparison (Claude worked while I slept)

I went to bed and left Claude working. No lesson: tomorrow, with a fresh head.

### What changed in `pipeline/compare.py` (three layers, cheapest first)
1. **[CODE] Same text** (normalized hash) → `unchanged`.
2. **[CODE] Almost the same words** (word matching ≥ 0.95) → `minor`.
3. **[AI - embeddings] Same meaning?** For everything left, the local model `all-MiniLM-L6-v2` turns each paragraph into 384 numbers and compares meaning:
   - same meaning (≥ 0.90) **and** every part of this year's text has a close partner last year (coverage ≥ 0.88) → `minor` (reuse labels, no LLM)
   - related (≥ 0.70) → `changed` (LLM) · below → `new` (LLM)

**Long paragraphs:** the model reads only ~256 tokens (~1,000 characters), and some paragraphs have 6,000. So each paragraph is cut into chunks of whole sentences (≤ 800 characters). The paragraph's vector is the average of its chunks.

**Coverage, one direction only:** for every chunk of THIS year's paragraph, how close is its best partner last year? The worst chunk decides. A long paragraph with one added sentence keeps a high average, but its new chunk has no partner, so it goes to the LLM. Deleted text does not count: it cannot hide a new risk.

### How the thresholds were chosen (by reading real pairs, Apple + JPMorgan)
- **Rule:** a wrong `minor` hides a new risk (bad); a wrong `changed` costs one free LLM call (cheap). So when unsure, choose `changed`.
- **Coverage 0.88:** between 0.80 and 0.87, real new sentences slipped through as `minor`: Apple's new ERP-system risk (the company's core business software), JPMorgan on higher rates and loan repayment, unemployment and consumer credit. Above 0.88 the added text repeated the same idea.
- **Changed vs new 0.70:** pairs at 0.60–0.64 were different subjects (e.g. a definition of "applicable law" vs risk management). 0.69–0.76 was mixed. Both go to the LLM, so this only decides what we CALL a new risk. To re-check with the Week 4 gold set.

### Result: LLM calls before → after (all 30 companies)
| | Word matching | + Embeddings |
|---|---|---|
| Paragraphs | 2,793 | 2,793 |
| Sent to the LLM | 984 (35%) | **614 (22%)** |

38% fewer LLM calls, and every company went down or stayed the same. Biggest drops: JPMorgan 185 → 88 (its rewording, e.g. "harm to reputation" → "reputational harm", is now seen as the same meaning), UPS 37 → 9, Apple 68 → 47, Alphabet 45 → 26. **Overall, 78% of paragraphs never need the LLM.** (Good material for the technical lesson in LinkedIn post #2.)

Supply chain detail seen while checking: Apple added "Global supply chains can be highly concentrated…" and "supply constraints and rising costs for key components such as advanced semiconductors, memory and storage". Both were correctly sent to the LLM.

### New script: `pipeline/label_all.py`
Labels the new/changed paragraphs of all companies (reuses `classify()`), **saves after every paragraph** to `data/processed/topics/<TICKER>.json`, skips what is already done, and **stops cleanly** when Google's free daily limit is reached (`llm_client.py` now raises its own `LLMQuotaError`, so no other file imports Google's package). Re-run it to continue.

### Session 4c: a less obvious supply chain angle, and a new chart style
- **My doubt:** "Most companies mention supply chain" is obvious, not news. The data agreed: **"supply chain" barely moved (163 → 170 mentions, +4%)**, and the total text grew only 1%.
- **The real story: supply chain risk changed shape** [CODE, plain word counts, 30 companies, previous vs latest 10-K]:

| Theme | Mentions before → after |
|---|---|
| Supply chain | 163 → 170 (flat) |
| Pandemic / COVID | 130 → 109 (−16%) |
| Tariffs | 117 → 152 (+30%) |
| Data centers | 89 → 128 (+44%) |
| Export controls | 59 → 71 (+20%) |
| Critical minerals / rare earths | 1 → 4 companies (new: Intel, Tesla, Goldman Sachs) |
| Memory chips | 2 → 4 companies (new: Apple, Tesla) |

- **Checked by eye:** the matches are real. Apple: memory/storage shortages it "expects to intensify". Intel and Goldman: China's limits on critical minerals / rare earths. Exxon: AI data centers as new energy demand. Caveat: Tesla's "memory" is about AI compute resources, not a chip shortage, so it's borderline for the "memory chips" line.
- **Why count mentions, not companies:** almost all 30 mention COVID and tariffs in both years (28 → 27, 28 → 29), so counting companies hides the change.
- **New style** (`pipeline/chart_supply_shift.py` → `docs/linkedin/images/week2_supply-chain-shift.png`): I found the old style (cream paper, red all-caps label, serif headline) too "AI-template". The new one uses white paper, one font (Segoe UI), gray = before, blue = latest, a faint 0–150 scale, and plain-sentence titles. Chart form: a **dumbbell** (two dots per row joined by a line), the standard form for "before → after per item".
- **Next:** decide whether this is post #2's main image (it fits the AI hardware supply chain focus). If yes, restyle the AI chart the same way once the AI labels are done.
- **Simpler version (same session):** I found the dumbbell chart too technical. The image is now a list anyone can read in 5 seconds: a big arrow + % per theme (blue = more, gray = less or same), the theme name, and a plain explanation ("tariffs: taxes on imported goods"). No axes or scales. Lesson: for a general audience, a big number with plain words beats a chart; keep the detailed chart for the website's Expert view.
- **Look chosen: warm.** I compared three looks made from the same numbers (light, dark, warm) and picked **warm**: cream background, rounder font (Century Gothic), green ▲ for "more", coral ▼ for "less". `chart_supply_shift.py` draws it by default (`DEFAULT_LOOK = "warm"`); the others stay available (`... chart_supply_shift.py dark`). Green/red can read as good/bad news (more tariff talk is not good news), but I chose to **keep green and coral**: they are friendlier, and the words and arrows already say "more" and "less".

### First AI labels for the 30 companies: 360 of 614 done
- `label_all.py` labelled **353 paragraphs tonight**, then Google stopped it: **the free tier allows 500 requests per day for `gemini-3.5-flash-lite`** (the limit resets about 9 hours later). It stopped cleanly and saved everything, as designed. Total now: **360 of 614 (59%)**. 9 companies complete, 21 not yet (JPMorgan 88 and Visa 35 have not started).
- **Not done on purpose:** switching to another Gemini model to get around the limit. Two models = two different "judges" in the same chart, which is bad methodology.
- **Problem seen:** 13 paragraphs got 4–5 topics twice (we allow 1–3), so they count as errors. Each retry also uses a request from the daily 500. They will be retried in the next run. If it happens again, consider a stricter prompt.
- **Hidden waiting:** the run looked slow at times (40 s per paragraph instead of ~5 s). Google was making us wait, but `llm_client.py` printed its "waiting" message without `flush`, so it stayed in a buffer. Now fixed (`flush=True`).

### Week 2 charts and post draft (previews only)
- New `pipeline/chart_week2.py` [CODE]: one image per topic (AI, supply chain), all companies grouped by sector, **two columns** (30 companies + 11 sector headings don't fit in one). Tested with 30 rows using fake numbers. It prints a **WARNING** when companies are not fully labelled. Today's images use partial data: **do not post them**.
- Draft of LinkedIn post #2: `docs/linkedin/week-2-draft.md` (AI answer + my supply chain angle + the embeddings lesson). Numbers in [brackets] wait for the final labels. Not scheduled.

### Concepts (to review in tomorrow's lesson)
- **Embedding / vector:** a text turned into a list of numbers that captures its meaning.
- **Cosine similarity:** how close two vectors point (1 = same meaning). With length-1 vectors it is just a dot product.
- **Chunking:** cutting long text into pieces a model can read whole.
- **Threshold calibration:** choosing a cut-off by reading real borderline examples, with the cost of each mistake in mind.
- **Rate limit vs daily quota:** per-minute limits (wait and retry) vs per-day limits (stop and continue tomorrow).
- **Resumable job:** save after every step, skip what is done. A stopped run loses nothing.

### What comes next (morning)
1. Finish the labels (254 left, fits in one day's 500): `uv run --env-file .env python pipeline/label_all.py`
2. Re-make the charts with no warning: `uv run python pipeline/chart_week2.py`. Fill the [brackets] in `docs/linkedin/week-2-draft.md`.
3. Lesson on tonight's concepts (embeddings, thresholds, resumable jobs).
4. Review and commit (nothing from tonight is committed).

### Session 4c (cont.): AI labels hit the daily limit, AI chart made from word counts
- **[AI] Labels:** 361 of 614 new/changed paragraphs are labelled (18 companies started, Pfizer half done). The re-run stopped at once: Gemini's free tier allows **500 requests per day** for `gemini-3.5-flash-lite`, and it resets about 9 hours later. What is left (253 + 10 to retry) fits in one day. Run `uv run --env-file .env python pipeline/label_all.py` tomorrow; the log goes to `data/processed/label_log.txt` if redirected.
- **10 paragraphs failed validation** ("LLM gave invalid answers twice"). The real reason is only printed in the run's output, not saved. `label_all.py` retries them automatically. Possible cause to check: long paragraphs getting more than 3 topics.
- **New image `pipeline/chart_ai_spread.py` → `docs/linkedin/images/week2_ai-spread.png`** (warm look, no LLM needed): "AI is now a risk for oil, power and burger companies". NextEra (electricity) 1 → 11, McDonald's 2 → 7, Chevron 0 → 6, UPS 1 → 5, ExxonMobil 0 → 4. Companies are picked by a rule, not by hand: outside tech/media, at most 2 mentions last year, at least 4 now. Checked by eye: all are real AI risks (Chevron and UPS use AI in operations, McDonald's names AI tools and deepfakes, NextEra names AI productivity plans).
- **Counting fix:** "artificial intelligence (AI)" was counted twice in `batch.py` (once per spelling). Counted once, it's **23 of 30** companies mentioning AI more, not 24 (UnitedHealth's "increase" was only the double count). Total AI mentions: 420 → 642 (+53%). Use 23 in post #2.
- **Next:** finish the labels tomorrow; write post #2 with the two images (AI spread + supply chain shift).
- **Idea kept for later (my choice):** the per-company supply chain chart (`chart_week2.py supply-chain`): for each of the 30 companies, by sector, how many new/rewritten paragraphs the AI labelled "supply chain". I like the **idea**, not the old red look. After the labels are finished: redraw it in the warm look, and use it only if the data shows a surprise (e.g. one sector rewrote a lot, another nothing). Otherwise it's the "obvious" story I wanted to avoid.

### Session 5: all AI labels done, supply chain by sector
- **[AI] Labels finished: 614 of 614** new/changed paragraphs (243 in the main run, then 10 retried). Total today: 263 requests out of the 500 a day.
- **The "too many topics" fix (my choice: stricter prompt).** 10 paragraphs kept getting 4–6 topics (we allow 1–3). Changing the main prompt would mean two "judges" in one dataset, so `classify.py` now adds the stricter sentence **only on the retry, and only when there were too many topics** ("choose ONLY the 3 it is MOST about"). Normal paragraphs keep the exact same prompt. Tested first with a fake LLM (no requests used). Result: **all 10 fixed** on the retry.
  - Seen: two of the 10 passed on the *first* try this time. The same question can get a different answer (LLMs are not fully repeatable).
  - Seen: for one JPMorgan paragraph the retry picked `tariffs-trade`, which was not in its first list. "Pick the 3 most important" is a new judgement, not just cutting the list.
- **False warning fixed in `chart_week2.py`:** Apple repeats one sentence word for word (positions 52 and 85). Labels are stored per unique text (hash), so it has 46 entries for 47 paragraphs. The completeness check now counts unique texts.
- **Supply chain paragraphs per sector** (share of each sector's new/rewritten paragraphs the AI labelled supply chain): Technology 36/146 (25%), Consumer 16/61 (26%), Industrials 7/28 (25%), Consumer staples 9/47 (19%), Real estate 5/31 (16%), Communication 7/90 (8%), Financials 7/140 (5%), Health care 2/47 (4%). Total 91 of 613; **19 of 30 companies** have at least one.
  - Top companies by share: Boeing 39%, Nike 38%, Intel 35%. Meta, Netflix, Goldman Sachs, J&J, UnitedHealth, Chevron, UPS: none.
  - Checked by eye: health care's low number is real. Pfizer's "supply" words are passing mentions, and its tariff paragraphs went to `tariffs-trade`, as they should.
  - Caveat: a company with very few rewritten paragraphs (IBM, Caterpillar, Linde: 1 each) can't show anything. "None" means "didn't rewrite supply chain text", not "no supply chain risk".
- **Sector chart redrawn (my choice): `pipeline/chart_supply_sectors.py` → `docs/linkedin/images/week2_supply-chain-sectors.png`** (warm look, reuses `LOOKS` from `chart_supply_shift.py` and `counts_for()` from `chart_week2.py`). One row per sector, sorted: big share (%) + each company's supply chain count. Green = above the 30-company average (15%). Energy, Utilities and Materials are shown as one row ("Energy, power & materials", 2 of 23), because alone "Materials 0%" is 0 of 1 paragraph.
  - Headline: "Chip, shoe and plane makers rewrote their supply chain risks. Banks and drug makers barely did."
  - **Correction:** I first thought health care's rewrites were about tariffs. The data says only 4 of 47. The real twist: **banks and drug makers rewrote mostly about laws and rules: 98 of their 187 rewritten paragraphs** (health care 24/47, financials 74/140). Lesson: check a "story" with a count before writing it on an image.
- **Next:** choose the images for post #2 (AI spread, supply chain shift, and this sector chart); fill the [brackets] in `docs/linkedin/week-2-draft.md`; commit today's work.

### Session 5b: the database (Week 3 starts)
- **Lessons:** `docs/lessons/04-databases-sql.md` (tables, primary/foreign keys, JOIN, GROUP BY: practised in SQLite) and `docs/lessons/05-loading-data-safely.md` (connections, parameters vs SQL injection, commit/rollback, upsert + RETURNING).
- **My design decision:** topics go in their own table, one row per paragraph–topic pair (option C, "many-to-many"), because the WHERE stays simple and there is no fixed limit of topics.
- **[EXTERNAL] Supabase** project created (free plan, region **EU West / Ireland**, not East US as first suggested: fine, choose Vercel's Dublin region later). Connection via the **session pooler** (works without IPv6). `DATABASE_URL` lives only in `.env`; `.env.example` documents it.
- **`pipeline/sql/schema.sql`**: 6 tables (companies, filings, paragraphs, paragraph_diff, topics, paragraph_topics) with rules (one 10-K per company per year, unique positions, allowed statuses only, labels only with real topics). **RLS on**, "anyone can read" only: the public key can read but never change data. Run once in the SQL Editor. Changes from the plan: no `confidence` (Gemini gives none), `model` added, topic slug as key; embeddings, stats tables, monthly reports and pipeline runs postponed.
- **Errors met:** `relation "companies" already exists` (42P07) = the script had already run once; the second run changed nothing because a multi-command run is one transaction. `failed to resolve host 'postgres.xxxx'` = the connection line had the example `xxxx` and no `@`, so Python read the user name as the server. Fixed by copying Supabase's own line.
- **New package:** `psycopg[binary]` 3.3.9 (Postgres connector, free).
- **`pipeline/load_db.py`** [CODE]: loads the JSON files with upserts, one transaction per company, batched (`executemany`) because each round trip to Ireland is slow. Tested on Nike first, then **re-ran Nike: same counts, no duplicates**. All 30 loaded: 30 companies, 60 filings, **5,555 paragraphs, 2,947 comparison rows**, 18 topics, 1,236 labels.
- **Proof:** one SQL query re-creates the sector chart: 91 supply chain paragraphs, same per sector. Only difference: Technology has 147 rewritten paragraphs, not 146, because Apple's repeated sentence is now 2 rows (one per paragraph), not 1 text.
- **Next:** label the 2,179 unchanged/minor paragraphs (about 5 days of free quota) so the Topics page can show "% of companies"; then start the Next.js website in `web/`.

## 2026-11-15 · Sprint 1, Week 3 · Session 6: all-paragraph labels started, website created

### Labels for every paragraph [CODE + AI]
- **Why:** the Topics page will say "X% of companies disclose this risk". That needs topics for *every* paragraph of the latest 10-K, not only the 614 new/changed ones. Left: 1,340 unchanged + 839 minor = **2,179** (last year's paragraphs were never labelled, so there is nothing to copy).
- **Mini-lesson: command-line options.** `sys.argv` = the words typed after the script name. An option ("flag") starts with `--` by convention. `"--all" in words` gives True/False.
- **I wrote the two key lines myself** in `label_all.py`: `statuses = (...) if all_mode else SEND_TO_LLM` (one-line if/else) and the `tickers` list comprehension that skips options.
- **My prediction was right:** without the filter, `--all` would become a fake company `"--ALL"`, which gets skipped, and the `or list(COMPANIES)` fallback never runs. Result: the script does **nothing**, with no error. Silent bugs are the worst kind.
- `removed` is never labelled: it only exists in LAST year's 10-K.
- Same prompt and same model as the first 614 labels: one "judge" for the whole chart.
- Tested for free first (`--all FAKE`, and `KO` without `--all` → 0 calls). Then the real run: **205 labelled today, 0 errors**, stopped cleanly at the 500/day limit. About 1,974 left (~4 days).

### Website created [CODE]
- **Mini-lesson:** HTML, React components (data in → piece of page out), Next.js (framework; one file = one page), TypeScript types (caught `aiMentions: "seven"` before running), npm = Node's `uv`, `node_modules` never committed.
- **Installed (with my OK):** `create-next-app` → Next.js 16.4.6, React 19.3, TypeScript, Tailwind, ESLint. `web/node_modules` is **462 MB** (estimate was 300–400).
- `npm audit`: 7 "moderate" warnings, all in `minimatch` inside the ESLint tools (only run on my laptop, not shipped to visitors). Left as they are for now.
- **My decision: the name lives in `web/site.config.json`.** Next.js does not read files outside `web/` (unless told to watch the whole project, including the big `data/` folder). The website imports the JSON directly; `pipeline/config.py` reads the same file. One place, two languages.
- Home page placeholder shows the name and tagline from that file. Checked: Python prints "Risk Thermometer", TypeScript and ESLint have no errors, browser tab title = the name.
- Start it locally: `npm --prefix web run dev`, then open http://localhost:3000

### Concepts
- **Command-line argument / option**, **conditional expression** (`A if cond else B`), **list comprehension with a filter**.
- **Component**, **framework**, **type**, **package / lockfile** (`package-lock.json` = the exact versions, like `uv.lock`).

### What comes next
1. Each day: `uv run --env-file .env python pipeline/label_all.py --all` until nothing is left, then `uv run --env-file .env python pipeline/load_db.py`.
2. Website: connect to Supabase with the public read-only key (needs the `@supabase/supabase-js` package: ask first) and show real data on a first **Company** page.
3. Then the **Topics** page, Vercel deploy, and LinkedIn post #3.

### Session 6b: the website reads Supabase, first Company page
- **Mini-lesson:** Server Components (the query runs on the server, only HTML reaches the visitor), two keys and **least privilege** (`DATABASE_URL` can write and stays in Python; the **publishable key** can only read, because of RLS), `async`/`await`, caching (`"use cache"` + `cacheLife("hours")`).
- **Installed (with my OK):** `@supabase/supabase-js` 2.119. Keys in `web/.env.local` (never committed); `web/.env.example` documents them. I pasted the key into the file myself, not into the chat.
- **RLS tested from outside** with the publishable key: read works; insert refused ("violates row-level security policy"); delete gives no error but removes **0 rows** (RLS hides the rows from it).
- **Code:** `web/lib/supabase.ts` (the one connection), `web/lib/data.ts` (every query in one place, with types), home page = the 30 companies by sector, `web/app/company/[ticker]/page.tsx` = one page per company: a plain-language takeaway, the top 5 topics in new/rewritten text, then New / Rewritten (last year vs this year, side by side) / Removed. Paragraphs start closed (`<details>`).
- **Checked:** Apple's numbers match the JSON exactly (18 new, 21 rewritten, 31 minor + 21 unchanged = 52 the same, 4 removed; the "47 to the LLM" also counted 8 headings). `npm run build` made 35 pages; Apple's page loads in 0.06 s. Works at phone width.
- **Errors met:**
  - TypeScript: `Property 'text' does not exist on type '{ text: any; }[]'`. Without our table types, supabase-js guesses every linked row is a **list**; a comparison row's old paragraph is really **one** object. Fixed with a small `one()` helper that accepts both.
  - Next.js tip "URL data accessed outside of `<Suspense>`": the page waited for `AAPL` from the address before showing anything. Fixed: the frame shows at once, the company part streams in (`<Suspense fallback="Loading…">`).
  - `/company/ZZZZ` answers 200, not 404 (a "soft 404": with streaming, "200 OK" is sent before the page knows ZZZZ doesn't exist). `dynamicParams = false` is not allowed with Cache Components. Accepted: visitors see "This page could not be found" and the page has `noindex`, so search engines skip it.
- **Data bug found by looking at the page:** Nike's "new" paragraphs start with `2026 FORM 10-K   15 attacks…`: page footers glued into the text, paragraphs cut at page breaks. Search of all 30: **Nike 13, Pfizer 5** paragraphs (Pfizer: `Pfizer Inc.  2025 Form 10-K  25`). Not fixed yet.

### Concepts
- **Server vs browser code**, **least privilege**, **streaming / Suspense**, **soft 404**, **prerendering** (pages built ahead of time).

### What comes next
1. Fix the page-footer bug in `paragraphs.py` for Nike and Pfizer, re-run their comparison and labels, reload the database.
2. Each day: `uv run --env-file .env python pipeline/label_all.py --all`, then `load_db.py`.
3. Topics page; deploy on Vercel (needs an account: ask first); LinkedIn post #3.

### Session 6c: page-footer bug fixed (Nike, Pfizer, Boeing), plus two hidden bugs
- **The bug:** Nike writes its page footer as `2026 FORM 10-K   15` and Pfizer as `Pfizer Inc.  2025 Form 10-K  16`. Our `FOOTER` rule only knew Apple's style with `|` bars. The surviving footer then (a) was glued to the second half of a sentence cut by the page break (re-join rule: "no full stop + next starts lowercase"), giving paragraphs like `2026 FORM 10-K 15 attacks, natural…`, or (b) looked like a heading (short, no full stop) and became the **category** of the paragraphs below it.
- **Fix 1 (`paragraphs.py`):** `FOOTER_PLAIN`. The WHOLE block must be the footer, so a sentence that mentions "our 2025 Form 10-K" is kept. New tests for both styles.
- **Fix 2:** a continuation can also start with `(`: Nike `("Information Technology Systems"), may not be…`, Boeing `(including with Society of Professional Engineering Employees…)`. Only after a long block (≥ 100 characters), so a short heading followed by "(a) …" stays a heading (tested).
- **How I checked nothing else broke:** split all 60 filings with the old and the new code, and compared. Fix 1 changed only Nike and Pfizer; fix 2 only Nike and Boeing. Goldman Sachs also has footers, but they were already removed (identical output).
- **Effect:** Nike new 7 → **0**, changed 19 → 11, removed 7 → 1 (its "new risks" were page-break fragments). Pfizer new 9 → 5, changed 21 → 18. Database 5,555 → 5,529 paragraphs.
- **Hidden bug A, `load_db.py`:** paragraphs are matched by POSITION. After a fix, a position can hold different text but KEEP its old labels (`on conflict do nothing`), and positions past the new end stay behind. Never seen before, because we only reloaded identical data. Fix: a clean slate per company (delete its labels, comparison rows and paragraphs, then insert), inside the same transaction. Checked from outside: Nike 116/116, Pfizer 72/75 paragraphs, 0 footers, 0 footer categories.
- **Hidden bug B, `chart_week2.counts_for()` (caused by today's `--all` run):** it counted EVERY label in a company's file. That was correct when the file held only new/changed labels; now it also holds unchanged/minor labels and old labels of deleted fragments. Technology jumped from 36/146 to 81/359. Fix: `current_labels()` starts from the current comparison, not from the file. Technology back to exactly 36/146.
- **Post #2 is affected:** image 3 (sectors): Consumer 26% → 17%, Nike 10/26 → 2/11. Images 1 and 2 (word counts) came out identical. Warning added at the top of `docs/linkedin/week-2-draft.md`. **Do not post image 3** until the last 5 labels (Pfizer 4, Boeing 1) are done tomorrow.
- **Cache lesson:** after reloading the database, the website still showed Nike's OLD page: `"use cache"` kept the answer for up to an hour. In production that's acceptable (≤ 1 hour, and every deploy starts fresh). Locally: restart the dev server.
- Small fix: "1 new risk paragraphs" → "1 new risk paragraph".

### What comes next
1. Tomorrow: `uv run --env-file .env python pipeline/label_all.py --all`, then `load_db.py`, then `chart_supply_sectors.py` (no WARNING) and rewrite post #2's image 3 / headline.
2. Topics page; Vercel deploy (needs an account: ask first); LinkedIn post #3.

## 2026-11-16

### Session 7: daily labels (the run started too early)
- **Ran** `label_all.py --all` at 00:25 UTC. It stopped almost at once with `429 RESOURCE_EXHAUSTED` (free daily limit): only **4 labels** (Intel), **0 errors**.
- **Why:** Google's free daily quota resets at **midnight Pacific time = 08:00 UTC** (08:00 in Ireland in winter, 09:00 in summer), not at our midnight. Yesterday's run (ended 17:40 UTC) had used the "Google day" of 15 Nov, and at 00:25 UTC it was still 15 Nov in California. Both error messages said "retry in 7h33m", which points exactly to 08:00 UTC. Lesson: start the daily run **after 08:00 Irish time (09:00 in summer)**.
- **Order problem found:** the script goes company by company in a fixed order. About **1,969 paragraphs are still missing**; 500 a day reaches only about Tesla (#11). Pfizer is #18 and Boeing #25, so `--all` alone would reach them only in 2–4 days. Better: first `label_all.py PFE BA` (only new/changed, about 4 requests), then `--all`. Tried it today: 1 Pfizer label before the same limit.
- **Small bug seen (not fixed):** when the limit stops the run in the middle of a company, the labels already saved for that company are not added to "Labelled in this run" (it printed 0 although 4 and 1 were saved).
- **Still missing for post #2 image 3:** Pfizer 3, Boeing 1. `load_db.py` reloaded all 30 companies (OK). `chart_supply_sectors.py` still shows the WARNING, so the committed image was restored. Provisional numbers unchanged except Health care 1 of 37 (was 1 of 36): Technology 25%, Industrials 23%, Consumer 17%, all 30 companies 14% (81 of 586).

### Concepts
- **Quota windows** follow the provider's clock (Pacific time here), not ours. A 429 error tells you when to retry: read it.
- **Run order matters** when you have a daily budget: put the most urgent work first.

### What comes next
1. After 08:00 Irish time: `uv run --env-file .env python pipeline/label_all.py PFE BA`, then `label_all.py --all`, then `load_db.py`, then `chart_supply_sectors.py` (no WARNING) and update post #2's image 3 note.
2. Maybe: fix the "Labelled in this run" count when the limit stops a company halfway.

### Session 8: design brief and two previews [CODE]
- **Why now:** the Topics page comes next and post #3 shows the live site. Deciding the look first avoids building pages twice.
- **My decisions:** the "thermometer" is a cold-to-hot **colour scale** (not a drawn thermometer), takeaway sentence first on every page, supply chain = featured topic.
- **v1** (`docs/design/previews/design-preview.html`): calm newspaper look. I liked it but found it boring. Lesson: cream paper + serif headline + orange-brown accent is a "default" look that many AI-generated sites share.
- **v2** (`docs/design/previews/design-preview-v2.html`), **chosen**: a grid of 30 squares (one per company) that light up for the selected topic ("22 of 30 companies mention supply chain risks"), thermometer bars with a bulb, bold *Bricolage Grotesque* headlines, *Public Sans* text (the US government's typeface), blue-to-crimson heat scale.
- The brief lives in `docs/design/brief.md`.

### Concepts
- **Design token / CSS variable:** a named value (`--heat-4: #ec5f2b`) defined once and reused everywhere. Change it in one place, every page changes.
- **Colour is never alone:** always show the number or word too (colour blindness). Blue-to-red is safer than green-to-red.
- **One memorable thing per page**, everything else quiet.

### What comes next
1. I send websites I like → update `docs/design/brief.md`.
2. Lesson on CSS variables, then put the colours and fonts into `web/app/globals.css`.
3. Daily labels after 08:00 Irish time: `label_all.py PFE BA`, then `--all`, then `load_db.py`.

### Session 9: the 30-company grid on a real Topics page [CODE]
- **Moodboard → decisions:** `docs/design/brief.md` section 8b says, for each moodboard idea, take / skip / open. Taken: big type and space, data as the hero, movement with a purpose, one meaningful accent (our heat scale). Skipped: green/red price colours (we show risk, not prices, and it breaks the colour-blind rule). **Open: dark mode** as the main look or later.
- **New files:** `web/lib/heat.ts` (heat band limits in ONE place), `web/components/CompanyGrid.tsx` (the grid, a Client Component), `web/app/topics/page.tsx` (the page, a Server Component), `getTopicGrid()` in `web/lib/data.ts`. Home links to `/topics`.
- **How "mentions" is counted:** a company mentions a topic if at least one body paragraph of its LATEST 10-K has that label. The database sends at most 1,000 rows per answer, so the query asks page by page (`.range`).
- **Honesty note on the page:** only part of the paragraphs have labels yet (1,057 of 2,113 at the time of writing, still growing with the daily `--all` runs), so every count is a minimum. The page shows this and the note disappears when labelling is complete.
- **Bug caught while checking:** the website counted labelled headings too, but the total counted only body paragraphs (809 vs 697). Fixed: both count body paragraphs only. The internal "other" topic is no longer sent to the browser.
- **My own mistake (Claude):** a test command started with `cat > file` with no input, so it waited for the keyboard forever. Lesson: a command that reads input with nothing to read just hangs.
- **Checked:** `/topics` answers 200, Supply chain starts selected, `tsc` and ESLint pass. Not checked by eye in the browser pane: another session's dev server owned port 3000.
- **Decision (owner):** light is the main look now, dark mode later (`docs/design/brief.md` 8b). Removed the starter dark-background block from `globals.css`, so dark-mode computers no longer get a half-dark page.
- **After looking at the real page (3 fixes):** (1) 17 topic buttons pushed the grid a whole screen down on a phone: now Supply chain + the 6 most mentioned, the rest behind "More topics" (the selected topic always stays visible). (2) Companies were in sector order, which looks random when sectors are not shown: now A to Z by ticker. (3) The note showed an exact count that the 1-hour cache made old: now "at least 1,000", rounded DOWN, so it stays true.

### Concepts
- **Client vs Server Component:** the server fetches the data; only the clickable grid runs in the browser (`"use client"`, `useState`).
- **Pagination:** asking for a big result in pages of 1,000 rows.
- **`aria-pressed` / `aria-live`:** tell screen-reader users which button is on and read the new sentence aloud.

### What comes next
1. Look at http://localhost:3000/topics yourself (click topics, try phone width).
2. Thermometer bars (ranking of all topics) under the grid.
3. Vercel deploy (needs an account: ask first), LinkedIn post #3.

### Session 10: thermometer bars on the Risks page [CODE]
- **Why:** the Risks page (`/topics`) showed the same grid as Home. Now each page has its own job: Home = *which companies* mention a risk (grid), Risks = *which risks are hottest* (ranking).
- **New:** `web/components/ThermometerBars.tsx`: one thermometer per topic (bulb + tube), hottest first, ties A to Z. Length = share of companies, colour = heat step from `lib/heat.ts`, plus the count and heat word (colour is never alone). The bars fill once when scrolled into view (`whileInView`), off for reduced motion.
- **Risks page:** the takeaway sentence is computed from the data ("The most mentioned risk is Artificial intelligence: 27 of 30 companies. That is very hot."), then the bars, then the progress note. No new database query: it reuses `getTopicGrid()`.
- **Checked:** `tsc` and ESLint pass; looked at it in the browser pane at desktop and phone width (no sideways scroll, no console errors). Widened the name column so long names stay on one line.
- **Seen:** 5 topics are already "very hot" and only 3 are "warm", even with labelling unfinished. The band limits in `lib/heat.ts` may need to change once all paragraphs are labelled (open question in `docs/design/brief.md`).

### Concepts
- **`Object.entries` → `map` → `sort`:** turn an object into a list, reshape each item, order the list (`b.n - a.n` = biggest first).
- **A bar is just a CSS width in %**: `width: 77%`. The animation uses `scaleX` from 0 to 1 with `origin-left`, so it grows from the bulb.

### What comes next
1. Topic detail panel: click a bar → what the risk means (the `description` in the topics table), who mentions it, 2–3 real 10-K paragraphs.
2. Daily labels after 08:00 Irish time, then `load_db.py`.

### Session 10b: topic detail panel on the Risks page [CODE]
- **What:** click a thermometer bar → a panel with *What it is*, *Why it matters*, *Who mentions it* (ticker chips, linked to company pages) and *In their own words* (up to 3 real 10-K paragraphs, each from a different company, with fiscal year, "New this year" and a link to the SEC filing). Wide screens: the panel sits on the right and stays visible while scrolling (`sticky`). Phones: it opens under the bar you clicked. Supply chain is open first.
- **New query:** `getTopicExamples()` in `web/lib/data.ts`. How it picks quotes: readable length first (250–900 characters), then fresh (new this year, then rewritten), then a fixed order so the page never shuffles. The "find each company's latest 10-K" step moved into a helper, `latestFilings()`, now shared with `getTopicGrid()`.
- **New text file:** `web/lib/topic-explainers.ts`, plain-English text per topic. The `description` in the database is written for the AI model ("Not currency (-> financial)"), not for readers. **Draft by Claude: owner to review the wording.**
- **Bugs caught while checking:** (1) with the panel on the right, the bars were squeezed to a few pixels → in that column the bars use the phone layout (full width under the name). (2) Some filings start a paragraph with a bullet "▪" → removed when shown as a quote.
- **Checked:** `tsc` + ESLint pass; page answers 200; clicked "Tariffs and trade" in the browser pane (quotes from Nvidia, Intel, Johnson & Johnson); phone width, no sideways scroll. The console showed errors from the other session's hot reload while files were half-edited, not from the finished code.

### Concepts
- **`Promise.all`:** ask two questions at the same time instead of waiting for the first answer.
- **Choosing examples with a score:** turn "what makes a good quote" into numbers (lower = better), then sort.
- **`sticky`:** an element that scrolls normally until it reaches the top, then stays there.
- **`aria-expanded` / `aria-controls`:** tell screen-reader users that a button opens a panel, and which one.

### What comes next
1. Owner reviews the 17 explainer texts in `web/lib/topic-explainers.ts`.
2. Look again at the heat band limits: 5 topics are "very hot" and none is "cool" or "cold".
3. Vercel deploy (needs an account: ask first), LinkedIn post #3.

### Session 10c: what the heat measures (decision) [CODE]
- **Problem found by measuring:** with heat = "share of companies that mention a risk", all 17 topics were 37–90% (5 very hot, 9 hot, 3 warm, none cool or cold). It would only get worse: only 29% of unchanged paragraphs are labelled yet, and once they are, most topics reach 26–30 of 30. A **ceiling effect**: a 10-K lists almost every risk, so "mentions it" is close to 100% for nearly everything.
- **Measured alternative:** companies that ADDED a new paragraph about the topic this year: 0 to 20 of 30 (0–67%), all five steps with the SAME band limits. Already 90% labelled (new paragraphs went first). Top: laws/lawsuits 20, money and markets 17, AI 16 (45 paragraphs). Pandemics 0.
- **My decision:** heat = "added new text this year". "Mentioned by N of 30" stays as a plain grey number.
- **Changed everywhere the colour appears:** `added` in `getTopicGrid()` and `topicHeat()` in `lib/heat.ts` (one place); Risks page bars, ranking, takeaway and panel (coloured chips = added new text); Home grid (white dot = added new text; "All risks" = topics each company added new text about); company page tiles ("new at 30% of companies"); Home wording; `docs/design/brief.md` section 3.
- **Honesty note on the Risks page:** small sample (25 of 30 companies added any new paragraph), so one company can move a topic one step.
- **Checked:** `tsc` + ESLint; numbers on the page match the scratch script; Home, Risks and a company page in the browser pane. A "hydration mismatch" error appeared once: the server's HTML had the old wording and the browser had my new code because I edited while the page was open. A fresh load fixed it.
- **Seen, not yet explained:** Apple added new text on 13 of 17 topics. Maybe it reorganised its risk section, so moved text counts as "new". Worth checking on the Apple page.

### Concepts
- **Ceiling effect:** when almost everyone scores near the maximum, the measure can no longer tell them apart.
- **Measure before deciding:** a small read-only script answered "what would each option look like?" with real numbers.
- **Hydration:** the server sends ready HTML, then React in the browser takes it over; if the two texts differ, React complains and redraws.

### What comes next
1. Check Apple's "new" paragraphs (real new risks, or reorganised text?).
2. Owner reviews the 17 explainer texts in `web/lib/topic-explainers.ts`.
3. Vercel deploy (needs an account: ask first), LinkedIn post #3 ("which risks companies ADDED this year").

### Session 11: 3D ring preview (kept for later) + Supply chain page, step 1 [CODE]
- **3D ring preview:** `docs/design/previews/design-preview-ring.html`, a drag-to-spin ring of the 17 risk cards (inertia, spring stop, reflection, ghost cursor). **My verdict:** it looks very good, but it shows one risk at a time, and an overview works best when you see the whole picture. Kept as a design for later (`docs/design/brief.md`, section 8d). Checked at 1280 px only.
- **Feature ideas compared** (delta, stress test, portfolio heatmap, $/EPS impact, alerts, radar): the year-over-year delta is already built and is what makes the site different. Stress tests and $/EPS impact would show invented numbers, so not built. Portfolio heatmap after the S&P 500 scale-up, alerts after the nightly automation.
- **New page `/topics/supply-chain`** (`web/app/topics/supply-chain/page.tsx`): takeaway built from the numbers ("23 of 30 companies mention supply chain risks, but only 9 wrote something new about them this year"), what it is / why it matters, and **all 30 companies by sector** in three looks: added new text (heat colour), mentions it (outline), does not mention it (dashed). Sectors with the most new text come first. Reuses `getTopicGrid()`: no new query.
- **Link:** the Supply chain panel on the Risks page now has "Open the full supply chain page →".
- **Checked:** `tsc` + ESLint pass; page at 1280 px and 375 px, no sideways scroll, no console errors. Fixed: the dashed "does not mention" tiles were almost invisible.

### Concepts
- **File-based routing:** in Next.js the folder path is the web address. `app/topics/supply-chain/page.tsx` → `/topics/supply-chain`. We proved it with a 3-line "Hello" page first.
- **Reusing cached data:** the new page calls the same `getTopicGrid()` as Home and Risks, so Next.js answers from its cache.
- **Ranking with a number:** `rank()` turns "added / mentions / no" into 2 / 1 / 0, so one sort puts the companies in the right order.

### What comes next
1. ~~Step 2: "How the worry changed" chart~~ (done, session 11b).
2. Step 3: more real quotes, grouped by theme.
3. Vercel deploy (needs an account: ask first).

### Session 11b: Supply chain page, step 2: "How the worry changed" [CODE]
- **Lesson first:** regular expressions, run in Node: `tariffs?` (optional s), `data cent(?:er|re)s?` (US or UK spelling), `pandemic|COVID` (OR), flags `g` (all matches) and `i` (ignore case). Surprise in the demo: `/tariff/` also matches inside "Tariffs", because a pattern finds text anywhere, not whole words.
- **Measured before building:** a read-only scratch script counted the same patterns from Supabase. Same numbers as Week 2 (data centers 89 → 128, tariffs 117 → 152, export controls 59 → 71, "supply chain" 163 → 170). Only COVID differs a little (128 → 107 instead of 130 → 109), probably mentions in headings that are not stored as paragraphs.
- **New:** `web/lib/supply-themes.ts` (the patterns, one place, same as `pipeline/chart_supply_shift.py`), `getSupplyShift()` in `web/lib/data.ts` (all paragraph texts of each company's two latest 10-Ks, counted per year; only companies with both years), `web/components/ShiftChart.tsx` (dumbbell chart: hollow grey dot = last year, solid dot = this year; change in arrows + words, not colour; biggest rise first).
- **Second takeaway, built from the numbers:** "The words “supply chain” barely moved (+4%), but what companies worry about inside it did: data centers +44%, tariffs +30% and export controls +20%, while COVID / pandemic fell 16%."
- **Bug caught:** on phones the name and the % swapped sides, because grid items without a fixed cell fill the first free cell. Fixed by giving each part its cell (`col-start` / `row-start`).
- **Checked:** `tsc` + ESLint; 1280 px and 390 px, no sideways scroll, no console errors.

### Concepts
- **Regular expression:** a small pattern language for finding text. Counting matches = `(text.match(re) ?? []).length`.
- **Dumbbell chart:** two dots per row joined by a line, the clearest form for "before → after" per item.
- **Fair comparison:** count only companies that have BOTH years, or a missing year looks like a drop.

### What comes next
1. Step 3: more real quotes, grouped by theme (a data center quote, a tariff quote...).
2. Vercel deploy (needs an account: ask first). LinkedIn post idea: "supply chain talk is flat, but the worry moved".

### Session 12: plan to scale to the S&P 500 + first steps (built by Claude while I was away) [CODE] [AI] [EXTERNAL]
- **Plan:** `docs/decisions/004-scale-to-sp500.md` (proposed). Measured: database 21 MB of 500 MB (our data ~0.35 MB per company for 2 years), ~93 paragraphs per company per year, 21% need the LLM. Estimates for 500 companies: ~210 MB (fits), but labelling everything one paragraph per request = ~90 days of free quota, and the website's current queries would download ~150 MB per refresh. Path: 30 → 100 → fix the website queries → 500.
- **[CODE] `pipeline/companies.csv`:** the company list is now a table file (100 lines: core30, ai-hardware, large). `COMPANIES` still means only the 30 live ones, so nothing else changed. `batch.py --group ai-hardware` runs one group.
- **[CODE] `pipeline/health.py`:** flags companies whose data looks wrong (too short, not split into paragraphs, years not next to each other, too much "new"). All 30 pass; Dow is flagged.
- **[AI] Batch labelling:** `classify_many()` sends 10 paragraphs in one request; answers are matched back by id. First test (`eval/batch_test.py`): main topic kept in 90%, exact same topics in 60%, fewer secondary topics (1.8 vs 2.0 per paragraph). Not decided: the baseline run ("single", how much the model disagrees with itself) was stopped by the daily limit.
- **[CODE] `llm_client` fix:** a 429 that names the DAILY limit now stops at once. Before, it retried 4 times, and retries probably use up requests too.
- **[EXTERNAL] Stage 1 downloads:** the 70 new companies were downloaded and compared on the laptop only (not in Supabase): 70 of 70 ok in ~70 minutes, 7,668 paragraphs, 23% new or changed. Health check: 97 of 101 healthy; Wells Fargo keeps its risks in a separate exhibit (needs new code), Eaton and Union Pacific need a look. Details in decision 004.

### Concepts
- **CSV file:** a plain table, one line per row, values separated by commas. `csv.DictReader` turns each line into a dict.
- **Batching requests:** a free tier that counts requests (not words) rewards packing several items into one request, if the quality stays the same. Always measure that first.
- **Baseline:** to judge a new method, first measure how much the OLD method disagrees with itself. An LLM asked twice does not always answer the same.
- **Health check / sanity check:** simple rules that catch broken data automatically, so a person only looks at the flagged cases.

### What comes next
1. After 08:00 Irish time: `uv run --env-file .env python eval/batch_test.py` (~57 requests) to finish the batch test, then decide batch vs single (rule in decision 004).
2. Look at the companies flagged by `uv run python pipeline/health.py` (WFC, ETN, UNP), then decide whether to load the 100 companies into Supabase (`load_db.py --group` does not exist yet; pass tickers).
3. Answer the 4 questions in decision 004.
4. Read `docs/operations/security-review-2026-11-17.md` (no serious problems; fix A = remove unused write grants, 5 minutes) and `docs/research/ideas-value-2026-11-17.md` (top 5 ideas: search by meaning, My companies, AI hardware page, Methodology with accuracy, share cards). Pick what to do.

### Session 12b: English / Español switch on the website (built by Claude while I was away) [CODE]
- **What:** a switch "EN | ES" in the header. English keeps its addresses (`/topics`); Spanish (Latin America) is under `/es` (`/es/topics`). The switch keeps you on the same page. The 10-K quotes stay in English (the companies' own words), with a short note in Spanish saying so.
- **How (Next.js guide "Internationalization"):** all pages moved into `web/app/[lang]/`. `web/proxy.ts` (runs before each request) sends `/topics` to the English version without changing the address ("rewrite"). All text is in `web/lib/i18n.tsx`: one `en` object and one `es` object; TypeScript checks that Spanish has exactly the same pieces, so a missing translation is an error before the site is built. Topic and sector names come from the database in English and are translated by their slug. Spanish explainers are in `web/lib/topic-explainers.ts`.
- **Error met and fixed: "Hydration failed".** The server builds the HTML, then the browser re-runs the interactive parts and must get the same result. The interactive parts read the language from the address, and on the server that gave "en" while the browser gave "es". Fix: the server page passes `lang` to them as a prop.
- **Checked:** `tsc` + ESLint clean; `next build` builds all 75 pages (both languages); Spanish and English pages read back (English unchanged).
- **Not touched:** the Step 3 session's uncommitted files (`lib/data.ts`, `lib/supply-themes.ts`, `components/ThemeQuotes.tsx`). Its supply chain page moved to `web/app/[lang]/topics/supply-chain/page.tsx`.
- **To review:** the Spanish wording in `web/lib/i18n.tsx` (draft by Claude), and the page titles now read "Risks | Risk Thermometer".

### Concepts
- **Internationalization (i18n):** making a site work in several languages. "i18n" = i, 18 letters, n.
- **Rewrite vs redirect:** a rewrite shows another page at the same address; a redirect sends the browser to a new address.
- **Hydration:** the browser "waking up" the server's HTML so it reacts to clicks. Server and browser must draw the same thing.

### Session 13: Supply chain page, step 3: "In their own words" [CODE]
- **Lesson first (run in Node):** (1) a pattern with the `g` flag remembers where its last match ended (`lastIndex`), so `.test()` on the next text can wrongly say `false`; the fix is a copy of the pattern without `g`. (2) `split()` with a capture group `( )` keeps the matched words in the list: text, match, text, match... so the matches are always at odd positions, which is how the highlight works.
- **What:** under the "How the worry changed" chart, two real 10-K paragraphs per theme (data centers, tariffs, export controls), each from a different company, with the counted words highlighted. `getSupplyQuotes()` in `web/lib/data.ts` picks them (readable length first, then new > rewritten > same; when equal, the company used less wins, so Nvidia does not fill the whole section). `web/components/ThemeQuotes.tsx` shows them.
- **Language:** the component was written before the EN / ES switch, so it was updated to take `lang`: labels from `lib/i18n.tsx` (reused the Risks page words, added `quotesText` and `rewritten`), company links keep `/es`, quotes stay in English with `lang="en"`.
- **Checked:** `tsc` + ESLint clean; English at desktop width and Spanish at 375 px: 6 quotes, 10 highlights, no sideways scroll, no console errors.
- **Found:** Intel's "data centers" quote is about hackers, not supply chains. Word matching finds words, not meaning.
- **Fixed with the topic labels [AI], measured first:** of the paragraphs that match a theme word, only some are labelled `supply-chain` (data centers 23 of 69, tariffs 17 of 92, export controls 10 of 47; many are not labelled yet). Surprise: the Intel hacker paragraph IS labelled `supply-chain` (next to `cybersecurity`), and no paragraph has `supply-chain` as its only label, so "fewer labels wins" would not help. The database also does not say which label is the main one. **Decision (mine):** a quote needs the `supply-chain` label and must NOT have `cybersecurity`. Each theme still has 6-8 companies to choose from. New quotes: Nvidia + American Tower (power for data centers), Amazon + Apple (tariffs), P&G + Nvidia (export controls).

### Concepts
- **`lastIndex`:** the memory of a `g` pattern. Useful for "find every match", a trap for "does this text match?".
- **Capture group in `split()`:** brackets keep what was matched.
- **Words vs meaning:** a word count is easy to check, but a matching word can sit in an unrelated paragraph. Meaning needs the topic labels (LLM) or embeddings.
- **Combining [CODE] and [AI] filters:** the word pattern says WHICH theme, the AI label says the paragraph is really ABOUT supply chains. Each one alone makes mistakes the other catches.
- **Multi-label without a main label:** "has label X" is weaker than "is mainly about X". A later improvement: ask the AI to put the main topic first and store it.

### What comes next
1. Vercel deploy (needs an account: ask first).
2. After 08:00 Irish time: finish the batch labelling test.
3. Later: store a "main topic" per paragraph (prompt change + new column), for better quotes and examples.

### Session 14: S&P 500 decisions, batch test result, first step of the live 8-K feed [AI] [CODE] [EXTERNAL]
- **Decision 004 accepted (my answers):** 30 → 100 → 500 with the website fix before 500; the AI hardware group goes in first; 2 years of history for everyone; if batches fail, add a second free provider (account: ask first).
- **[AI] Batch test finished:** single (asked again) 80% exact / 100% main topic; batch of 10: 58% / 90%; batch of 25: 52% / 92%. Rule was "within ~5 points", so **batches fail**: keep 1 paragraph per request, new/changed first, plus a second provider later. The model agrees with ITSELF only 80% of the time: that is the baseline any new method is judged against.
- **New ideas (section E of the ideas doc):** E1 a live feed of risk events from 8-K filings (top pick), E2 an "event study" with share prices later. Live prices left out: they change every second while our data changes once a year, and many free price services don't allow public display.
- **Measured before building the 8-K feed:** our 30 companies had ~5 real risk events a year (0 cyber, 0 "don't trust our numbers"), so a feed of only our companies would look empty. **My decision: watch all US companies** (decision 005). One week of all 8-Ks: 1,647 filings, ~18 risk events per working day.
- **[CODE] `pipeline/events.py`:** for each day, the SEC's list of all 8-Ks [EXTERNAL] → each header's item names → keep the risk items → `data/processed/events/<day>.json`. No AI: the item says what kind of event it is. Saved days are skipped (never counted twice); days with 0 filings are tried again.
- **Bug caught by measuring first:** the SEC header says "Cost Associated with Exit..." while I had typed "Costs". Restructurings would have been missed silently. Fix: forgiving matching (lower case, no plural "s").
- **First run (10-16 Nov):** 70 events, same as the measurement, 0 failures. Examples: Mercer International and ESS Tech (bankruptcy), 9 companies saying their past financial statements can't be trusted.
- **How we work:** from today, "explain mode": Claude builds and explains the key points; lessons and quizzes come back when I say so.

### Concepts
- **8-K vs 10-K:** the 10-K is the yearly warning ("this could happen"), the 8-K is the event ("this happened"), within 4 business days.
- **Measure the data before designing the feature:** the count changed the scope (all companies) and caught a bug.
- **Idempotent job:** running it twice gives the same result and costs nothing. Needed before running it every hour.

### What comes next
1. 8-K feed step 2: Supabase table `risk_events` + loader.
2. Step 3: "Risk events: live" on Home, a timeline on company pages, and "they warned us" for our companies (needs their CIKs).
3. Vercel deploy (needs an account: ask first).

### Session 15: first deploy to Vercel [EXTERNAL]
- **Before pushing:** checked that no secrets are in the files or in the git history, and that `next build` passes (75 pages).
- **Pushed** the 25 local commits to the private GitHub repo; Vercel builds from there.
- **Vercel setup (by me):** Hobby account, access to this one repository only, Root Directory = `web` (Vercel first suggested a "multi-service" setup with our Python pipeline: not needed, the pipeline does not run on Vercel), two environment variables (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, type Config).
- **Error met: "Invalid supabaseUrl: Must be a valid HTTP or HTTPS URL".** The code compiled fine; the build failed when a page first asked the database, because the URL value in Vercel was not a clean link. Fix: delete both variables and add them again with the exact values from `web/.env.local`. Lesson: "Secret" variables can't be read back, so a typo is invisible; non-secret values (a URL, a read-only key) can be "Config".
- **Result:** second build passed (1 min 11 s). **Live at https://risk-thermometer.vercel.app.** Checked: Home, Risks, Supply chain and a company page in English and Spanish all answer 200, a fake company gives 404, phone width (375 px) has no sideways scroll. Every `git push` to `main` now deploys automatically.

### Concepts
- **Build time vs run time:** Next.js builds the pages in advance on Vercel's machine, so the database must be reachable DURING the build; a wrong variable breaks the build, not only the visit.
- **Continuous deployment:** push → Vercel builds → live in about a minute.

### What comes next
1. LinkedIn post #3: the live link + a short video.
2. 8-K feed step 2: Supabase table `risk_events` + loader.

### Session 16: 8-K feed step 2, the Supabase tables and loader [CODE]
- **What:** three new tables (`pipeline/sql/schema_events.sql`): `event_types` (item → label, filled from `RISK_ITEMS` in `events.py`, like `topics`), `risk_events` (one row per 8-K, unique on the SEC accession number, item numbers stored as an array like `{1.02,4.02}`), `event_days` (how many 8-Ks we checked each day, how many failed). `pipeline/load_events.py` copies `data/processed/events/*.json` into them: upserts, one transaction per day.
- **Choice:** no ticker column. The website joins `risk_events.cik` to `companies.cik` (all 30 of our companies have a CIK in the database), so the link to "our" companies can never go stale.
- **Security:** RLS with a read-only rule, and the public roles get only `SELECT` on these tables (fix A from the security review, for the new tables only; the old tables still have the extra grants).
- **Checked:** 70 events loaded; a second run gave the same 70 (no duplicates); counts per item match decision 005 exactly; acting as the public role, reading works and inserting is refused ("permission denied").

### Concepts
- **Array column (`text[]`):** a list inside one cell. `items && '{4.02,1.03}'` means "shares any item with this list"; a GIN index makes that fast.
- **Join instead of copy:** keep a fact in one place (the ticker in `companies`) and connect tables by a shared ID (CIK) when reading.
- **Testing permissions:** `set local role anon` inside a transaction that is rolled back = "pretend to be the website" without changing anything.

### What comes next
1. 8-K feed step 3: "Risk events: live" on Home, a timeline on company pages, "they warned us" for our companies.
2. Apply fix A (revoke write grants) to the old six tables too.
3. LinkedIn post #3: the live link + a short video.

### Session 16b: the 8-K feed on Home [CODE]
- **What:** a new Home section, "Risk events: what just happened" (`web/components/EventFeed.tsx`, data from `getEventFeed()` in `web/lib/data.ts`). It has one chip per event type with its count (click a chip to filter), the newest events first, 8 at a time, and a link to each filing on the SEC site. When the company is one of ours (matched by CIK), it also links to our company page. It has English and Spanish text (`events` in `web/lib/i18n.tsx`) and an honesty note (checked once a day for now; 3.01 can be a simple move to another exchange; 1.05 counts only material cyberattacks).
- **Choice to review:** the chip colours rank how serious each event type is (red: bankruptcy, "past numbers can't be trusted", material cyberattack; blue: a contract ended). This is an editorial choice, written down in `HEAT` in the component. Green is never used, because none of these events is good news.
- **Small fixes:** SEC names are often in capitals with a state tag ("CENTURY CASINOS INC /CO/"), so the feed shows "Century Casinos Inc", and the exact SEC name appears when you hover. Dates are read in UTC, so the server and the browser show the same day (no hydration error).
- **Checked:** the feed shows 70 events in 1,649 filings, the "Bankruptcy" filter shows ESS Tech and Mercer, the Spanish page has no sideways scroll at 375 px (one Spanish label shortened), there are no console errors, and `next build` passes. Not seen yet: the "Our list" link, because none of our 30 companies had an event these days.

### What comes next
1. Push, so Vercel deploys the feed (ask first).
2. A GitHub Action that runs `events.py` + `load_events.py` every day (then every hour).
3. A timeline on company pages + "they warned us".

### Session 16c: the About page [CODE]
- **What:** a new page, `/about` (English) and `/es/about` (Spanish), in `web/app/[lang]/about/page.tsx`. Five sections: why the site exists (10-K Item 1A, nobody reads them all), what you can do here (three cards: the thermometer, one company, the live 8-K feed), **what it is not** (not investment advice, not news, not the full story; in a strong frame so nobody misses it), how it works in three lines (a full Methodology page comes later), and who made it. All text is in `about` in `web/lib/i18n.tsx`. It is linked from the header ("About" / "Acerca de", desktop only, like the other extra links) and from one line under the Home intro, which phone visitors also see.
- **For the owner to do:** "Who made it" is a dashed placeholder box. Write your short bio in `about.whoPlaceholder` (both languages) and put your contact link in `web/site.config.json` (`"contact"`). While it is empty, no link is shown.
- **Small choice:** at 375 px, a second header link made the site name and "Acerca de" wrap onto two lines, so the phone header still shows only "Risks".
- **Checked:** `tsc`, ESLint and `next build` pass; both languages at desktop and 375 px with no sideways scroll and no console errors; all card links go to the right page in each language.
- **Problem seen:** the first two builds failed with "canceling statement due to statement timeout" on the 8-K tables (`event_days`, `event_types`, `risk_events`), while `companies` and `topics` answered in about 60 ms. That pattern suggests another job was holding a lock on those tables at that moment (probably the daily-loader work). A few minutes later the build passed with no change to the code.

### Concepts
- **Lock:** while a database transaction changes a table, other queries on that table may have to wait. If they wait longer than the "statement timeout", the database cancels them.
- **Static page:** the About page has no data, so `next build` makes it once as plain HTML (`○` in the build output). Visitors get it instantly.

### What comes next
1. Owner writes the bio and contact link.
2. Methodology page (what the AI does, how accurate it is, what it gets wrong).

### Session 16d: the daily GitHub Action for 8-K events [CODE] [EXTERNAL]
- **What:** `pipeline/events_daily.py` asks Supabase which working days of the last 10 are missing (`event_days`), fetches them from the SEC, loads each day, and re-checks the newest loaded day once (the SEC index is about 1 working day behind, so a day read too early could be incomplete). `.github/workflows/events-daily.yml` runs it every day at 09:00 UTC, and it has a "Run workflow" button for manual runs. If more than 5% of the headers can't be read, the job fails and GitHub sends an email.
- **Why ask the database and not the files:** a GitHub runner starts empty every time, so there is no `data/` folder there.
- **Security:** the actions are pinned to exact commits, not tags (a tag can be moved to other code later). The job logs in as `events_loader` (`pipeline/sql/roles_events.sql`), a database user that can only read and upsert the three 8-K tables, so a leaked GitHub secret cannot delete anything. The job installs only the `events` package group (40 packages at the exact versions in `uv.lock`) instead of PyTorch.
- **Bug found (by a second agent working in the same folder):** the first plain query opened a transaction that stayed open during the whole 15-minute SEC download. The "one day" blocks inside it became savepoints (parts of the one big transaction), so nothing was saved until the end, and the open transaction blocked other changes to the tables. Fix: `autocommit=True`.
- **Checked:** a local run did what we predicted (9 Nov fetched; 11 Nov, Veterans Day, had 0 filings and was skipped; 16 Nov re-checked): 81 events over 5 days. The `events` group installs and imports in a clean environment.
- **Lesson about how we work:** two agents writing in the same folder can overwrite each other's work. Parallel work goes on its own branch (worktree).

### Concepts
- **Cron:** a schedule written as 5 fields (`0 9 * * *` = minute 0, hour 9, every day).
- **GitHub secrets:** values the job can use but nobody can read back, and they never appear in the code.
- **Least privilege:** each part gets only the access it needs.
- **Autocommit:** each statement is saved at once unless you open a transaction yourself.

### Session 17: security fix A, the public roles may only read [CODE] [EXTERNAL]
- **Checked first:** the npm package `cn` (used by the website for class names) has a short, generic name, which is a common sign of a supply-chain attack. It is safe: the npm registry shows the same publisher as `shadcn`, there are no install scripts (in fact no package in our lockfile has one), and its code never touches the network, the shell or environment variables.
- **What:** `pipeline/sql/revoke_public_writes.sql` takes away every right of `anon` and `authenticated` except `SELECT`, on all 9 tables, removes their access to the id counters (sequences), and makes future tables created by `postgres` start read-only. Applied on Supabase in one transaction.
- **Found on the way:** Row Level Security does not cover `TRUNCATE`, and the public could change the id counters. Neither was reachable through Supabase's web API, but now the database itself says no.
- **Checked:** as `anon` (rolled back): reads work; insert, update, delete, truncate and changing a counter all give "permission denied"; row counts unchanged. With the real website key from outside: read 200, insert refused. Live site 200 (EN, ES, company page). `events_loader` kept its own rights.
- **Small mistake of mine:** the first update test picked columns nobody may change (`id` is "generated always"), so it showed a different error instead of a result. Rerun with normal columns: all denied.

### Concepts
- **Grant vs policy:** a grant says "this role may use this command on this table"; an RLS policy says "and only on these rows". Postgres checks the grant first. Two locks.
- **Default privileges:** the rights a table gets when it is created. Fixing them stops the same problem from coming back with the next table.
- **Supply-chain attack:** harmful code hidden in a package you install. Check the publisher, install scripts and what the code does.

### Session 17b: security fix E, security headers [CODE]
- **What:** `web/next.config.ts` now sends 5 security headers with every response: no framing by other sites (`X-Frame-Options: DENY` and its modern form `frame-ancestors 'none'`), `nosniff`, a `Referrer-Policy` that shares only our domain, and a `Permissions-Policy` that turns off camera, microphone and location.
- **Checked:** `tsc` and `next build` pass. On the local server, all 5 headers arrive on `/`, `/es`, a company page, `/about` and `favicon.ico`. A test frame of our own site was blocked by the browser ("violates ... frame-ancestors 'none'"). Pages render with no other console errors. Not checked on the live site yet: it needs a push.
- **Not done yet:** a full Content Security Policy (where scripts and styles may load from). It can break the site easily, so it gets its own step.

### Concepts
- **HTTP header:** a hidden line of instructions sent with each page. Security headers tell the browser how to protect the visitor.
- **Clickjacking:** a bad site shows ours invisibly over its own page, so a visitor clicks on our page without knowing. Blocked by "no framing".

- **Pushed:** live 40 seconds later; all 5 headers (plus Vercel's HTTPS-only header) on 4 live pages.

### Session 17c: security fix C, shadcn is a build tool [CODE]
- **What:** moved `shadcn` from `dependencies` to `devDependencies` in `web/package.json`, then `npm install` to update the lockfile. Nothing new was installed and no version changed: the lockfile only got 227 `"dev": true` marks.
- **Why:** the production audit had grown from 4 to 10 problems (8 "high"), all inside shadcn's chain of packages. They are ReDoS problems in file-matching tools that the live site never runs. Now `npm audit --omit=dev` shows **0**.
- **Careful point:** `app/globals.css` imports `shadcn/tailwind.css`, so shadcn is used while building. Dev dependencies are still installed before every build on Vercel, so this is fine. Proved with `next build` (passes, and the CSS contains the shadcn styles).

### Concepts
- **dependencies vs devDependencies:** what the running site needs vs what is only needed to build or develop it. Audits with `--omit=dev` look only at the first list.
- **Dependency chain:** one package pulls in others, which pull in others. A problem deep in the chain shows up as a problem in the package at the top.
- **ReDoS:** a text pattern (regular expression) that becomes extremely slow on a crafted input, so it can freeze a program.

### What comes next
1. Push (ask first).
2. ~~Fix D: Python package check~~ done in session 17d.
3. Fix B: weekly backup of the AI labels and a database export.

### Session 17d: security fix D, Python package check [CODE] [EXTERNAL]
- **What:** `uv audit --locked` checked all 106 Python packages in `uv.lock` against OSV (a free public database of known security problems). Result: **0 known problems.**
- **Why no download:** the plan was `uvx pip-audit` (a separate tool), but uv 0.13 already has `uv audit` built in. Same database, nothing new to install.
- **Why `--locked`:** it checks the exact versions written in `uv.lock` (the ones GitHub Actions installs), and stops with an error if the lock file is out of date.

### Concepts
- **Vulnerability database (OSV):** a public list of "package X, versions A to B, has problem Y, fixed in version C". An audit compares our versions with that list.
- **Snapshot:** "0 problems" is true today. New problems are found all the time, so the check must be repeated (after updates, or automatically in CI).

### What comes next
1. Push (ask first).
2. ~~Fix B: weekly backup~~ done in session 17e.
3. Optional: run `uv audit` inside the daily GitHub Action, so new problems show up by themselves.

### Session 17e: security fix B, weekly backup [CODE] [EXTERNAL]
- **What:** `pipeline/backup.py` puts all of `data/` (including the AI labels), every database table as CSV and the `.sql` files into one dated zip in `OneDrive\Backups\risk-thermometer\` (about 10 MB, keeps the newest 8). A Windows Task Scheduler task runs it every Sunday at 12:00. How to restore: `docs/operations/backup.md`.
- **Decisions (owner):** CSV export with psycopg instead of installing `pg_dump`; a weekly Windows task instead of running it by hand.
- **Proof:** every table loaded back into a temporary copy, inside a transaction that was rolled back: 11,104 rows, 0 differences. All 648 data files identical to the originals.
- **Problems found while testing, and fixed:**
  - The first scheduled run was killed (code `0xC000013A` = "closed like Ctrl+C") and left half a zip. The task opened a console window, and closing it stops the program. Fix: run with `uvw.exe` (uv with no window) and let the script write its own `last_run.log`; on any error the half-written file is deleted.
  - With no internet, the script waited for minutes. Fix: `connect_timeout=30`.

### Concepts
- **A backup only counts if a restore works:** that's why the test loads the CSVs back and compares them row by row.
- **Write to a temporary name, then rename:** a crash halfway never leaves a file that looks like a good backup.
- **COPY:** Postgres's fast way to move a whole table to or from a file in one stream.
- **Foreign key order:** when restoring, load "parent" tables (companies) before "child" tables (filings, which point to companies).

### What comes next
1. Push (ask first).
2. Optional: run `uv audit` inside the daily GitHub Action.
3. Next week: check `last_run.log` after Sunday to confirm the first automatic run.

### Session 17e: launch checklist quick wins [CODE]
- **What:** compared the site with a 20-item "before you launch" checklist (6 done, 4 partly, 7 missing, 3 not for us). Then fixed three missing items:
  - `/robots.txt` and `/sitemap.xml` (`web/app/robots.ts`, `web/app/sitemap.ts`): 68 addresses (34 pages × 2 languages), each pointing to its twin in the other language.
  - Our own 404 page in both languages (`web/app/[lang]/not-found.tsx`), plus a catch-all route `[...rest]` so unknown addresses show it too.
  - Company pages now have their own title and description ("Apple (AAPL) | Risk Thermometer").
- **Site URL** now lives in `site.config.json` (one place, like the name).
- **Known limit:** `/company/XXXX` shows the 404 page with a "noindex" tag but answers status 200, because the page shell starts streaming before we know the ticker is wrong. Google respects "noindex", so it's harmless.

### Concepts
- **robots.txt:** the rules file search engines read first. **sitemap.xml:** the list of every page.
- **hreflang / alternates:** tells Google "this page also exists in Spanish, here".
- **Catch-all route `[...rest]`:** a folder name that matches any address no other page matches.

### What comes next
1. Push (ask first), then add the sitemap to Google Search Console (free).
2. Privacy + contact page (checklist 01, 02).
3. Fix B: weekly backup of the AI labels and a database export.

### Session 17f: Privacy and Contact pages [CODE] (checklist 01, 02)
- **What:** two new pages in both languages, `/privacy` and `/contact`, plus a footer on every page (About · Privacy · Contact, and the "not investment advice" reminder).
- **Privacy, written from facts we checked in the code:** no cookies, no browser storage, no analytics, fonts self-hosted, the database is only called from our server. The only visitor data is Vercel's short-lived request logs (IP address, browser, page). GDPR mentioned because the site is run from Ireland.
- **Contact:** a GitHub issue, chosen by the owner. No email on the site, so no spam bots. The link lives in `site.config.json` ("contact").
- **Clean-up:** the section layout used by About is now a shared component (`web/components/PageSection.tsx`), reused by the two new pages.
- **Decision (owner):** the GitHub repo stays private, so the contact link is hidden for now ("contact": "" in `site.config.json`). The Contact page says "coming soon", and the Privacy page hides its "If you contact us" part. When the site has more value, we add a real contact link and connect it with LinkedIn (Claude will say when it thinks the site is ready).

### Concepts
- **Privacy policy:** a page that says what data a site collects, why, and who else sees it. It must match what the code really does, so we read the code first.
- **Data processor:** a company that handles data for you (here, Vercel's logs).

### Session 17g: Google Search Console [EXTERNAL] + [CODE]
- **What:** added the site to Google Search Console (free) as a "URL prefix" property, `https://risk-thermometer.vercel.app/`. A "Domain" property was not possible: it needs control of the DNS, and `vercel.app` belongs to Vercel.
- **Ownership proof:** the "HTML tag" method. The code is in `web/site.config.json` ("googleVerification"); the layout adds `<meta name="google-site-verification">` to every page. It is public, not a secret. **Never remove it**, or the site becomes unverified.
- **Sitemap submitted:** `sitemap.xml`. The first status was "Couldn't fetch" (only a delay: the file answered 200 to Googlebot with valid XML). A few minutes later: **"Success", 72 pages discovered.**
- **Fix B** turned out to be already done by another session (weekly zip to OneDrive, Windows task every Sunday 12:00). Checked: first zip 10 MB, last run OK, next run 22 Nov.

### Concepts
- **Search Console:** Google's free tool that shows how Google sees your site: which pages it found, which searches show it, and errors.
- **Meta tag:** a hidden line at the top of a page with information for machines, not people.
- **Property:** Search Console's word for "a website you manage".

### What comes next
1. In a few days: check Search Console → Pages, to see how many of the 72 pages Google has indexed.
2. Methodology page (what the AI does, how often it is right): the biggest missing piece of value.
3. Owner bio on About.

### Session 17h: Methodology page [CODE]
- **What:** a new page in both languages, `/methodology` and `/es/methodology` (`web/app/[lang]/methodology/page.tsx`, text in `method` in `web/lib/i18n.tsx`). Sections: in one minute, the 7 steps (each tagged Plain code / AI / Outside service, with a closed "For experts" box), this year's numbers, the 17 risks, how often the AI is right, what can go wrong, the 8-K feed (no AI), tools, and "check our work".
- **Live numbers:** a new `getPipelineStats()` in `web/lib/data.ts` counts this year's paragraphs by comparison status, straight from the database. Today: 2,113 paragraphs; 40% the same, 35% small edit, 18% rewritten, 7% new, so only **25% need a fresh AI label**. 1,003 of 2,113 have a label so far.
- **Accuracy, told honestly:** the page shows what we measured (same main risk 100%, exactly the same risks 80%, batches of 10 only 58%: from `eval/results/batch_test.json`) and says clearly that **accuracy against a human is not measured yet**.
- **Links:** the header's "How it works" now goes to Methodology; the footer, the sitemap and the About page link to it too.
- **Not checked in the browser pane:** another session's dev server was using the folder, so the page was checked by fetching its HTML (both languages answer 200 with the right text and numbers). Type check and lint pass.

### Concepts
- **Self-consistency vs accuracy:** asking the same AI twice and comparing measures how *stable* it is. Comparing it with a human's labels measures how *right* it is. They are different numbers; the page shows only the first, and says so.
- **`<details>`:** a built-in HTML element that hides extra text until clicked. Good for "plain words first, detail on demand".

### What comes next
1. Gold set: hand-label ~50 paragraphs without looking at the AI's answer, then publish the accuracy on the Methodology page.
2. Owner bio on About.
3. Check Search Console → Pages (how many of the 74 pages are indexed).

### Session 17i: gold set tools [CODE]
- **What:** the tools to measure how often the AI is *right*, not only how stable it is.
  - `eval/gold_make.py` picks **50 paragraphs** (fixed seed 2026, spread over all 30 companies, at most 2 each) and writes `eval/gold/sample.json` plus a labelling page `eval/gold/label.html`.
  - The page is **blind**: it shows the paragraph and the 17 topics, but never the AI's answer. The first topic you click is the **main** one. Work is saved in the browser as you go; "Download labels" gives `labels.json`.
  - `eval/gold_score.py` compares your labels with the AI's and prints: main topic agrees, main topic in the AI's list, exactly the same set, average overlap, and precision/recall per topic. Results + every disagreement go to `eval/results/gold_score.json`.
- **Tested** with fake labels (numbers matched by hand) and in the browser pane (selection order, 3-topic limit, counter). No real labels yet.

### Concepts
- **Gold set:** a small set of examples labelled by a human, used as the "right answer" to grade the AI.
- **Blind labelling:** you label without seeing the AI's answer, so its answer can't pull yours towards it (anchoring bias).
- **Precision vs recall:** precision = when the AI says "tax", how often is it really tax? Recall = of the real tax paragraphs, how many did the AI find?
- **Jaccard overlap:** shared topics ÷ all topics either side named. 1 = identical, 0 = nothing in common.

### What comes next
1. Owner labels the 50 paragraphs (about 60–90 minutes; can be split, the page remembers).
2. Save `labels.json` in `eval/gold/`, run `uv run python eval/gold_score.py`, read the disagreements together.
3. Put the real accuracy on the Methodology page.

### Session 18b: LinkedIn post #2 published (2026-11-18) [CODE] [EXTERNAL]
- **Images in the website look:** new `web` look in `pipeline/chart_supply_shift.py` (shared by `chart_ai_spread.py` and `chart_supply_sectors.py`): night background and heat colours from `web/app/globals.css`, rising = orange (hot), falling = sky blue (cool), the 5-step heat strip top left. Titles in Segoe UI Black, numbers in Bahnschrift (the site's own fonts are not installed on Windows). Run with `... .py web`; files `docs/linkedin/images/week2_*_web.png`. Same numbers as the warm images.
- **Text:** shortened from ~1,900 to ~1,350 characters and made less "AI-sounding" (no "The surprise is where.", no "isn't just X, it's Y"). Starts with "I wondered", because post #1 said "I'm curious to see whether…", it did not ask a question. Final text: `docs/linkedin/week-2-ready/post-text.txt`.
- **Posted** by me on LinkedIn on 2026-11-18. Claude checked it in the browser: text identical to `post-text.txt`, the 3 images in the right order.

### Concepts
- **AI writing tells:** dramatic set-up lines, "not just X, it's Y", arrow lists, many very short sentences. Plain, slightly imperfect wording sounds more human.

### What comes next
1. Answer comments on post #2 (be ready: "plane makers" = Boeing alone; image 3 uses AI labels, accuracy test coming).
2. LinkedIn post #3: the live website link + a short video.

### Session 17j: second opinion from another AI [AI] + [CODE]
- **Decision (owner):** no time to label by hand now, so Claude (Opus 5.5) labelled the 50 gold paragraphs instead. It read only the text, never Gemini's labels. Saved as `eval/gold/labels_claude.json`, so the human file `labels.json` stays free for later.
- **Named honestly:** this is **agreement between two AI models**, not accuracy. Two models can agree and both be wrong.
- **Results** (`eval/results/gold_score_claude.json`):
  - same main risk: **84%** (42/50)
  - Claude's main risk is somewhere in Gemini's list: **94%** (47/50)
  - exactly the same risks: **52%**, average overlap 0.76
  - In **19 of the 24 differences, Gemini kept all of Claude's risks and added one or two**. So Gemini rarely misses, but labels generously: secondary risks like "Money and markets" (12 Gemini vs 7 Claude) and "Competition" (9 vs 5) may be over-counted.
- `gold_score.py` now names its output after the labels file (`labels_claude.json` → `gold_score_claude.json`).
- **Methodology page:** new block "A second opinion from another AI" with the 3 numbers, in both languages. The "Not measured yet" box stays, now saying that two AIs agreeing is not proof.
- **Not checked in the browser pane** (another session's dev server holds the folder); checked by fetching the HTML of both languages (200, new text present). Type check and lint pass.

### Concepts
- **Cross-model agreement:** comparing two different AI models. Cheaper than a human, catches obvious mistakes, but shared blind spots stay hidden.
- **Over-labelling:** adding extra labels "just in case". High recall (it finds everything), lower precision (some labels are not really there).

### What comes next
1. Optional, when there's time: the owner labels the same 50 in `eval/gold/label.html` → real human accuracy, and a 3-way comparison (owner vs Claude vs Gemini).
2. Maybe tighten the prompt ("only add a 2nd or 3rd topic if the paragraph spends real space on it") and re-score: an easy before/after story for LinkedIn.
3. Owner bio on About.

### Session 18: build mode + Emerging risks page (2026-11-19)
- **Teacher mode frozen** (owner's decision): CLAUDE.md has a BUILD MODE section; log entries are now short changelogs.
- **New page `/emerging`** (EN + ES): themes whose words grew or fell between each company's previous and latest 10-K. Word counts only, no AI (`web/lib/emerging-themes.ts`, `getEmerging` in `web/lib/data.ts`). Themes were found by counting every 1–3 word phrase in both years.
- Rising: "AI-enabled" 0 → 7 companies, agentic AI 2 → 7, OBBBA tax law 1 → 5, critical minerals 1 → 4, data governance 1 → 4, trade retaliation 14 → 17. Fading: "generative AI" −23%, Russia/Ukraine −21%, COVID −17%, climate −16%.
- Each rising theme: companies before → after, the companies that started this year (links), and one real quote (cut to the matching sentences).
- Header link "Emerging" (About now shows from md width so Spanish never overflows), footer link for phones, sitemap entry.
- Checked in the browser pane (EN, ES, 375 / 700 / 1024 px), type check and lint pass. Not pushed.

### What comes next
1. Push to make it live, then LinkedIn post #3 can use the "agentic AI 2 → 7" finding.
2. Next feature: Sectors heatmap + better Home, or company comparison.

### Session 19: Sectors heatmap + Home summary (2026-11-19)
- **New page `/sectors`** (EN + ES): heatmap of 17 risks × sectors. Each square = companies in the sector that added new text about the risk / companies in the sector, coloured with the site's heat scale. Sectors with 1 company (Materials, Utilities, Real estate) are grouped as "Other sectors". Logic in `web/lib/sectors.ts`.
- "What stands out": the 3 biggest gaps between one sector and all companies (needs 2+ companies). Today: Financials on workers and talent (2 of 3 vs 13% overall).
- **Home:** new "Today's reading" row with 4 cards (hottest risk, fastest rising theme, sector that stands out, risk events in the last 7 days), each linking to its page. Rising-theme rule moved to `lib/data.ts` (`risingThemes`) so Home and Emerging use the same one.
- Header link "Sectors" (About + How it works now from lg), footer link, sitemap entry.
- Checked in the browser pane (EN, ES, 375 / 768 / 1024 px, no sideways page scroll), type check and lint pass. Not pushed.
- LinkedIn posts paused (no engagement so far): build value first.

### What comes next
1. Push to make it live.
2. Nightly 10-K pipeline (GitHub Actions) or README with architecture diagram.

### Session 20: nightly 10-K pipeline (2026-11-19)
- **New `pipeline/tenk_nightly.py`** + **`.github/workflows/tenk-nightly.yml`** (10:30 UTC daily, plus a "Run workflow" button).
  - `--check` (light, no PyTorch): for every company in the database, is EDGAR's latest original 10-K one we already have (accession number)? ~1 min for 30.
  - Only if something is new: download the 2 latest Risk Factors, compare (embeddings), health check, labels, load. Unchanged/minor paragraphs **reuse labels from the database** (decision 001); new/changed go to Gemini. One transaction per company; last year's labels are put back after load_db's clean slate.
  - Nothing half-done is loaded: a failure, a strange health result or the Gemini daily limit = exit 1 (GitHub emails), and next night's check finds the company again.
- `llm_client` now also retries Google's 500/504 (a 504 stopped the first real run). LLM calls happen before the DB transaction opens, so tables are never locked for minutes.
- `load_db.load_company` takes labels in memory (optional), so the nightly job never overwrites local label files by accident.
- New `pipeline/sql/roles_tenk.sql`: a `tenk_loader` database user (only the six 10-K tables), like `events_loader`.
- **First real catch: Disney's FY2026 10-K** (filed 2026-11-17). Dry run OK, then loaded for real: 2025 → 2026, 65 paragraphs, all labelled (40 reused, 25 from Gemini after several 504 retries), last year's 64 labels kept. `--check` now says 0 new. The live site shows it after its hourly cache refresh.

- `tenk_loader` created (random password, only stored as a GitHub secret), secrets added, first GitHub run OK (30 checked, 0 new). Pushed.
- **README rewritten:** Mermaid architecture diagram (8-K job, 10-K check, compare → health → labels → load, Supabase, website), why it costs €0, why it is safe unattended, pages table, today's numbers, honest quality section (Claude vs Gemini = agreement, not accuracy), how to run it.

### What comes next
1. Scale 30 → 100 companies (decision 004, stage 1).
2. Human labels for the 50-paragraph test set.

### Session 21: scale to 100 started + sector treemap (2026-11-19)
- `label_all.py --group <name>`; labelling of the 34 `ai-hardware` companies (new + changed, 1,043 paragraphs) is running. Google gave many 503/504 errors today; the retries handle them. ETN checked by hand: OK to load.
- Website texts no longer say "30 companies" (EN + ES), so they stay true when the database grows.
- **New on `/sectors`: "Every company, by sector"**, a treemap idea from the owner's reference images. One tile = one company, box size = companies in the sector, colour = how many of the 17 risks it added new text about. "Colour by" one risk: added new text / mentions it / not mentioned. Client component (`components/SectorTreemap.tsx`, logic in `lib/treemap.ts`), so the page stays pre-built. Checked in the browser pane (EN, ES, 375 / 800 px, no sideways page scroll). Not pushed.

### What comes next
1. Finish labelling the AI hardware group, then load each company into Supabase.
2. Then the `large` group, and stage 2 (lighter website queries) soon after.

### Session 22: V2 audit + Phase 0 started (2026-11-19)
- **V2 technical audit** (Comparison, Trends, Portfolio, Alerts, AI Analyst), checked against the live database. Main finding: only 50% of the latest paragraphs and 2% of last year's had AI labels, so Comparison/Trends/Analyst need Phase 0 first.
- **Database counts now (decision 004, stage 2):** `pipeline/sql/schema_views.sql` (views + SQL functions), heavy queries in `web/lib/data.ts` rewritten. ~13.5 MB → ~225 KB per refresh; pages identical to the live site.
- **Labels copied to last year** (decision 001 addendum): `load_db.py` step 6 and the nightly job. Last year's label coverage 2% → 26%, no AI calls.
- Applied to Supabase. Website change not pushed.

### What comes next
1. Push, so the live site uses the light queries.
2. When the AI-hardware labelling is done: `label_all.py --all` for the 30 (~1,055 paragraphs), then reload them (the copy step then fills last year too). Then a `--old` mode for last year's changed/removed (~570).
3. Second LLM provider (needs an account: owner decides).

### Session 23: Compare page, 13 AI-hardware companies loaded, named-footer fix (2026-11-19)
- **New page `/compare`** (EN + ES, live): pick two companies, or one of 12 suggested same-industry pairs. `/compare/nvda-vs-amd` shows a takeaway, the risks only one of them added new text about (one new paragraph each, in their own words), the risks both added, and all 17 risks in a table. Suggested pairs are pre-built; any other pair is built on first visit. Company pages link to a peer ("Compare with Nvidia →"). Logic in `web/lib/compare.ts` (no new database query: it reuses two cached company reports). Quotes skip page-break fragments and show the 10-K's bullet summaries one per line.
- **13 of 34 AI-hardware companies loaded** after a health check (AMD, AVGO, QCOM, MU, TXN, ADI, NXPI, ON, MCHP, MPWR, AMAT, LRCX, KLAC): 43 companies in the database. Labelling stopped at the Gemini daily limit (500 requests) part-way through TER; 664 paragraphs left.
- **Pipeline fix: named page footers** (`paragraphs.py`, `FOOTER_NAMED`): a block of words, then 2+ spaces, then a page number ("The Procter & Gamble Company        5", "ConocoPhillips 2025 10-K  31") is now dropped, and the cut sentence re-joined. Before, it became a "heading" and the next half-sentence was glued to it. Re-splitting every company on disk changed only PG, INTC, MCD and ACN; their comparisons were rebuilt. MCD reloaded. PG and INTC wait for 3 labels (daily limit).
- `.claude/launch.json`: `web-prod` (production build on port 3005), for checking when another session's dev server holds the folder.

### What comes next
1. After 08:00: `label_all.py --group ai-hardware`, then `label_all.py PG INTC`; health check + `load_db.py` for TER…DLR and PG INTC.
2. Then the `large` group, and `label_all.py --all` for the 30 (Phase 0).

### Session 24: Historical Risk Trends page (2026-11-19)
- **New page `/trends`** (EN + ES): market / sector / company risk trends. Filters (fiscal years, sector, company, risk category, filing type) are saved in the address bar, so a view can be shared.
- **Emerging Risk Trend indicator**, with four separate signals: more space (share of risk paragraphs), stronger words (a fixed list of severity words, no AI), new topic, spreading (companies that started mentioning it). Status: emerging / rising / declining / persistent / stable.
- Honest by design: before/after uses the same companies (matched pairs) and shares normalised by labelled paragraphs; a report counts only from 70% labelled. Sample size (companies + filings) and who is left out are always shown. Years without data stay empty. Sources table with real filing dates and SEC links. A note says more words ≠ more risk.
- **Today the sample is small: 7 companies** (36 left out, mostly last year's reports not yet labelled). It grows by itself as Phase 0 labelling continues.
- New database view `filing_topic_trends` (`pipeline/sql/schema_views.sql`, applied to Supabase): per filing and topic, paragraphs / new / changed / removed / strong words.
- Logic in `web/lib/trends.ts`, **first automated tests** (`npm test`, Node's built-in runner, 5 tests). Client component `components/TrendsExplorer.tsx`, loading skeleton. Header (from md), footer and sitemap links.
- Checked in the browser pane (EN, ES, 375 / 1280 px, no sideways scroll), type check, lint, build pass. Not pushed.

### What comes next
1. Push to make `/trends` live.
2. Phase 0 labelling (last year's reports), so the Trends sample grows past 7 companies.

### Session 25: Smart Risk Alerts (2026-11-19)
- **New `pipeline/alerts.py`** (decision 006): after both nightly jobs, turns real new data into alerts. Six kinds: new 10-K, new risk, big rewrite (max 2 per 10-K), spreading in a sector, market-wide trend, 8-K event (any for our companies; cyberattack / untrustworthy accounts / bankruptcy for all). No AI score; topic alerts only when both reports are 70%+ labelled.
- **New tables `alerts` + `alert_runs`** (`pipeline/sql/schema_alerts.sql`, applied). `dedup_key` unique: a second run made 0 new alerts. Both job users (`tenk_loader`, `events_loader`) tested in a rolled-back transaction. Both workflows got an alert step. First run: 64 alerts (43 new 10-Ks, 16 severe 8-Ks, 4 rewrites, 1 new risk).
- **Website `/alerts`** (EN + ES): inbox / following / archived, unread only, filters (company, sector, risk, type, dates), daily / weekly grouping, mark read / archive, bell with unread count in the header. Detail page `/alerts/<id>`: why, priority breakdown, quote, SEC link. `/alerts/settings`: watchlist + preferences. Saved in the browser only (no accounts); Privacy page updated.
- Tests: 9 Python (`uv run python -m unittest discover -s pipeline/tests -t pipeline`), 6 new web tests (`npm test`, 11 total). Type check, lint, build pass; checked in the browser pane (EN, ES, 375 px). Not pushed.

### What comes next
1. Push (workflows + website).
2. Phase 0 labelling: more labelled report pairs = more new-risk and sector alerts.
3. Email summaries need optional accounts + an email provider (owner decides).

### Session 25b: phone check (2026-11-19)
- Audited every page at 375 px (EN + ES): no page scrolls sideways. Two problems fixed:
  - **Phone menu** (`components/MobileMenu.tsx`): below the widest screens a menu button lists every page in big rows (current page highlighted; closes on tap, Escape or page change). Before, a phone header showed only "Risks", and other pages were only reachable from the footer.
  - **Back links** ("← All companies" and 4 others) are now 44 px tall to tap, with no change to the layout.
- Also: the Smart Alerts steps ran for real in both GitHub workflows (0 new, no duplicates), and `alert_runs.error` is hidden from visitors (security review).

### Session 26: Portfolio Risk Monitor (2026-11-20)
- **New page `/portfolio`** (EN + ES, decision 007): several portfolios, holdings by allocation or shares × price, edit / remove, saved in the browser only (no accounts, holdings never reach the server). Briefcase icon in the header, phone menu entry, sitemap, Privacy page updated.
- Analysis: overview + highlights, 8 key themes, weighted exposure for every topic (% of value vs % of holdings vs count, always apart), heatmap, shared risks, sector concentration (flag + HHI), new and changed disclosures, emerging themes, history (previous vs latest 10-K), changes since the previous analysis, company drill-down, limits.
- Not-covered tickers show as "Not covered" and stay in the value total. Logic in `web/lib/portfolio.ts`, 10 new tests (21 total). Type check, lint, build pass; checked in the browser pane (EN, ES, 375 px). Not pushed.

### What comes next
1. Push to make `/portfolio` live.
2. Phase 0 labelling: many holdings show "Partly read" and History is thin until last year's reports are labelled.
3. Optional accounts would let portfolios sync across devices (owner decides).

### Session 27: search by meaning (2026-11-20)
- **New page `/search`** (EN + ES, decision 008): ask in your own words, get the closest real 10-K risk paragraphs. Filters (company, sector, risk category), match strength, "new this year", topic labels, links. Shareable with `#q=` (never sent to the server). Search icon in the header, phone menu, sitemap, Privacy page.
- **pgvector in Supabase** (`pipeline/sql/schema_search.sql`, applied): `paragraph_vectors` + `search_paragraphs()`. `pipeline/embed_db.py` stored 3,367 vectors (latest 10-Ks); second run: 0 to do. Added to the nightly 10-K workflow.
- **The model runs in the visitor's browser** (transformers.js, ~23 MB, served from our site): the question never leaves the browser. Same model as the pipeline; checked ~0.99 agreement.
- Fixed: the language proxy also rewrote `/api/...` routes; they are now skipped.
- 5 new web tests (26 total). Type check, lint, build pass; checked in the browser pane (EN, ES, 375 px, shared link, filters, bad input refused). Not pushed.

### What comes next
1. Push to make `/search` live (the nightly job will also start making vectors for new 10-Ks).
2. Optional: a "search" box on each company page, pre-filtered to that company.
- After the push: live `/search` failed in the browser pane (`net::ERR_CACHE_WRITE_FAILURE`). transformers.js fetches the model twice at once, and on Vercel the two writes to the same HTTP cache entry failed. Fix: `Cache-Control: no-store` for `/models/` and `/ort/` (`next.config.ts`); transformers.js still keeps its own copy in the Cache API, so it downloads once. Worked on a local production server from an empty cache.

### Session 28: country risk map (2026-11-20)
- **New page `/countries`** (EN + ES, decision 009): tile map of 38 countries named in the latest 10-K risk sections, coloured by companies naming it or by new text this year; detail panel (companies, sectors, previous vs latest 10-K, how it is mentioned by AI topic, a real quote); full table; supply chain lens.
- First findings: China is named by 30 of 43 companies, Ukraine 20, UK and Russia 18, Taiwan 14 (13 of them tech). More companies than last year: Japan, Iran, Ireland.
- Word patterns reuse `theme_paragraphs` / `theme_counts`. Hit Supabase's 3-second limit when run in parallel; now groups of 10, one at a time.
- Header: "Countries" link from 2xl; phone menu shown below 2xl.
- 3 new tests (29 total). Type check, lint, build pass; checked in the browser pane (EN, ES, 375 px). Not pushed.

### What comes next
1. Push to make `/countries` live.
2. Optional: "countries named" on each company page.

### Session 29: AI Risk Analyst (2026-11-20)
- **New page `/analyst`** (EN + ES, decision 010): ask about company risks in plain words; answers come from our database with citations (counted facts F1…, real 10-K paragraphs E1… with SEC links), charts and tables drawn by code, limits, and the dataset analysed. Follow-ups keep the context; the conversation stays in the browser. Optional "Use my portfolio" (tickers only).
- **Plan → retrieve → write → check:** Gemini plans (checked against our lists), code counts the evidence and finds paragraphs (pgvector), Gemini writes from the evidence only, and code drops any claim whose citation or number is not in the evidence. Without Gemini (busy / quota) a code planner and code-only answer take over.
- **`web/lib/llm-client.ts`** (the website's single LLM module) uses `gemini-3.1-flash-lite`: Google's free limit is per model, so visitors never use the pipeline's quota (found today: the pipeline's model was at its 500/day limit).
- **Rate limit** in Supabase (`pipeline/sql/schema_analyst.sql`, applied): 10/hour per visitor (daily IP hash, never the IP), 150/day for the site, server-only token.
- Header: no sideways scroll any more at 375–1536 px in EN and ES (it was 13–104 px too wide at several widths before); links appear one breakpoint later and gaps are smaller.
- 16 new unit tests (45 in total); eval of 19 questions: 19/19 passed. Type check, lint, build pass; checked in the browser pane (EN, ES, 375 px, follow-up, citations). Not pushed.

### What comes next
1. Owner: add `GEMINI_API_KEY` and `ANALYST_RATE_TOKEN` in Vercel (Settings → Environment Variables), then push. The token value is in `web/.env.local`.
2. Optional: a separate Google project key for the website (cleaner quota split; today the split is by model).
3. Phase 0 labelling raises the label coverage, which makes the analyst's topic counts and trends stronger.

### Session 30: AI Risk Analyst live (2026-11-21)
- Owner added `ANALYST_RATE_TOKEN` and `GEMINI_API_KEY` in Vercel (Secret, Production); pushed the 4 analyst commits.
- Checked live at risk-thermometer.vercel.app/analyst: an English question got a Gemini answer with F/E citations, and a Spanish question got an answer in Spanish.
- Found: "¿Cuántas empresas mencionan Taiwán?" answered "4" (only the paragraphs it found by search), while `/countries` counts 14. Count questions about a country should use the country counts.

### What comes next
1. ~~Fix country count questions~~ done: questions that name a country now get the full `/countries` counts as facts (Taiwan: 14 of 43).
2. Phase 0 labelling.

### Session 31: 15 more AI-hardware companies in the database (2026-11-21)
- Labelling run (`label_all.py --group ai-hardware`): the Gemini daily limit was already used up today, but the labels saved earlier now cover 28 of 34 AI-hardware companies (only GEV, ROK, ZBRA, ISRG, EQIX, DLR left; GEV has 63 paragraphs to go).
- Health check on the 15 finished ones: 14 healthy. **ETN flagged** (55% "new"): checked by hand, it is a real rewrite (Eaton changed "Eaton" to "we" everywhere and the section grew from 14k to 27k characters), not a broken extraction. Loaded.
- **Loaded into Supabase:** TER, SNPS, CDNS, ANET, CSCO, APH, GLW, TEL, JBL, SMCI, DELL, HPE, ORCL, VRT, ETN. **58 companies** now (was 43). `embed_db.py`: 1,277 new search vectors. Live site already shows them (pages cache for hours).

### What comes next
1. After 08:00: `label_all.py --group ai-hardware` (GEV…DLR), health check + `load_db.py` for those 6, then `embed_db.py`.
2. Then the `large` group (36 companies, none in the database yet), and `label_all.py --all` for the 30 (Phase 0).

### Session 32: Monthly report (2026-11-22)
- **New page `/reports`** (EN + ES, decision 011, MASTER_PLAN growth item 7): the month's summary on top, then new 10-Ks (most rewritten first), big rewrites, serious 8-K events (by type, the most serious, ours), risks with the most new text, the numbered facts and an archive. `/reports/2026-11` for one month. Linked in the menu, footer and sitemap.
- **`pipeline/monthly_report.py`:** code counts the facts (F1…, EN + ES), Gemini writes a headline + 3–6 sentences from them, and code drops any sentence whose numbers are not in the facts it cites (fallback: code-written summary). One AI call only when the facts change. Own model (`REPORT_MODEL = gemini-3.1-flash-lite`), so a day when the labelling used up its quota does not block it.
- Table `monthly_reports` (`pipeline/sql/schema_reports.sql`, applied). Nightly 10-K job: new "Monthly report" step with a light `report` dependency group; `tenk_loader` tested in a rolled-back transaction.
- First report saved: November 2026 (draft, written by AI): 4 new 10-Ks (Visa 75% rewritten), 138 serious 8-K events, 17 of the most serious kinds.
- Tests: 12 new Python (21 total), 3 new web (50 total). Type check, lint, build pass; checked in the browser pane (EN, ES, 375 px, no sideways scroll). `CLAUDE.md` "Current phase" updated. Not pushed.

### What comes next
1. Push (website + workflow step).
2. After 08:00: label the last 6 AI-hardware companies, then the `large` group.

### Session 33: Design clean-up from Hallmark (2026-11-22)
- Checked the site against the "AI-made look" tells listed in Nutlope/hallmark (a design skill; not installed). Fixed 5: a clear, instant keyboard focus ring (inputs no longer remove it), a global reduced-motion rule, no more small tracked capital labels, no arrows glued to link text, middle-dot meta lines now use commas, and buttons no longer use `transition-all`.
- Type check and lint pass; focus ring checked with the keyboard in the browser pane. Not pushed.
- Also: Remote Control is on for new sessions (phone access).

### Session 34: Hallmark installed and audit fixes (2026-11-22)
- Installed the Hallmark skill for this project only (`.claude/skills/hallmark`). Read its scripts first: one (`imagegen.mjs`) calls Together AI's paid image service, but only if `TOGETHER_API_KEY` is set (it is not). Its edit-time hook is not installed.
- `/hallmark audit web/`: 7 FAIL, 3 WARN. Fixed all: `overflow-x: clip` on html and body, progress bar animates `transform` instead of width, home cards lost the decorative dot and the lone arrow, no dash in copy, ticker input uppercases the value instead of using CSS capitals, balanced headings, themed text selection/scrollbar/caret, tooltip keeps its border and drops the big shadow. Hallmark stamp added at the top of `globals.css`.
- sloplint clean, type check and lint pass, checked in the browser pane. Not done: Hallmark's screenshot checks (need `puppeteer-core`). Hero text shortened to one sentence (EN and ES, rule 58), set a size larger. Not pushed.
- Full render audit (installed `puppeteer-core` globally; 8 pages, 5 widths). Fixed: hydration error for reduced-motion visitors (new `useReduceMotion` hook), visible edges on dropdowns (3:1), 11px help text to 12px, first table column pinned on phones (Countries, Trends), two Countries labels kept on one line. Waived 71 and 72 (false positives, reasons in the `globals.css` stamp). Kept on purpose: the landing-page rules (80 words per screen, 52px section heads, 120px gaps) and 320px wraps of long risk names.

### Session 35: Homepage as a guided story (2026-11-22)
- The homepage felt disordered (the method came after the data, the compare strip before the grid). Rebuilt it as 5 numbered chapters, each titled with the visitor's next question: 01 what we measure (steps + heat scale), 02 which risks are hot (headline cards + thermal grid), 03 read a company or compare two, 04 live 8-K events, 05 where to go next (cards to every page).
- Chapter numbers take the heat colour of their step, so the page "warms up" as you read. From 1536 px, a small thermometer index on the left fills up and marks the current chapter (`ChapterIndex.tsx`). Copy in English and Spanish.
- Type check and lint pass; checked in the browser pane at 1600 px and 375 px (EN and ES), no overflow, no console errors. Not pushed.
- Colour legends where they were missing: 8-K event chips (colour = how serious), the heat scale on the Risks page (shared `HeatScale.tsx`, now with a line on what the % means), and the up/down line colours on Trends.
- Scroll film in chapter 01 (`ScrollFilm.tsx`, free `motion` library, idea from a Higgsfield guide but no paid video): the scene sticks while you scroll through 4 stages (download, compare, label, measure). A drawn 10-K page appears, last year's page slides behind, a thermal scan line colours the new paragraphs, then the page turns into the 4 hottest risks as REAL bars. Reduced motion shows the plain list; screen readers always get the list. Checked at 1280 px and 375 px, no console errors. Not pushed.
- Next: the `large` group labelling and the monthly report.

### Session 36: Redesign, "Redline" look (2026-11-22)
- Owner felt the site looked AI-made. Wrote `docs/design/redesign-brief.md` (why: Tailwind stock heat colours, navy + rounded-card kit, common font, no filing shown) and 3 visual directions (`docs/design/previews/redesign-directions.html`). Owner chose A, Redline. Higgsfield (from a PDF guide) was rejected: paid, and it makes hosted ad pages, not our site.
- New tokens in `globals.css`: grey desk, white pages, ink, insert blue, delete red; heat = slate-to-navy blue ramp, so red only means "removed". Fonts: Archivo (interface, headlines, narrowed) + Source Serif 4 (filing text).
- New homepage hero (`RedlineHero.tsx`): a REAL rewritten 10-K paragraph (AMD today), shown as a blackline that plays once on load, with the real count for its topic. Chapter numbers removed. Company-page word diff and delete buttons now use the same blue/red.
- Checked at 1280 px and 375 px (home, company, topics, trends, sectors), no console errors, no overflow. Not pushed: waiting for the owner's OK on the preview.
- Owner feedback round: hero now searches AI-hardware companies for an AI or supply chain paragraph (today: Lam Research, AI); brighter desk and stronger contrast (ink, muted text, lines); boxes look like a sheet on a small paper stack (dark top edge + a second sheet peeking out); fonts changed to the IBM Plex family (Sans, Sans Condensed for headlines, Serif for filing text). Checked 1280 px and 375 px, no console errors. Not pushed.
- Round 2: hero animation about 2.5x slower; more colour: yellow highlighter behind new text, blue top edge on boxes, heat ramp now teal, blue, indigo, violet, magenta (all 4.5:1 on white, never red). Not pushed.
- Logos: owner chose Simple Icons (installed `simple-icons` as a dev dependency, CC0). `scripts/gen-logos.mjs` (`npm run logos`) copies only our companies' logos into `lib/logos.ts`. Only 35 of 100 companies are in Simple Icons (many big brands asked to be removed); the rest show their ticker. Logos appear in the grid squares, the company page title and the hero caption, in the text colour. Not pushed.
- Pushed the redesign (live). Live check on a phone: fine; fixed ghost text behind the scroll film's bars.
- Risk illustrations (`RiskArt.tsx`): 17 hand-drawn SVGs, one per risk topic (gavel, chip, container, padlock, storm cloud...), in the Redline style: ink pen lines, a yellow highlighter swipe, one blue detail. No image files, no outside service. Shown in the Risks page rows and topic panel, and in the company page risk tiles. Checked at 688 px and 375 px. Not pushed.
- Share image (`app/[lang]/opengraph-image.tsx`, next/og, free): 1200x630 picture for LinkedIn/WhatsApp/X with the headline and TODAY's real redline (same paragraph and count as the hero, now shared in `lib/hero.ts`), in English and Spanish. Fonts: IBM Plex downloaded while the image is built, default font if that fails. Added openGraph/twitter metadata. Not pushed.
- Share image pushed and live.

### Session 37: Logos for every company (2026-11-23)
- Owner asked for logos wherever a company name appears. Simple Icons only had 35 of 100, so (with the owner's OK to download) `scripts/fetch-favicons.mjs` (`npm run favicons`) saved each company's website icon ONCE from Google's free favicon service into `public/logos/` (PNG or JPEG, 128 px, 296 KB in total). 96 of 100 found; Corning, Rockwell, Berkshire Hathaway and ConocoPhillips have none yet. Visitors load them from our own site.
- `CompanyLogo` now uses the colour icon by default and the Simple Icons vector for big company titles. Logos added to: homepage company list and compare strip, compare pages, risk quotes (Risks, Emerging, supply chain), 8-K events for our companies, AI analyst answers, grid squares, company titles, hero.
- Checked at 800 px and 375 px (home, company, compare), no console errors, no overflow. Not pushed.
- Logo fix pushed (logos load at once; lazy loading left grid logos blank). Live check on a phone: 57/57 grid logos, 121/121 on the homepage.
- Filing images on the About page ("Why it exists"): 3 real captures from Apple's 10-K for fiscal 2026 on SEC EDGAR (public): the cover, the "Item 1A, Risk Factors" heading, and one long supply-chain risk paragraph, each on a white page with a caption, plus a link to the filing. Taken in the browser pane, saved in `web/public/filings/`, served through next/image. Checked at 1280 px and 375 px. Not pushed.
- Compared the site with similar tools and sites (Quiver risk dashboards, edgar.tools YoY diff, V7/Octagon, Nasdaq Lens, Bloomberg Law AI study, Simply Wall St, Our World in Data, scrollytelling). 15 ideas in `docs/research/ideas-from-similar-sites.md` for the owner to choose; top 5: "Just filed" strip, "Cooling down" (removed risks), weekly data insights, download buttons, risk fingerprint.
- Not pushed: the filing images (b1a0203) wait for the owner's OK.
- Next: owner picks ideas from the list; push the filing images.

- Homepage, ideas from Simply Wall St's homepage: the hero redline is now a looping "film" of 3 real rewritten paragraphs (Lam Research and two more AI-hardware companies), with a progress bar, dots and a pause button (`RedlineFilm.tsx`; no auto-play with reduced motion). Under the hero: two buttons (Start reading / Find a company), a line "Free · Official SEC filings · No cookies, no tracking" (links to /privacy; no cookie banner, because the site has no cookies), a numbers strip (companies, risk paragraphs read, risks tracked, daily checks) and a "Start here" block: company finder with popular companies + 4 risk tiles (AI, supply chain, tariffs, cyber) that open that risk on /topics (`/topics#slug` now works). The share image still uses the first paragraph. Checked EN at 800 px and ES at 375 px, no console errors, tests pass. Not pushed.
- Pushed (8f9b389 + filing images); live check: new homepage sections show, no console errors.
- Homepage, round 2 of Simply Wall St ideas: chapters fade in as you scroll (`Reveal.tsx`, off for reduced motion); colour bands from edge to edge (yellow, blue, darker desk; `.band` in globals.css); new chapter "What changes inside one report?" (`Anatomy10K.tsx`): Nvidia's real risk section as a waterfall (94 last year, −8 removed, +17 new, 103 this year) plus a strip with one square per paragraph ("72 of 103 say the same; we read the 31 that changed"); "Where to go next" now opens with 4 live mini previews of our pages (`PagePreviews.tsx`: Apple's squares, Nvidia vs AMD on 4 risks, the hottest 4 risks, the 3 newest 8-K events). Checked EN desktop and ES 375 px, no overflow, no console errors, tests and build pass. Not pushed.
- Mobile polish: hero new words now grow in place (font-size 0 to full), so the paragraph has no empty gaps while the film plays; waterfall chart text bigger (11-15 px on a 375 px phone, was 9-12). Note: running `npm run build` while the dev server runs leaves the dev server serving old CSS; fix = stop it, delete web/.next, start again.
- Hero box height: each slide has an invisible finished copy; the box takes the showing slide's height and changes smoothly between slides (no empty space under short paragraphs, no growth while words appear). Slides 2-3 must be within 30% of slide 1's length. The film pauses while the hero is off screen, so a height change never moves text being read.
- Step 4: five pen drawings in code (`SceneArt.tsx`: reports + red pen, magnifier over a paragraph, thermometer, seismograph, signpost), one per homepage chapter, right of the title on desktop and above it on phones. Each draws itself line by line when it scrolls in (motion pathLength; off for reduced motion). Step 5 (muted screen recording) needs a recording tool (no ffmpeg or Playwright installed): waiting for the owner's OK.
- Step 5: `npm run demo` (web/scripts/record-demo.mjs, Playwright installed as a dev dependency with the owner's OK) records a 60 s muted video of the LIVE homepage for LinkedIn: title card, hero film, company finder, Inside one report, risk grid, live previews, Apple's page, end card with the address. 1080x1350 (4:5), phone layout at double sharpness. Saved to docs/linkedin/demo-2026-11-23.webm (7.8 MB, not committed: .gitignore). Next: owner reviews the video before any post.
- Deploy of 24d707c failed on Vercel: during prerender, the database query `theme_counts` (Emerging page) hit Supabase's statement timeout; not caused by the new code. Fix: `allRows` in lib/data.ts now retries a statement timeout up to 3 times (waits 2 s, then 4 s). Later idea: store theme counts in a table in the nightly pipeline, so builds do not run the heavy pattern scan.
- Tap targets: 5 kinds of short text links (No cookies, New here, Read it in the filing, Read what Nvidia changed, SEC filing) were 20 px tall; now 28 px with padding plus a negative margin, so the layout does not move. No link or button under 24 px left on the homepage at 375 px.
- Logo ideas: the owner does not like the current logo (a heat pill; the tab icon is still Next.js's default). `docs/design/previews/logo-ideas.html` (+ `.png`): 6 concepts drawn as SVG in the Redline style, each shown large, in the header, as a 16 px tab icon, on dark and as an app icon. Pick: A "Change bar" (the margin bar of a changed paragraph IS the thermometer); runner-up B "Heat T". Canva not used (its AI can use paid credits; a code logo fits the site better).

**Next session (plan):**
1. Push `5661e61` (bigger tap targets) and this session's docs, with the owner's OK.
2. Owner picks a logo (A, B or a mix). Then: one `Logo` component used by SiteHeader, a real tab icon (`app/icon.svg` + `apple-icon`), the logo on the share image, and remove the default `favicon.ico`.
3. Owner watches `docs/linkedin/demo-2026-11-23.webm`. If good, draft a short post (preview first, owner posts). Re-record with `npm run demo` after the logo change.
4. Build safety: store theme counts in a table in the nightly pipeline, so builds stop running the heavy `theme_counts` scan (it timed out once today; a retry is in place).
5. Phones: "What we measure" (scroll film) leaves a lot of empty space; the homepage is ~17,400 px long. Consider a shorter phone version.
6. Then back to the phase work: the `large` group + Phase 0 labelling, and the monthly report.

### Session 38: The "Change bar" logo (2026-11-23)
- Owner chose logo A, "Change bar". One SVG source (`web/lib/logo.ts`) used by a new `Logo` component in the header, the tab icon (`app/icon.svg`, replaces Next.js's default `favicon.ico`), the iPhone home-screen icon (`app/apple-icon.tsx`) and the share image.
- The language proxy redirected `/apple-icon` (no dot in the name); it is now excluded in the matcher.
- Checked in the browser pane: header, share image, icon.svg 200, apple-icon 200. Type check and lint pass. Not pushed.
- Pushed; demo video re-recorded with logo A.
- Owner wanted more options: `docs/design/previews/logo-compare.html` (old pill vs A vs F), `docs/design/previews/logo-mix.html` + `docs/design/previews/logo-more.html` (9 mixes of the old pill and F's dark tile, no wave line: F looked like music), `docs/design/previews/logo-round2.html` (5 marks from a short brand brief, frontend-design skill; brand-studio plugin must be installed by the owner).
- Owner chose Mix 1, "Pill tile": the heat pill glowing in a dark ink tile. `lib/logo.ts` and `app/icon.svg` updated; apple icon now fills with ink. Checked in the browser pane. Not pushed.
- Pushed; demo re-recorded with Pill tile and converted to MP4 (ffmpeg installed with winget). LinkedIn post #3 approved (`docs/linkedin/week-3-ready/post-text.txt`, ~720 chars) but NOT posted: the owner wants to add more to the site first and will decide tomorrow.
- Next: review the site together and pick new features; re-record the demo if the homepage changes; then post #3. Still open: theme counts in the nightly pipeline, shorter phone homepage, the `large` group and the monthly report.

### Session 39: "Just filed" and "Cooling down" (2026-11-24)
- Ideas 1 and 2 from `docs/research/ideas-from-similar-sites.md`, on the homepage, in English and Spanish (`components/FreshBlocks.tsx`, `lib/fresh.ts`, `lib/fresh-copy.ts`).
- "Just filed" (top of "Right now"): the 5 newest annual reports, each with how many risk paragraphs are new or rewritten, linking to the company page. Today: Disney, TE Connectivity, Visa, Qualcomm, Apple.
- "Cooling down" (under the hot-risks grid): the 3 themes companies write about less, from the Emerging page's word patterns (all 58 companies). Today: Russia and Ukraine −26%, COVID −24%, climate −13%. First try used the AI topic labels, but most previous-year reports are not labelled yet (only 7 companies qualified), so it was switched. The "fading" rule is now one shared helper (`fadingThemes`) used by the homepage and /emerging.
- Type check, lint and 50 tests pass; checked at 1280 px (EN) and 375 px (ES), no overflow. Not pushed.

### Session 40: deep research, live feel + useful for everyone (2026-11-24)
- Research only, nothing built: `docs/research/live-and-for-everyone.md` (who we looked at, 23 ranked ideas, top 5, "Which risks affect me?" design, legal do/don't, open questions). Six topic notes in `docs/research/live-and-for-everyone/`.
- Key facts: no free price API clearly allows public display (TradingView widget with attribution is the safe option); SEC EDGAR is public and near-instant; honest "live" = move only on new data; EU AI Act labels for AI text since 2 Aug 2026.
- Next: owner picks ideas; suggested order is freshness badge, follow list, "Which risks affect me?" v1, guess-first cards, 15-minute 8-K feed.

### Session 41: top 5 live and "for everyone" features (2026-11-24)
- **Hourly 8-K check:** `pipeline/events_live.py` reads the SEC's latest-filings feed (seconds old) instead of waiting for the daily index (one working day behind). New workflow `events-live.yml`, at :20 every hour while EDGAR is open. Hourly, not 15 min: private repo, free Actions minutes. First run found 11 risk events from 23 Nov the daily job had not loaded yet. New tables `pipeline_status` + `live_checked` (`pipeline/sql/schema_live.sql`, already run).
- **Freshness badge** (`LiveStatus`): "8-K risk events checked 11 min ago", amber when a job is late, grey when the SEC is closed. The three jobs write their time with `pipeline/status.py`. Live data cached 5 min; the page refreshes itself every 5 min while visible.
- **"Which risks affect me?"** (`/affects-me`, EN + ES): sector (with example jobs), up to 5 companies, optional country. Counts, relative words, a real quote per risk, an expert table. Choices stay in the browser. Linked from the homepage and the menu.
- **"Since your last visit"** banner + **Follow** button on company pages (reuses the alerts watchlist). **"Guess first"** cards (AI, tariffs, pandemics) on the homepage.
- Privacy page updated (new local storage items). 62 tests pass, type check, lint and `next build` pass; checked in the browser (EN, ES, 375 px). Pushed.

### Session 42: build safety, a cache for word-pattern counts (2026-11-24)
- The `theme_counts` scan (Emerging, Supply chain, Countries, homepage "Cooling down") once hit Supabase's statement timeout during a Vercel build. New `pipeline/sql/schema_theme_cache.sql` (already run): `theme_counts_cached()` returns stored rows while the data version (highest paragraph id + number of filings) is unchanged, and counts once otherwise. Visitors cannot touch the tables; at most 40 pattern lists are stored.
- The nightly 10-K job has a new step, `tenk_nightly.py --warm`, that recounts stale lists after new 10-Ks, so builds only read the cache. Measured: 1.17 s scan vs 0.01 s from the cache, same 177 rows.
- `web/lib/data.ts` now calls the cached function. 62 tests, type check pass; Emerging, Countries and Supply chain checked in the browser. Not pushed.
- Next: push with the owner's OK; then the next research ideas (#5 "Risk of the day", #7 RSS feeds) or the `large` group + monthly report.
- Vercel warned "75% of Deployment Storage used" (Hobby: 10 GB, free; at the limit deploys are blocked, the site stays up, nothing is charged). Main cause: 95 of the last 177 commits did not touch `web/` but each made a full build. `web/vercel.json` now skips those builds (`ignoreCommand`, builds whenever unsure).
- `docs/operations/hosting-and-independence.md`: action plan by level (green/amber/red/black), plan B Cloudflare + OpenNext, plan C Netlify, and a table of what runs where.
- Site runs on its own: new `pipeline/job_watch.py` (in the daily 8-K and nightly 10-K jobs) fails the run, so GitHub emails the owner, when another job is late; new weekly cloud backup (`backup-weekly.yml`, `backup.py --db-only`, 8.3 MB zip, kept 90 days) replaces the laptop task. Needs the owner's one-time setup: `pipeline/sql/roles_backup.sql` + secret `BACKUP_DATABASE_URL`.
- Owner to do in Vercel: Deployment Retention Policy to the shortest values; check "Automatically expose System Environment Variables" is on.
- `docs/owner-todo.md`: one list of things only the owner can do (Vercel settings, monthly check, LinkedIn decisions).
- **"Risk of the day"** (research idea #5), top of "Right now" on the homepage, EN + ES: one risk a day, chosen by the UTC date from a rotation of topics and word themes (a cybersecurity 8-K on the newest day wins). Headline from live numbers, reviewed explanation, two bars, one link. No AI text, so no AI label. `lib/daily.ts` (5 tests), `lib/daily-copy.ts`, `components/RiskOfDay.tsx`, `getToday()` cached 1 h. Checked EN desktop and ES 375 px (topic and theme cards); `next build` passes. Not pushed. Later: an archive page, a share image per day.
- **Atom feeds** (research idea #7): `/feeds/alerts.xml`, `/feeds/company/<TICKER>.xml`, `/feeds/topic/<slug>.xml` (from the alerts) and `/feeds/8k/<item>.xml` / `all.xml` (risk 8-Ks of EVERY US company, the free version of paid alert tools). No account, no email. New `/feeds` page (EN + ES) with Copy buttons (falls back to selecting the address when the browser blocks the clipboard), "RSS" link in the footer and on each company page, feed links in the page metadata so readers find them. `lib/feeds.ts` (4 tests), `lib/feed-data.ts`. Unknown names give 404. Checked: valid XML, item filter correct (4.02: 17, 2.05: 10, 1.02: 39 entries), EN desktop + ES 375 px; `next build` passes. Not pushed.
- **"Common wording vs specific" badges** (research idea #8) on every company page, EN + ES. `pipeline/commonness.py` compares each latest-10-K paragraph's meaning vector with every other company's (3 s for 4,644 paragraphs): "Common wording" = 10+ other companies have one at similarity ≥ 0.80 (584 paragraphs; the standard cybersecurity paragraph: 52 companies), "Specific" = best match at any other company < 0.75 (1,435). Thresholds from measured percentiles. Table `paragraph_commonness` (`pipeline/sql/schema_commonness.sql`, already run), refreshed in the nightly job after new vectors. Company page: badge per paragraph, a filter (All / Specific / Common wording) and a one-line method note ("describes wording, not how serious"). Dropped the names/numbers count: a capital-letter rule mostly counted words like "Board". Checked NVDA (new Groq/OpenAI paragraphs = specific) and AAPL in ES at 375 px; build passes. Not pushed.
- **Sentence-level redline** (research idea #9) on company pages, EN + ES. `lib/sentences.ts` (3 tests) splits both years into sentences (keeps "Inc.", "U.S." inside one sentence) and matches them by shared words, best pair first: each sentence is New, Removed, Expanded / Tightened (same sentence, at least 20% and 4 words longer/shorter), Reworded or Same. No AI. Every rewritten card now shows a one-line summary ("1 new sentence · 1 expanded · 1 reworded"); open cards have three views: Word changes, By sentence (label per sentence, word marks inside edited ones), Side by side. On phones the label sits above the sentence. Checked NVDA (EN desktop) and AAPL (ES 375 px), no overflow, no console errors; 74 tests and type check pass. Not pushed.
- **8-K explainer cards** (research idea #10) in the homepage "Right now" feed, EN + ES. Picking an event type (e.g. 4.02 "Past financial statements can't be trusted") opens a card: what it means, why it matters, what to look for in the filing, how many we saw in the checked days and their share of all 8-Ks, and a link to Investor.gov's "How to read an 8-K". Every event chip has a one-line tooltip. Text written by hand from the SEC's 8-K instructions (`lib/event-explainers.ts`), no AI text. Checked EN desktop and ES 375 px, no overflow or console errors; type check and lint pass. Not pushed.
- **Company event timeline** (research idea #11) on every company page, EN + ES. New `pipeline/timeline.py` reads the SEC's free submissions file per company (one request each, 5 per second) and stores every 10-K, 10-Q and 8-K since 2023 in `company_filings` (`pipeline/sql/schema_timeline.sql`, already run): 3,550 filings for the 58 companies. Runs in the nightly job (new step). The page shows one lane per kind (annual, quarterly, risk 8-Ks in heat red, results, leadership changes, deals and debt, other news), lanes can be turned off, and picking a dot (or Older / Newer) shows the date, the 8-K items in plain words, for our 10-Ks the risk-section change counts, and a link to sec.gov. No prices; "filed on", never "caused". `lib/timeline.ts` (2 tests). Checked NVDA (EN desktop) and SMCI (ES 375 px: the 2024 listing and auditor events show), no overflow or console errors; 76 tests and `next build` pass. Not pushed.
- **"Risk in 30 seconds"** cards at the top of every company page, EN + ES (owner's idea: a plain synopsis before the detail). The company's 4 most-written-about risks, each with a heat thermometer, a trend tag (Growing / Updated / Steady), What it is / Why it hurts (topic explainers), one real quote (new text first, never the same paragraph twice), new + rewritten counts vs last year, and the share of all companies adding text on it. `components/RiskSnapshot.tsx`.
- **AI "In short" line** per card: `pipeline/risk_summary.py` (one call per company, `SUMMARY_MODEL` = the report's model and quota) writes one plain sentence per top topic in third person, each topic a different point. Code keeps a line only if it is for a requested topic, 25–260 characters, and every number appears in the company's own paragraphs. `inputs_hash` skips unchanged inputs. New table `risk_summaries` (`pipeline/sql/schema_risk_summary.sql`, already run); new nightly step. An AI note sits under the cards. Checked NVDA EN + ES in the browser. Not pushed.
- Next: owner reviews the wording on a few companies; maybe the same cards on topic pages (one per risk across all companies).
- **Risk pages for every topic** (`/topics/<slug>`, EN + ES; supply chain keeps its deeper page) with the same "Risk in 30 seconds" idea: a summary card (illustration, thermometer, AI "In short" across companies, What / Why, companies writing about it vs adding new text, one real quote) and **"What each company says"**: each company's checked line on that risk side by side, most paragraphs first, "Show all". Every topic on `/topics` now links to its page; sitemap lists them. `components/TopicSnapshot.tsx`, `getTopicSnapshot()`.
- Topic lines: `pipeline/risk_summary.py --topics` (also runs after the companies in the nightly step) writes one or two sentences per risk ONLY from the checked company lines plus code-made counts; same number check; prompt forbids "most/many" (must use the counts, e.g. "47 of 58") and "record/ever". Table `topic_summaries` (already run). 16 of 22 topics have one; health crises has too few company lines. `next build` passes; checked cybersecurity (EN), supply chain, health crises (ES, 375 px, no overflow). Not pushed.
- **Better example quotes** (risk pages and `/topics`): `topic_examples` (schema_views.sql, already run) now also scores focus (each extra topic label +3) and whether the paragraph NAMES the risk near its start (`topics.quote_hint`, regexes in `pipeline/topics.py` QUOTE_HINTS, written by `load_db.py`: first 250 characters 0, later +3, never +6). Health crises went from a Microchip supplier paragraph to Microsoft's pandemic paragraph. Query 0.3 s.
- **Smaller deployments** (2026-11-24): Vercel's free 10 GB of deployment storage was full (each deployment kept ~300 MB, mostly ~1 MB per pre-built company page x 2 languages). Now only the main pages are built ahead of time (`web/lib/prebuild.ts`): 14 companies (homepage popular + first 6 suggested pairs), 6 comparisons, 20 newest alerts; all risk pages still pre-built. The rest are built on the first visit and kept. Server output 229 â†’ 105 MB. Checked: on-demand company/compare/alert pages load (first visit ~0.2â€“0.8 s locally, then cached), unknown tickers still 404; `next build` passes. Not pushed.
- **8-K reader agent** (2026-11-25, decision 012): the first real AI agent in the project. `pipeline/event_reader.py` + `llm_client.run_agent` (tool loop; the final answer is checked by code and sent back to fix if wrong). Tools: list/read the 8-K's documents, search the last 10-K before the event. Saves what happened, why it matters and "did they warn about it before?" (yes/partly/no) with exact quotes, EN + ES, in `event_readings` (`schema_event_readings.sql`, already run). Company timeline: "Read by AI" date chips, the reading under the picked 8-K, and "How the AI read it" (the agent's steps). Model `gemini-3.1-flash-lite` (3.5-flash: only 20 free calls a day). First run: 29 8-Ks read, avg 4.3 steps. New nightly step (8 per night). 6 new pipeline tests; 31 pipeline + 76 web tests pass; checked MPWR (EN desktop) and CSCO (ES 375 px), no overflow or console errors. Not pushed.
- Next: watch the first nightly run; about 47 older 8-Ks left (read 8 per night); maybe show readings in alerts and on the homepage feed.
- **Heat colours easier to tell apart** (owner's request): warm and hot looked the same on the risk cards. Steps 3-5 are now violet, fuchsia, deep pink (`globals.css`); the thermometer fills the whole tube at very hot and has one tick per step; each risk card shows the heat word in a solid chip. Checked NVDA (EN) and `/es/topics`.
- **First specialist agents**: `.claude/agents/pre-push-reviewer.md` (bugs + CLAUDE.md rules, runs tests) and `.claude/agents/bilingual-copy-checker.md` (EN/ES meaning, plain words, Latin American Spanish, no AI tone). Tested on the 8-K reader commit; fixed what they found: the nightly agent step now runs only when 8-Ks wait (`event_reader.py --count`, light install), whole-number check also on the "warned" lines, a 10-K with no paragraphs counts as none, failed tool calls hidden in "How the AI read it", non-breaking hyphen in 8‑K/10‑K in AI text. A mistake while fixing the hyphens in the 29 saved rows wiped "10" from 48 sentences; all were "10-K" in the "warned" lines, restored and checked (0 damaged left). Not pushed.
- **AI quality auditor** (agents roadmap P1): `pipeline/ai_audit.py`, 3 batched calls a night with `AUDIT_MODEL = gemini-3.5-flash` (stronger and different from the writers; its 20-a-day quota is otherwise unused) re-check a random sample of topic labels, "In short" lines and 8-K "warned before?" answers against the same source: ok / doubtful / wrong + reason, checked by code, saved in `ai_audits` (`schema_ai_audits.sql`, already run). Never changes or hides anything: doubtful/wrong rows are the owner's review list. Methodology page: "AI checks AI" section (EN + ES). First test: 8 labels, 1 wrong + 1 doubtful. Nightly step added; first saved run tonight (quota used up today). Reviewed by both specialist agents; fixes applied. 34 pipeline tests pass. Not pushed.
- Next: look at the first doubtful/wrong list; S3 free-tier guardian; then P2 supply-chain mapper.
- **S3 `free-tier-guardian`** (specialist agent, `.claude/agents/free-tier-guardian.md`): measures GitHub Actions minutes, Gemini worst-case requests per model + quota errors in logs, one Vercel deployment's size and build rate, Supabase size; verdict OK / Watch / Act now. CLAUDE.md: run weekly and before adding a job. First run: Watch. Actions 47 of 2,000 min; Supabase 37 of 500 MB; no quota errors in 7 days; `gemini-3.1-flash-lite` is shared by the report, summaries, 8-K reader AND the website Analyst (worst case ~443 of 500 a day); one deployment ~180 MB, so ~55 fit in 10 GB. Instructions fixed after the test (stricter log pattern, count `web/` commits not all commits, hide DB address on errors).
- Next: owner checks Vercel Usage + AI Studio limits; maybe give the website Analyst its own model; P2 supply-chain mapper.
- **Website Analyst gets its own model first** (from the guardian's finding): `web/lib/llm-client.ts` now tries `gemini-3.6-flash` (used by nothing else) and, when its daily quota is used up, falls back to `gemini-3.1-flash-lite` (skipped for 1 h after a daily-limit error). Measured: 3.6-flash has only **20 free requests a day** (Google's 429 says `quotaValue: 20`), so it covers ~10 questions; the shared model still carries the rest. Thinking is now off (`thinkingBudget: 0`): with it on, flash models cut the JSON (`MAX_TOKENS`) and took 10–50 s (eval: 8 writer fallbacks). 3 new tests (fake fetch). Not pushed.
- Analyst daily cap lowered from 150 to 110 questions (owner's choice): the shared `gemini-3.1-flash-lite` worst case drops from ~423 to ~343 of 500 a day (~69%).
- **P2 Supply-chain mapper agent** (decision 013): `pipeline/supply_mapper.py` reads each company's latest 10-K risk section with a `find(words)` tool and lists NAMED suppliers, factories, customers, materials and places, each with dependency (only source / relies on it / named), a role in EN + ES and an exact quote. Code checks every link (quote real, name in it, no invented numbers, no generic names, places must be about supply, "sole" lowered when the quote does not say it); bad links go back once, then are dropped and counted. New tables `supply_maps`, `supply_links` (`schema_supply_map.sql`, already run); nightly step (light install, at most 10 unmapped 10-Ks). Site: company page "Who and what it depends on", supply-chain page "Who depends on whom" (bars of companies per name, filter by kind, quotes), places and materials in Spanish. Backfill: 29 of 58 companies (Google "503 busy" for hours), 58 links; most named China (7), Taiwan (6), TSMC (3); Intel names ASML as its only EUV supplier. Shared quote checks moved to `pipeline/text_check.py` (light install). Reviewers: bilingual fixes applied; pre-push found the nightly import bug, fixed and checked in an isolated install. 44 pipeline + 83 web tests, `next build` pass. Not pushed.
- Next: the nightly job maps the other 29 (~3 nights); then maybe the AI auditor samples supply links; Item 1 (Business) text would name more suppliers.

### Session 43: fixes from the AI auditor's first review list (2026-11-27)
- First audit (25 Nov, 17 checks): 12 ok, 2 doubtful, 3 wrong. Last night's audit saved nothing (Google 503 busy).
- **Nike 8-K (2.05, severance):** reader said "partly warned" from a paragraph about keeping key staff. Prompt rule: a nearby subject is "no", not "partly"; new code check rejects "yes" when the explanation says the 10-K did not warn (not used for "partly": 9 of 23 good "partly" answers say "does not specifically mention"). Re-read: now "no".
- **Dell "In short" (financial):** joined two paragraphs into a false "lose money if it stops buying back shares". Prompt rule: every cause and effect from ONE paragraph; separate points → write about one. Rewritten: "could lose money if the value of its investments ... declines".
- 3 new tests (50 pipeline tests pass). Not pushed.
- Next: the label findings (sales channels counted as supply chain; Dell's geopolitics and regulation-legal lines repeat cybersecurity and climate, a labelling issue).
- **Topic labels** (auditor's label findings): three "not" notes in `topics.py` (+ decision 002): supply chain is not sales channels / resellers / internet access; geopolitics is not cyberattacks; regulation-legal is not tax laws. New `pipeline/relabel.py` labelled again only the 214 suspect paragraphs (22 batched requests, labelling model): 144 changed (supply-chain removed 74 times, regulation-legal 37). AAPL resellers, GOOGL internet access and TXN tax paragraphs fixed. Labels live in the database; the local topic JSON files still hold the old ones.
- **"In short" topic pick:** a topic is skipped when every paragraph already feeds a bigger topic AND none names it in the first 250 characters (Dell's cyberattack paragraph mentioned "geopolitical conflict" at the end and got a second cyber line under geopolitics). Lines for topics no longer picked are deleted (topic pages list every saved line). 3 new tests, 53 pipeline tests pass. Dell redone; 47 other companies get new lines in tonight's nightly step.
- Found: 43 of 58 latest 10-Ks have under half their paragraphs labelled (2,804 unlabelled; Dell 5 of 83), because only new/changed paragraphs go to the AI. Owner to decide whether to label the rest (~281 batched requests on the labelling model's own quota).
- **Labelled the missing paragraphs** (owner's request): they were never labelled, not new. Unchanged/minor paragraphs reuse last year's labels (decision 001), but last year's were never labelled. `relabel.py --missing` (skips what another worker already did; `--reverse` for a 2nd worker from the other end): two workers in parallel, ~230 batched requests on the labelling model. 2,804 → 14 left (Google gave no valid answer). Every latest 10-K is now 97–100% labelled (Dell: 5 → 83 paragraphs). Heat is unchanged (it counts only new paragraphs); "most-written-about" topics and company counts change. Tonight's nightly step rewrites the "In short" lines for almost every company.

## 2026-11-28: Shorter homepage
- Shipped: visitors said the homepage was too long (above all on a phone) and did not say what the site does. Home is now 6 short blocks: a plain question + one sentence, how it works in 3 steps, start here, two headline numbers, the 4 newest events, links. On a phone: ~20,600 px → ~4,600 px tall, ~2,000 → ~435 words.
- The long parts moved to new pages: /companies (company list + compare) and /events (live 8-K feed, risk of the day, just filed). Old /#companies and /#events links now point there.
- Next: decide whether to delete or re-use the components Home no longer shows (scroll film, inside-one-report, guess cards, company grid, page previews).

## 2026-11-28 (later): Cream redesign (owner's brief, Direction A v2)
- Shipped: new look across the whole site: cream paper, ink text, thin rules instead of boxes, one-hue heat colours used only on data, Newsreader + IBM Plex Sans + Plex Mono. No shadows, gradients, purple or yellow. Heat text always uses a shade that passes 4.5:1.
- Homepage = exactly the brief's parts: hero with Nvidia's paragraph wall, four numbers, top 4 hottest risks, find a company | just filed, footer index. Header: wordmark, 4 links, search, EN/ES (bell, badge, chapter rail and hidden menu removed).
- Pages: /risks (was /topics), /companies, /now (was /events), /method (was /methodology), with permanent redirects from the old addresses. Every old homepage section moved to one of them. No number changed.
- Checked: contrast script on every main page (EN/ES), no sideways scroll at 390/768/1440, 83 tests, build OK.
- Next: owner adds a byline name in site.config.json ("author") if wanted; run Lighthouse on the live site; push after pre-push review.

## 2026-11-28 (night): design line saved + proposal
- Owner loved the cream redesign and asked to keep this line: saved as the rule (docs/design/brief.md status, docs/design/cream-brief.md, memory). Corners now 2px site-wide.
- Studied Our World in Data, The Pudding, Pew, Stripe Press for ideas. Proposal for tomorrow: docs/proposals/2026-11-29-what-to-build-next.md (main idea: a dated "Findings" stream built from our own numbers, no AI, €0).
- Not pushed: 05f40e1 and this entry (unattended run rule).

## 2026-11-29: Findings list on /now
- Shipped: "Findings" (proposal 2026-11-29 main idea) at the top of /now, EN + ES. A dated list of one-sentence discoveries built from numbers we already have: cyber incidents (8-K 1.05), 8-K kinds reported by 2+ companies in the last 7 checked days, new 10-Ks that changed their risk section, rising and fading word themes. Each row: date + type label, the sentence, a source line, one link. Template text, no AI, €0, no new job.
- `lib/findings.ts` (5 tests), `lib/findings-copy.ts`, `components/Findings.tsx`. Bilingual checker's fixes applied (singular forms, "cyber incident" not "cyberattack", 3.01 = listing notice, "(en inglés)" on sec.gov links). 88 tests, type check, lint, `next build` pass; checked EN desktop and ES 375 px, no overflow or console errors. Not pushed.
- Next: decide if the homepage gets a "Latest finding" line; smaller proposal ideas (source line under charts, "Updated" stamps).

## 2026-11-29 (later): live check + independence fixes
- Live: Findings shows on /now (EN + ES); main pages answer in 0.3–0.8 s (ADI 2.5 s on first visit).
- Found: the nightly job's database user could not use the `extensions` schema (where the vector type lives), so the search-vector step failed on 25 Nov and 71 newest paragraphs had no vector (missing from search and the wording badges). Fixed with the owner's OK: `grant usage on schema extensions to tenk_loader` (saved in `pipeline/sql/roles_tenk.sql`), vectors made (0 left), badges refreshed.
- GitHub starts scheduled jobs late or skips them (28 Nov: daily jobs ~8 h late, a 9 h gap in the hourly job), which gave a false "late" alarm. `job_watch.py` limits now 36 h (daily jobs) and 10 h (hourly job); new test. 51 pipeline tests pass.
- Google's AI was often "busy" (503): the AI audit saved nothing on 26 and 28 Nov. Nothing breaks; the step skips that night.
- Next (owner's decision): an outside free timer that starts the GitHub jobs on time (needs an account).
- Hand-over: aa6775b passed the pre-push review (OK to push) but is NOT pushed (unattended run rule). Push it next session with the owner's OK. PC shut down automatically at the owner's request.

## 2026-11-29 (evening): failure emails fixed for the long term
- Sunday backup failed: "permission denied for table ai_audits" (role script not re-run after a new table). Now `backup_reader` gets read access to future tables automatically (default privileges + BYPASSRLS, applied to Supabase); `backup.py` skips any table whose name looks secret, so this stays safe. Backup re-run on GitHub: success (25 tables).
- Saturday 8-K "failure" was the job watcher's false alarm; the 36 h / 10 h limits are now pushed. Watcher says all jobs on time.
- Vercel emails (23, 25 Nov) were older: one build error and deploy throttling; the "skip builds without web changes" rule handles that (today's push was skipped as expected, site 200).
- Pushed aa6775b, 51a4b73, 4ec6a40 after the pre-push review (OK). Next: free outside timer for on-time GitHub jobs (owner's decision).

## 2026-11-29 (night): on-time timer for the GitHub jobs
- Shipped `timer/`: a Cloudflare Worker (free, 1 cron trigger every 10 min) that starts the jobs on time with GitHub's `workflow_dispatch`. Schedule in `src/schedule.ts` (3 tests); one retry, not on 4xx. Token: fine-grained, this repo only, Actions read/write, expires 2027-11-29, stored only as a Cloudflare secret (survives redeploys, checked).
- Workflows: hourly job has no GitHub schedule now (timer only; job_watch alarm after 10 h). Daily, 10-K and backup jobs keep a GitHub schedule 3 h later with a `gate` job that skips it when the timer's run already worked.
- Free-tier check: ~830-850 Actions min/month expected (42% of 2,000); Cloudflare 144 of 100k requests/day. Pre-push review OK; pushed.
- Next: confirm Monday 30 Nov 09:00 UTC run was started by the timer (event `workflow_dispatch`).

## 2026-11-29 (late): fewer paid minutes
- Measured: the nightly 10-K job spent most of its time waiting, not working: the AI reader step installed full PyTorch with ~3 GB of GPU packages, and Gemini "busy" retries (27 on 28 Nov) cost ~10 min.
- Fixed: CPU-only PyTorch on Linux (uv source with a linux marker; laptop unchanged); a 3-minute budget for "busy" (5xx) retry waits per step, then stop until the next night (per-minute 429 waits keep their retries, so labelling batches are not cut). 55 tests pass, reviewed, pushed.
- Checked: database 40 MB of 500 MB; repo history has no secrets.
- Owner decisions open: make the repo public (unlimited free Actions minutes); calendar connector needs write access for the token reminder.

## 2026-11-30: Vercel "failed deploy" emails fixed
- Cause: Vercel clones only ~10 commits. After 10+ pushes with no website change, the skip check (`git diff` against the last deployed commit) crashed with "bad object", so every push showed as a failed deploy (the live site was never affected).
- Fix: `web/scripts/vercel-ignore.sh` fetches the missing commit and builds when unsure; tested on a 10-commit shallow clone. Deploy 69b45dd succeeded.
- Repo cleanup for going public done (MIT license, README, personal notes in git-ignored `private/`, noreply email). Making it public is waiting for the owner's yes.
- 2026-11-30: repository made public (owner OK), secret scanning + push protection + Dependabot alerts on; first scan 0 secrets. Actions minutes now unlimited.

## 2026-11-30: "new" paragraphs that were old text (owner spotted it)
- Owner's catch on Coca-Cola vs Alphabet: KO's "new" cyber paragraph was last year's text. The 2025 report cut one paragraph mid-sentence, so the second half had no partner and was saved as "new".
- Measured on all 461 "new": 30 were old wording, 34 half old (rewritten). Fixed: `compare.py` layer 4 looks for each sentence inside last year's report before saying "new" (>= 90% -> minor, >= 50% -> changed, method "sentences", labelled fresh); `fix_sentence_matches.py` corrected the 64 rows (dry run first). 4 new tests.
- Effect: 0-4 fewer companies per risk; Taxes and Patents warm -> cool; KO 0 new paragraphs. Compare page now says "X added no new risk paragraphs this year" in that case.
- Not changed: old alerts (saved once, never rebuilt) may still quote the earlier counts.
- Review fixes: an old paragraph whose text moved into a "sentences" match is no longer "removed" (4 stale rows deleted); `load_db.py` does not copy labels to last year for sentence matches.

## 2026-11-30: thermometer heat colours
- Owner chose option D from `docs/design/previews/design-preview-risk-colors.html` and tuned it: very hot redder (not wine), bigger gaps cool/warm (1.94:1) and hot/very hot (1.85:1, plus a hue shift). Live values in `web/app/globals.css` and `docs/design/cream-brief.md`; text on warm is now ink. Checked on the local site.

## HAND-OVER for the next session (written 2026-11-30, PC shut down at the owner's request)
NOT PUSHED (4 commits: 1c4f92f, 37fa339, 41da7d7, a4b6443 + this docs commit). Run `pre-push-reviewer` on the last two code commits, then push with the owner's OK.
1. Until pushed, the nightly job uses the OLD comparison (no layer 4). After the push, run `uv run --env-file .env python pipeline/fix_sentence_matches.py` (dry run) to catch any split paragraph loaded in between; `--apply` if it lists some.
2. Timer: confirm the 30 Nov runs were started by Cloudflare (`gh run list`: event `workflow_dispatch` for 09:00 daily, 10:20+ hourly, 10:30 nightly). If 401 errors: token problem (timer/README.md).
3. Savings check: nightly 10-K run time/minutes on 30 Nov vs 28 Nov (CPU-only PyTorch, 3-minute busy budget).
4. Decide: logo and favicon still use the old brown `#9f6039` (`web/lib/logo.ts`, `web/app/icon.svg`): keep as brand colour or switch to the new warm `#ca6a2b`.
5. Old alerts are never rebuilt; a few may quote counts from before the "new" correction.
6. Google Calendar reminder (token renewal 2027-11-22) needs the Calendar connector reconnected with write access.
7. Still waiting on the owner: LinkedIn post #3, contact link.

## 2026-11-30 (later): pre-launch check
- Pushed the 5 hand-over commits (review OK); live site has the thermometer colours. `fix_sentence_matches.py` dry run: 0 to correct.
- Timer confirmed: 30 Nov jobs started by Cloudflare (`workflow_dispatch`). Nightly 10-K run 14 min (was 27 min on 28 Nov).
- Checked: 462 pages crawled (EN + ES), 0 broken. Database checks: no year gaps, no wrong matches, no "new" or "removed" with identical text, all vectors present.
- Fixed: 14 latest-year paragraphs had no topic (long paragraphs, AI listed 4+ topics, batch mode had no retry). `relabel.py` now retries such a paragraph alone; all 14 labelled.
- Logo preview with the heat colours: `docs/design/previews/logo-heat-preview.html` (owner to choose).
- Small, not fixed: MPWR/TEL bullet lists are split into one-line "paragraphs"; sector "Consumer" could be "Consumer discretionary" for experts.

## 2026-11-30 (evening): home page v3
- Home rebuilt as v3 (owner pick): headline + top 3 hottest risks on the first screen, one button ("See the hottest risks") + "or find a company" link; Risk of the day moved up; Nvidia wall moved down with "8 removed (not shown)"; numbers strip and heat legend removed from home (numbers + "free, no cookies" line now in the footer); "Just filed" counts reworded ("7 new, 25 rewritten"). Pushed after owner OK (20bf1d8); live site checked on desktop and 375 px, EN and ES, no console errors.

## 2026-11-30 (night): auditor checks what visitors see
- `ai_audit.py`: new free code check `duplicate` (two "In short" lines of one 10-K almost the same; found NVDA AI vs supply chain), new AI check `quote` (does the card's quote match its line? 4th call a night of 20 free), label and summary samples start with the home page's popular companies.
- First `quote` test: 4 of 6 cards (TSLA, KO) quoted a paragraph about something else. Cause: the card picked its quote on its own. Fix: `risk_summary.py` now asks the AI which paragraph each line is based on (`source_position`), `--sources` fills it for old lines without rewriting them, and `RiskSnapshot.tsx` quotes that paragraph.
- Owner to do: run `schema_ai_audits.sql` and `schema_risk_summary.sql` in Supabase, then `risk_summary.py --sources` (58 calls on the shared 500-a-day model). Until then the new parts skip themselves and the site works as before.

## 2026-11-30 (night): product direction + company brief
- Direction talk with the owner (`docs/proposals/2026-12-product-direction.md`, reviewed by /criterio): no change of audience, no paying; plan = fix "In short" lines (done in dff21ec) → company brief → one home line → test label copying by similarity → grow 58 → 500 for free. Notes on usefulness and how to present the site are in the same file.
- **Company brief** (step 2, first part, no new AI): two lines under the takeaway on every company page. "New this year": the 2 topics most of the new and rewritten text is about (≥ 2 paragraphs each). "Latest event": the newest risk 8-K the AI read in the last year, with "did they warn about it before?", else the newest risk / deal 8-K of the last 120 days; executive changes (5.02) left out as mostly routine. `lib/brief.ts` + 5 tests, `components/CompanyBrief.tsx`. Checked NVDA (EN) and MPWR (ES, 375 px): no overflow, no console errors; 93 web tests pass.
- **Interview questions** (brief part 2): `pipeline/interview_questions.py` asks the AI for 3 questions a candidate could ask the interviewer, from the company's checked "In short" lines (one call per company, only when those lines change). Code checks: topic sent and used once, real question in both languages (Spanish "¿…?" balanced; a stray opening "¿" on the statement is removed), length, numbers from the lines only, no "we/our/nuestro" (the candidate is not an employee yet), no shares/buying/selling/salary talk; fewer than 2 good questions = nothing saved. New table `interview_questions` (`schema_interview_questions.sql`, already run). `free-tier-guardian`: Watch; model = `QUESTIONS_MODEL` (shares the report's quota), nightly step after the 8-K reader with `--max 20` (first full run over 3 nights). Saved so far: NVDA, MPWR, KO, AAPL, INTC. 4 new pipeline tests; all pipeline + web tests pass; checked INTC in the browser.
- Pushed 5a6fcdc (pre-push review OK; fixed: failed tries remembered 7 days in `interview_question_tries`, so a failing company does not use the nightly cap). Live check: brief + questions on INTC (EN) and MPWR (ES).
- **Home line** (step 3): under "Which company are you curious about?": "Interview coming up? Read what the company itself says could go wrong." (EN + ES, copy checker OK; text proposed by /criterio).
- **Label-copy test** (step 4, `eval/label_copy_test.py` + 3 tests, no AI calls): leave one company out, copy the topics of the closest labelled paragraph at another company. Fails the bar: at similarity ≥ 0.90 only 5% of paragraphs could copy and 44% get exactly Gemini's topics (bar: Gemini vs itself 80%); ≥ 0.98: 0.4% and 58%. A 3/5-neighbour vote was worse. Decision: keep one AI call per new paragraph; growth stays slow but free. By-product idea: flag new labels that share nothing with a near twin, for the auditor.
- Next: step 5, grow beyond 58 companies for free (within the 500 labels a day).

## 2026-12-02: interview section removed
- Owner decision: the job-interview idea is dropped (too thin, questions too open). Removed the questions block on company pages, the "Interview coming up?" home line and the nightly AI step. Kept for now: `pipeline/interview_questions.py`, its tests and its two tables (nothing reads them).
- Company pages: RSS button removed (it opened raw code); feeds stay on `/feeds`.
- Next: push after owner OK; LinkedIn post #3.

## 2026-12-04: less clutter (Criterio's 5 changes)
- Company pages: one AI notice under the brief (card and supply-map notes gone); risk cards show 4 parts, "What it is / Why it hurts" behind a closed "What does this mean?" (`<details>`); "Latest event" → "Latest big event" (it only picks risk/deal 8-Ks, label + test in `lib/brief.ts`); profile → "Other risks {company} writes about", without the top 4 and the heat scale.
- Home "Risk of the day" line: "{risk}: n of total companies mention it, up/down from prev / same as last year", counted only over companies with both 10-Ks labelled (`mentionsYoY` in `lib/daily.ts` + test). Copy checker: 2 fixes applied. 95 web tests pass; checked `/` and `/company/NVDA`, EN + ES, desktop + 375 px.
- Next: owner OK + `pre-push-reviewer`, then push (6 commits waiting).

## 2026-12-05/06: "no December news?" + nightly job fixed
- Owner saw Nov 24 as the newest item: that list is 10-Ks (once a year; most of our 58 file Feb–Mar). The daily 8-K feed was fine (17 + 28 risk events on Dec 3–4 on `/now`). The live site was 7 commits behind: pushed.
- Nightly 10-K job was red every night: the 8-K reader kept retrying 2 hard 2024 8-Ks (SMCI, HPE). New `event_read_failures` table: after 3 rejected AI answers (`ValueError` only; SEC/network errors don't count) an 8-K is skipped; `--accession` still retries one by hand.
- Removed the unused interview script, tests and `QUESTIONS_MODEL`; its database tables still exist (dropping them needs the owner's OK).
- Copy checker fixes on "Risk of the day": singular/plural, clearer Spanish, "agregaron". All pushed after `pre-push-reviewer`.
- Next: check the next nightly 10-K run is green; growth step 5.

## 2026-12-06: growth step 5 starts (nightly job adds companies)
- Checked: Dec 5 nightly 10-K run green (with the 8-K reader try limit); the Cloudflare timer is fine (no hourly runs on weekends is expected).
- `tenk_nightly.py --check` now also picks up to 2 companies of `companies.csv` not yet in the database (42 left: 6 ai-hardware, 36 large), only in slots the real new 10-Ks leave free, starting at a different place each day so a failing company never blocks the rest. A growth company only starts while the night has used < 200 label calls. `free-tier-guardian`: Watch on the labelling model (typical ~210 of 500 a night, worst ~473); Supabase 41 MB → ~70 MB after all 42; no new pre-built pages on Vercel. About 21 nights to load all 42.
- Fixed: a failed comparison (out of memory on the laptop) could load an earlier run's files; the old summary is now deleted first.
- Idea for faster growth: `classify_many` (10 paragraphs a call) would cut ~104 calls to ~11 per company, but its accuracy vs single calls is not checked yet.
- Next: owner OK to push (pre-push review), then watch the first growth nights.

## 2026-12-07: About page "What makes it different"
- Wrote a plain Spanish pitch of the project for non-experts (in chat). Its one new idea went on the site: a 3-point "What makes it different" block on `/about` (only what changed vs last year; plain words EN/ES; free, checks the SEC daily). `/criterio` cut an unprovable price figure; `bilingual-copy-checker` made it "most professional tools" and named the SEC. Pushed after `pre-push-reviewer`.
- Next: watch the first growth nights (step 5).

## 2026-12-07: unslop polish pass on the homepage
- Installed the `unslop` design skill (github.com/heydamir/unslop, CC BY 4.0) in `~/.claude/skills/unslop`. Its audit said the homepage was "light slop" (already designed), so it ran in polish mode: same palette, type and layout.
- Changes: mono labels in sentence case (no uppercase + wide tracking, site-wide `label-mono`); the filled "Hot" badges became quiet heat-coloured text with a small square (the paragraph wall's square); thinner risk bars (8px); equal row heights; tabular figures; wall gaps on the 4px grid. No copy changed.
- Step-by-step video: `private/unslop-homepage.mp4` (not committed). Local dev needed a retry: the laptop had ~100 MB free RAM and the Tailwind loader crashed once.
- Second pass (owner said: skill only, no `/criterio` yet): homepage v4. The Nvidia paragraph wall is now the hero visual on a raised sheet (squares appear in reading order on load, off with reduced motion); "Hottest risks" got its own section below (title left, rows right). Headline 64px max, now 4 lines. No copy changed. Video now has 4 steps (Spacing, Type, Color and details, Layout).
- `/criterio` reviewed v4; owner approved its 3 changes: the wall's conclusion is now its title ("Nvidia rewrote or added 30 of the 103 risk paragraphs this year", wording from `bilingual-copy-checker`), the repeated sentence under it is gone, and "Risk of the day" now comes after "Hottest risks".
- Open data question from Criterio: "Risk of the day" says "14 of 14 companies mention it" next to "our 58 companies" (wrong denominator?).
- "14 of 14" explained: not data loss (backups of Nov 22, Nov 29 and Dec 6 agree). Last year's 10-Ks of 44 of 58 companies were never AI-labelled, and the year-over-year line only counts companies with both years labelled, so it covered 14. Fix: `yoyCoversSite` in `lib/daily.ts` uses that line only when it covers 90% of the companies; otherwise "36 of 58 companies added new text about it this year". Test added; EN and ES checked on the page.
- Next: label last year's paragraphs for the 44 companies (copy step for unchanged ones, AI for the rest; needs `free-tier-guardian` and owner OK); push after `pre-push-reviewer`.
- Icons: the last typographic symbols became Lucide icons (owner's icon pack is Lucide, the same set as the `lucide-react` package the site already uses). Link arrows → ↗ ← ↓, the about page ✕, the featured ★ and the alert chips ✓/+ now use the `icon-inline` utility (1em, text colour). Arrows inside data text ("12 → 15") stay as text. "←" removed from 4 EN/ES back-link strings (the icon is in the page now).
- Demo video: Higgsfield checked (free plan has no credits and a watermark), so we kept our own free path, script + Clipchamp. `web/scripts/record-demo.mjs` now follows homepage v4: paragraph wall → hottest risks → risk of the day → finder opens Nvidia → "Just filed" on /now (the "Cooling down" stop only runs in months when that block shows). Cream title cards. Output `private/linkedin/demo-2026-12-07.mp4`, 49 s, 1080x1350 (not committed). Next: owner adds captions/music in Clipchamp.
- Nightly 10-K job failed (run 47800815127): Gemini 503 on ZBRA (temporary, retried next night by itself) and a real bug in `pipeline/commonness.py`: Postgres refuses `COPY FROM` for a user under Row Level Security (`tenk_loader`). Fix: normal multi-row `INSERT`. The step now runs every night with `--if-needed` (light packages) and only recomputes when a paragraph has no result, so a failed night heals itself. Ran it locally: it filled the 45 paragraphs the failed run left. The `tenk_loader` path is only proven by the next CI run.
- Recorder fix: Playwright's `recordVideo` wrote the 540x675 page into the top-left quarter of a grey 1080x1350 frame (the Nov 24 demo had it too). `record-demo.mjs` now uses Chrome's screencast (real device pixels) and builds the MP4 with ffmpeg. English captions burned in with ffmpeg: `private/linkedin/demo-2026-12-07-captions-en.mp4` (ready to post).

## 2026-12-08: monthly report shows what moved
- The report was live since Nov 22 but read as raw 8-K counts ("95 serious events"), and 52 of those were stock exchange notices.
- `monthly_report.py`: 8-K kinds split into serious vs mostly routine (`ROUTINE_8K` = 3.01 stock exchange, 1.02 ended contract, 4.01 auditor change). New facts `eightk-up` / `eightk-down`: serious kinds whose rate per checked day grew or fell at least 1.5 times since last month (3+ reports, 5+ checked days in both months). No extra AI calls: the 8-K types are the risk kinds. Company names tidied ("VISIUM TECHNOLOGIES, INC." → "Visium Technologies"). The AI prompt now leads with what changed, never calls the 8-K total "serious", and writes Spanish decimals with a comma (also in the ES facts and on the page). `--force` remakes a final report; November and December remade (AI).
- `/reports`: "What grew or fell since last month" block; 8-K kinds in two lists (serious, mostly routine). Homepage: a "This month" line with the newest report headline under "Risk of the day".
- Tests: 3 new Python (67 total). Web type check, lint, 96 tests pass; checked EN, ES and 375 px in the browser pane.
- Next: push with the owner's OK (pre-push review); first `eightk-up/down` in a final report on Jan 1.

## 2026-12-09: risk fingerprint
- New visual (idea 7 / next-suggestions rank 3): one small flower per company, a petal per risk topic, always at the same angle. Petal length = new + rewritten paragraphs on that risk this year (square root, so one big topic doesn't flatten the rest); colour = the site's heat (share of companies that added text on it); dot = mentioned, nothing new. `lib/fingerprint.ts` + 3 tests, `components/Fingerprint.tsx` (SVG, hover title per petal, no new data or AI).
- Company pages: "Risk fingerprint" block before "Risk in 30 seconds", with the longest petals named. Compare pages: a flower in each company card, both on one shared scale, plus a one-line key. "Not a buy or sell signal" note on both.
- Checked NVDA (EN), KO (ES, 375 px), nvda-vs-amd (ES): no overflow, no console errors; type check, lint, 99 web tests pass.
- Next: owner OK + `pre-push-reviewer`, then push; maybe the flower in the companies grid tooltip.

## 2026-12-09: pre-launch review for LinkedIn post #3
- Full check before the first public post: 226 sitemap pages and 289 in-page links load, 14 main pages with no console errors, mobile 375 px, EN/ES, finder, search, analyst, link preview image.
- Security: every table has row level security, the site key can only read, privileged functions check a token or limit results, no secrets in repo or browser code, AI text rendered as plain text, npm audit clean. Low priority: `/api/search` has no rate limit (worst case slows the free database).
- Fixed: monthly report fact listed all serious 8-K kinds as examples and the AI claimed a cyberattack that never happened; "about 100 companies" (site has 64) on search/portfolio/countries; analyst fact said "no company in the database" when it meant the selected company; README up to date (64 companies, current pages). December report remade.
- Post text updated to current numbers: `private/linkedin/week-3-ready/post-text-2026-12-09.txt`.
- Next: owner posts; optional rate limit on `/api/search`.

## 2026-12-10: Right now, event links and event detail
- Bug: "See these events" under each 8-K Finding pointed to `/now#events`, the same page, so it did nothing or showed the full unfiltered list. Now it links to `#events/<type>/<from day>`; the list filters to that type and those 7 days, scrolls there, and has a "Show all days" button.
- Each 8-K event opens in place into a short fact card: company, date filed, how serious, and per type what happened / why it matters / what to look for, then the full filing on sec.gov and our company page when we have it. Before, the only link was the raw SEC page.
- Checked EN and ES in the dev server, no console errors; type check and lint pass.
- Next: owner OK, `pre-push-reviewer`, push.

## 2026-12-11: Repository tidy-up
- `docs/` grouped into `design/` (briefs + `previews/` mock-ups), `research/`, `proposals/`, `operations/`, plus a `docs/README.md` index. `MASTER_PLAN.md` moved to `docs/master-plan.md`.
- `pipeline/sql/` holds all `.sql` files, `pipeline/tests/` the unit tests (`uv run python -m unittest discover -s pipeline/tests -t pipeline`). Python scripts stay in `pipeline/`, so workflows keep working.
- Removed unused Next.js starter SVGs and empty `.gitkeep` files; `web/README.md` now describes the real site. Every path reference was rewritten.
- Checked: 67 Python tests, 102 web tests, type check, lint and build pass.
- Next: owner OK, `pre-push-reviewer`, push.

## 2026-12-11/12: last year's labels, faster 8-K fetch, /year/2026
- `relabel.py --prior`: labels last year's 10-K paragraphs (copies labels from unchanged/minor twins, AI only for the rest), for the 44 companies without them.
- `events.py`: 8-K headers fetched by 6 workers, shared limit of 8 requests/s (SEC limit is 10).
- New `/year/2026` review page: risk of the year, hotter/cooler, 8-Ks by month, rarest new sentence, what to watch.
- `pre-push-reviewer`: OK, no bugs. Small fix from its notes: the rarest-sentence query now filters body paragraphs in the database, so headings don't use up its 400 rows. Python tests, type check, lint, web tests pass; page checked in the dev server.
- Next: owner OK to push; `/year/2027` will need a new route next year.

## 2026-12-12: year page preview, "warned vs happened"
- `docs/design/previews/year-2026-preview.html`: a clickable scroll-story mock of `/year/2026` with real data (guess first, 17-risk race with two views, 10-K calendar, warned vs happened, rarest sentence, 2027 cards).
- 8-K history for our 72 companies was already in the database: `timeline.py` loads every 8-K with its items into `company_filings` each night (since 2023), so no new download was needed. 2026: 889 8-Ks, 5 serious (MPWR 4.02, NKE 2.05 twice, CSCO 2.05, AMGN 1.05). Amgen doubled its cyberattack paragraphs (6 → 12) in Feb, then reported a material cyberattack on Jul 31.
- Owner decided: risk of the year = Laws (41 of 72 added warnings); AI gets its own "fastest-growing risk" section (slope chart per company, tech vs everyone else: Apple 5 → 17, Chevron first time).
- Next session: owner reviews it. Agenda (where to publish, LinkedIn, extra "companies said vs world talked about" chapter) at the end of `docs/proposals/2026-12-year-in-risk.md`; then build the real page, checks, push.

## 2026-12-12 (night): plan and designs ready for the owner's review
- **Start here next session:** `docs/design/previews/year-2026-plan.html` (open in a normal browser). Five parts, each with a recommendation and one question: build the live page, homepage band, LinkedIn, extra chapter, bigger direction. Calendar: build Sun 13, post Tue 15 Dec.
- Extra chapter preview `docs/design/previews/year-2026-world-preview.html` ("what companies wrote vs what the world talked about"), built from `year-2026-world.template.html` with real data.
- `pipeline/world_attention.py` (prototype, no database): GDELT news volume per risk (free, no key, slow on purpose: it throttles with HTTP 429) + Wikipedia views (not used: total Wikipedia traffic fell, so almost every topic "drops"). Output `data/processed/world/attention.json`.
- Design rule found: a 10-K filed in early 2026 was written about 2025, so the fair comparison is 2025 news vs the newest 10-Ks, and 2026 news becomes a prediction for the Feb 2027 reports (checkable in public).
- LinkedIn draft (private, not committed): `private/linkedin/week-4-draft/` = 7-slide carousel PDF + PNGs + post text (~690 chars).
- To check tomorrow: the cyberattack news jump in Nov 2026 (real event or data quirk?); event names for each risk's loudest month need sources.
- Owner feedback (not final): favourite = monthly news chart (now also a LinkedIn image, `private/linkedin/week-4-draft/world-1.png`); dot chart axes made plainer; prediction "perfect"; wants the news method explained (image `world-2.png`). Data: 13 of 14 risks (pandemics refused by GDELT). Tariffs: news +436% in 2025, companies +10%.

## 2026-12-12 (day): better news sources for the "companies vs the world" chapter
- Owner: Wikipedia can never be a source; wants named, credible news sources. Wikipedia removed from `pipeline/world_attention.py` (it was never in a chart).
- New sources: **The Guardian** Open Platform (free developer key, `GUARDIAN_API_KEY` in `.env`, 500 calls/day), **Reuters, AP, BBC, CNBC** counted one outlet at a time through GDELT, and two official monthly indices: **Trade Policy Uncertainty** (Federal Reserve Board economists) and **Economic Policy Uncertainty** (Baker, Bloom, Davis). Every news number is a share of that source's articles.
- NYT developer sign-up refused the owner's email ("not allowlisted"); Google News has no API; Google Trends has no official free API (later, maybe). FRED did not answer from here.
- `pipeline/xlsx_lite.py`: reads .xlsx files with the standard library (no new install). `pipeline/world_preview.py`: builds the preview from `data/processed/world/` (the builder was missing before).
- Preview: new section 3 "Do different sources tell the same story?" (per-risk table, "x of y agree") and the official indices; method section lists every source.
- Findings: the Guardian agrees with GDELT on direction for 10 of 13 risks (not cyberattacks, taxes, product recalls). Energy +279% in 2026 in the Guardian too, so the spike is real. Tariffs in 2025 are now +370% (average share 2025 vs 2024, clearly defined); the old "+436%" in the plan and LinkedIn drafts must be updated.
- Next: finish outlet download, update plan page and LinkedIn draft numbers, owner review.
- Outlet download finished (GDELT throttles hard: three runs, pauses up to 60 s). Reuters and AP dropped: GDELT has almost none of their recent articles (AP: 0 in 2026). BBC and CNBC kept; cells with fewer than 30 articles in a year show "—" (BBC AI search never got through).
- Tariffs 2025 agree in all four sources (GDELT +370%, Guardian +494%, BBC +437%, CNBC +647%) plus the Fed trade index (+307%). 10 of 13 risks agree in direction across sources; cyberattacks, taxes and product recalls do not, so the page makes no claim on them.
- Plan page and private LinkedIn images (`world-1.png`, `world-2.png`) updated with the new sources. Not pushed: owner OK + `pre-push-reviewer` still needed.

## 2026-12-13: world chapter design round
- Heat colours on the monthly small multiples (warm = louder, blue-grey = quieter): owner loved it; also in `world-1.png`.
- Chart 3 (do the sources agree?) went table → heat-map table (rejected: "too many colours") → dot chart (rejected: unclear) → 3 options page `docs/design/previews/year-2026-sources-options.html`. Owner picked **C**: tariff bars per source (+ Fed index), then a count of risks where all / most / no sources agree.
- Next: owner answers the 4 plan questions (live page, homepage band, LinkedIn Tue 15, world chapter timing).

## 2026-12-13 (evening): live /year/2026 page
- Shipped (local, not pushed): /year/2026 rebuilt as the scroll tour from the approved preview, EN+ES, live data: hero count + risk of the year, guess quiz, AI spotlight (slope chart, tech/rest), 17-risk race, 10-K calendar, warned vs happened (8-K lanes + pairs), rarest sentence, what to watch. Homepage band until 31 Jan.
- Reviews: Criterio (5 fixes: band as one question, empty warned pairs, cut-off names, ES errors, counters showing 0 without JS) and bilingual-copy-checker; all applied.
- Next: owner checks the page, then push (pre-push-reviewer first); Mon 14 re-check carousel numbers; Tue 15 LinkedIn post; ~21 Dec /year/2026/world.

## 2026-12-14: news chart on the year page + carousel from the page
- Shipped (local): "How loud each risk was in the world's news" (monthly small multiples, heat colours, loudest month) is now section 4b of /year/2026, EN+ES. Data: `pipeline/world_export.py` copies the GDELT snapshot (fetched 2026-12-12) to `web/lib/world-news.json`; `newsYear()` in `lib/year.ts` (tested) gives the % and peak month.
- LinkedIn carousel (private): `private/linkedin/week-4-page-carousel/`: `shoot.mjs` screenshots the live page sections, `build.mjs` cuts them into 1080×1350 slides + PDF.
- Numbers changed since the draft post text: 77 companies, AI +34%, laws 45 of 77.
- Next: push (pre-push-reviewer first); after deploy re-run shoot.mjs + build.mjs so slide 6 comes from the live page; fix post text; Tue 15 post.

## 2026-12-17: nightly 10-K fix (HPE)
- Fixed: HPE's new 10-K writes each supply-chain risk as a full-paragraph "•" bullet; `paragraphs.py` glued all 8 to their intro (12,577 chars), so the health check blocked HPE and the nightly job failed since Dec 15. Bullets are now glued only while the paragraph stays under 8,000 chars (only HPE, V, ACN, SPGI, BLK change, +1 paragraph each). Test: `pipeline/tests/test_paragraphs.py`.
- Next: owner OKs the push; the next nightly run should load HPE.

## 2026-12-18: soft retry for the hourly 8-K check
- Fixed: one hourly run failed today (18:20 UTC) because the SEC feed timed out. `events_live.py` now tries the feed 3 times (waits 30 s, then 90 s). If EDGAR is still down and the last good run was under 3 hours ago, it logs a GitHub warning and exits OK (the next hour catches up). After 3 hours of failures the run turns red again.
- Next: owner OKs the push.
- Vercel emailed (15 Dec): 75% of the free 200,000 ISR writes used; at 100% the site is PAUSED. Cause: page caches renewed every hour (every 5 min on the homepage and /now) while data changes about once a day. Now two cache profiles in `web/next.config.ts`: `daily` (6 h) for all data, `live` (15 min) for the 8-K feed and job status. Build shows homepage 15m, company pages 6h.
- Next: owner checks Vercel Usage (ISR writes number and reset date); if still too high, on-demand refresh (the nightly job tells the site to renew, cache 1 day+). free-tier-guardian should also check ISR writes.
- Gemini caps lowered (free-tier-guardian): website Analyst 110 → 50 questions a day (shared flash-lite model worst case 400 → 280 of 500); nightly labelling GROW_LABEL_CAP 200 → 150 and supply mapper 10 → 5 10-Ks a night (other flash-lite worst case 473 → 398). Growth to new companies may take a few more nights.

## 2026-12-19: /year/2026/world extra chapter
- 8-K retry note in `docs/to-review.md` was stale (fixed on Dec 5–6 by `event_read_failures`); removed.
- Shipped (local): `/year/2026/world`, EN+ES, from the approved preview: hero with a data-built "short answer", scatter (2025 news vs newest 10-Ks), tariff bars per source + Fed index (option C), agree tally, official indices, prediction for the 2027 10-Ks, method tables. Linked from the news section of `/year/2026` and in the sitemap.
- Data: `pipeline/world_export.py` now also exports Guardian/BBC/CNBC yearly shares (≥30 articles a year) and the two official indices to `web/lib/world-news.json`. Counting in `web/lib/world.ts` (tested).
- Prediction uses only risks where most news sources agree on the 2026 direction, so cyberattacks (unverified Nov jump, sources split) is out: up = energy, AI, supply chain; down = tariffs, workers, taxes.
- Reviews: Criterio (hero answer, conditional tariff title) and bilingual-copy-checker (ES wording, 10‑K hyphen, removed unbacked GDELT claim), applied. Fixed a CSS class clash (`.ys-bar`) that drew the bars in the header.
- Next: owner checks the page; then `pre-push-reviewer` and push. Mobile: scatter labels are small on phones (check).
- Later (19 Dec): phone layout for the dot chart: on screens ≤640px a narrower chart with a number in each dot (touching dots merge, e.g. "4·5") and a numbered list with both % below. Fixed two more CSS class clashes (`.ys-key`, `.ys-num`). LinkedIn idea parked for Mon 21 Dec in `docs/owner-todo.md`.
- Hand-over: `df2b9e8` (phone dot chart) passed `pre-push-reviewer` (OK, one cosmetic note: a dot between two groups joins only the first group) but is NOT pushed; owner OK needed. Laptop shut down after this session.

## 2026-12-23: bank market risk page (local, not pushed)
- Shipped (local): `/bank-market-risk` (EN + ES) for JPM, GS, BAC, WFC, MS and C: VaR tables from the FY2025 10-Ks (average, low, high, period-end by risk type, 2025 and 2024), average total VaR change, the report sentence that explains it, and new / rewritten / removed text in the market risk section. Linked from /method.
- Data: `pipeline/market_risk.py` reads each table row by code, checks components + diversification = total (failed tables are blanked), and writes `web/lib/market-risk.json`. Tests: `pipeline/tests/test_market_risk.py`, `web/lib/market-risk.test.mts`.
- Findings: no bank writes VaR in Item 7A (all point to the MD&A; Wells Fargo to its Exhibit 13). Confidence is 95% (JPM, GS, MS) or 99% (BAC, WFC, C); all use a 1-day holding period. WFC changed its risk-category allocation in Q2 2025. BAC and WFC give no reason for their change in the text.
- Next: owner OK for push; `pre-push-reviewer` and `bilingual-copy-checker` before push; check the page on the live site after deploy.
- 2026-12-24, after `pre-push-reviewer`: Spanish notes and horizon translated, "Changed" column added, JPM's headline Total VaR now sum-checked, BAC marked "no cause", Citi section start and "removed" count fixed.
- 2026-12-24, after `bilingual-copy-checker`: plain explanation of VaR in the intro, corrected total-VaR and table descriptions, Goldman credit-spread note, Latin American Spanish terms, dates and lang tags.
