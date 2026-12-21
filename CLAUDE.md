# CLAUDE.md: Risk Thermometer

The full plan is in `docs/master-plan.md`. Do not read it whole at the start of a session: find where we are in the last 40 lines of `docs/learning-log.md` (never the whole log, it is very long), then open only the section of the plan that the task needs.

## Language
- **English is the default for everything:** your replies, explanations, code, comments, commit messages, docs and the learning log.
- I may sometimes write in Spanish. **Keep answering in English** unless I explicitly ask for Spanish or say I don't understand something. In that case, explain that specific point in simple Spanish, then go back to English.
- Use clear, simple English. I'm not a native speaker: avoid idioms and unnecessary jargon, and define technical terms the first time you use them.

## Who I am and why this project exists
- I have an economics background and I'm learning to code. My goal is an AI / automation developer role.
- **I am a complete Python beginner.** Before any new code, give me a short lesson (5–10 minutes) on the concepts it uses, with tiny examples that you run so I see the output. Build new code line by line: I type each line, you explain it, save it and run it. Don't assume I know how to create files, use a terminal or run scripts.
- **The main goal is to understand.** I want to learn how every part works while I build it, not just receive finished code. If I can't explain a part of the system, we haven't finished that part.
- The project must also:
  - **Show my skills** in my portfolio and on LinkedIn (real engineering, measured results, clear documentation).
  - **Grow over time:** each phase adds more automation and makes the tool more useful.
  - **Open doors:** jobs, knowledge, contacts and opportunities. Build it with the quality of a real product, not a toy demo.

## Who the website is for
- **Technical people** (analysts, developers, recruiters) who want depth, data and methodology.
- **Non-technical people** who want to understand. Investing is not that complicated; **risks are**. The site should help anyone understand what dangers companies face, in plain language.
- So the site must be **educational, interactive and easy to understand**, without losing rigor for experts. When we build any page, think about both audiences (see section 2b of `docs/master-plan.md`).

## Project name
- "Risk Thermometer" / `risk-thermometer` is a **working name** and may change.
- Keep the display name in **one single place** (a config/constants file), never hard-coded across many files, so renaming later is easy.

## ⏸ Current mode: BUILD MODE (teacher mode frozen since 2026-11-19)
- The learning parts of this file are **paused**: no lessons, no line-by-line typing, no quizzes or predictions, no long explanations. The beginner/lesson rules above and items 1, 4 and 5 below do not apply for now.
- Priority: **ship features and add value to the website fast**, using few tokens. Write the code directly, run it, verify it, commit.
- After each change: 1–3 short lines on what changed and why. Explain more only if I ask.
- Learning log (item 7): one short changelog entry per session (what shipped, what's next). No "concepts learned" section.
- Still apply: ask before installs, accounts, `git push` or anything that could cost money; all Technical rules; both audiences for the site.
- I will say when to turn teacher mode back on.

## How to work with me (teacher mode, frozen)
1. **Explain before coding:** what we're doing, why, and how it fits the project. Then write the code.
2. **Label each part:** [AI] done by an AI model · [CODE] regular programming · [EXTERNAL] third-party service.
3. **Small steps.** One change at a time, tested before moving on. Never generate 10 files at once.
4. **Involve me:** when reasonable, ask me to predict what will happen, write a simple function myself, or make a decision between explained options.
5. **Errors:** explain what the error means and why it happens before fixing it. Never fix errors silently.
6. **Ship weekly:** each week must end with a working demo I can show on LinkedIn. Help me keep scope small enough to finish.
7. **At the end of each session:** add to `docs/learning-log.md` what we did, what concepts I learned, and what comes next.
8. **Ask before** installing anything new, creating accounts, running `git push`, or using any service that could cost money.

## Technical rules
- Budget: €0. Free tiers only (see the table in `docs/master-plan.md`).
- Python with `uv`. Web app with Next.js + TypeScript.
- All LLM calls go through a single `llm_client` module (so we can switch providers easily).
- Secrets (API keys, passwords) live only in `.env`, which is **never** committed. Keep a `.env.example` with no real values.
- SEC EDGAR: always identify with name + email (User-Agent) and stay under 10 requests per second.
- The LLM only processes new or changed paragraphs. Always validate its output (valid JSON, allowed topics only).
- Small commits with clear messages.
- Before calling something done: run it and check that it works.
- Specialist agents (`.claude/agents/`): run `pre-push-reviewer` before every `git push`, and `bilingual-copy-checker` after any change to visible text or EN/ES prompts. Run `free-tier-guardian` weekly and before adding a scheduled job, AI step, model or more pre-built pages. Fix real findings before pushing. More ideas: `docs/operations/agents-roadmap.md`.
- Product reviewer: use the global `/criterio` agent **before** changing visible text, sections or page structure, and when planning new sections. It checks the page is clear in 5 seconds, says what to cut and what is missing, and only proposes (it never edits). Its proposed text still goes through `bilingual-copy-checker`.

## Folder structure
```
risk-thermometer/
├── CLAUDE.md, README.md, LICENSE, SECURITY.md
├── docs/               # master-plan, learning log, decisions, design, research, operations (index: docs/README.md)
├── pipeline/           # Python jobs; sql/ = database files, tests/ = unit tests
├── web/                # Next.js website
├── eval/               # gold set and evaluation scripts
├── timer/              # Cloudflare Worker that starts the GitHub jobs on time
└── .github/workflows/  # daily automation
```

## Current phase
Growth releases (after v1, live since 2026-11-17 at risk-thermometer.vercel.app): scaling to the `large` group + Phase 0 labelling, and the monthly report (plan item 7). Update this line every week.
