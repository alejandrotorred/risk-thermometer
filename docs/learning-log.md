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
