# Learning log

One entry per session: what we did, what I learned, and what comes next.

---

## 2026-11-14 · Sprint 1, Week 1 · Session 1: Project setup

### What we did
- Read the project plan (`MASTER_PLAN.md`) and the working rules (`CLAUDE.md`).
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
I discovered I'm a complete Python beginner, so we slowed down. Noted in `MASTER_PLAN.md` and `CLAUDE.md`: every new step starts with a short lesson.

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
| [calibration/AAPL_2025_2026.md](calibration/AAPL_2025_2026.md) | 20 pairs near `MINOR` (0.95), 8 near `CHANGED` (0.50), 8 "new" paragraphs with their closest old one, each with a word diff and tick boxes | Be the judge: tick the boxes, then choose the thresholds |
| [decisions/002-topic-list.md](decisions/002-topic-list.md) | **Proposed** list of 15 topics + `other` for the LLM | Accept, change or reject; answer the 3 questions |
| [linkedin/week-1-draft.md](linkedin/week-1-draft.md) | Demo recording script + post #1 draft | Rewrite in my words; post only when I can explain every number |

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
