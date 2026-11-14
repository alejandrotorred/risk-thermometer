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

### What comes next
- **Review `pipeline/normalize.py` line by line** until I can explain every line. Especially steps 2–4 (`re.sub` patterns).
- Answer key for the last question: with only `.lower()` + `return`, `normalize('  Fiscal 2025   RESULTS  ')` gives `'  fiscal 2025   results  '` (spaces still there).
- Basics: what an API is, what an LLM is, what tokens are.
- Download Apple's last two 10-Ks with edgartools and extract Item 1A.
