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

### What comes next
- Write the cleaning + hash function myself (`pipeline/normalize.py`).
- Basics: what an API is, what an LLM is, what tokens are.
- Download Apple's last two 10-Ks with edgartools and extract Item 1A.
