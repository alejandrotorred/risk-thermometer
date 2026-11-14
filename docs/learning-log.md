# Learning log

One entry per session: what we did, what I learned, and what comes next.

---

## 2026-11-14 · Sprint 1, Week 1 · Session 1: Project setup

### What we did
- Read the project plan (`MASTER_PLAN.md`) and the working rules (`CLAUDE.md`).
- Checked my tools: git, gh, Python 3.13, Node.js 26 and npm are installed. `uv` is missing.
- Created the folder structure: `docs/`, `pipeline/`, `web/`, `eval/`, `.github/workflows/`.
- Wrote a first `README.md` and a `.gitignore`.
- Initialized git and made the first commit.

### Concepts I learned
- **git:** tracks every version of my files on my computer. A *commit* is a saved snapshot with a message.
- **GitHub / gh:** GitHub stores my repository online. `gh` is the command-line tool to talk to GitHub.
- **.gitignore:** a list of files git must never track. `.env` is there because it will hold secret API keys.
- **.gitkeep:** git does not track empty folders, so we put a small empty file inside to keep them.
- **uv:** a fast tool that installs Python packages and keeps each project's packages separate (a *virtual environment*).

### What comes next
- Install `uv`.
- Basics: what an API is, what an LLM is, what tokens are.
- Download Apple's last two 10-Ks with edgartools and extract Item 1A.
