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
