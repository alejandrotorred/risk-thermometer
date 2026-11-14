# Week 1: demo script and LinkedIn post #1 (DRAFT)

Status: **draft by Claude, for me to rewrite in my own words.** Nothing has been posted. Posting is my decision.

Before posting, check: can I explain every number in the post? (If not, review lessons 02 and 03 first.)

---

## Part 1: the demo recording (about 60–90 seconds)

**Tool:** Windows has a free recorder: press `Win + Alt + R` (Xbox Game Bar) to start/stop recording the active window. Or `Win + Shift + S` → "Record" in the Snipping Tool. No installation needed.

**Before recording**
- Make the terminal font bigger (`Ctrl` + mouse wheel) so it's readable on a phone.
- Clear the screen: `cls`.
- If you see `�` instead of `’` (apostrophes), see the "Known issue" note at the bottom.

**Script**
1. *(Show the folder in VS Code / Explorer for 3 seconds.)* Say or caption: "Every US public company must list its risks in its annual report. I'm building a tool that reads them."
2. Type and run:
   ```
   uv run python pipeline/compare.py AAPL 2025 2026
   ```
3. Stop on the summary table (30% unchanged … 20% new). Caption: "Apple's risk section grew 27% this year. Most of it is reused text, so only 59% of paragraphs need AI."
4. Scroll to "New risk titles in 2026". Highlight the AI title and the cybersecurity title.
5. End caption: "Next week: 30 companies and embeddings (AI that compares meaning, not words)."

---

## Part 2: post text (draft)

> I'm learning to code by building a real tool: one that reads what companies officially admit about their risks.
>
> Every US public company must list its risks in its annual report (the 10-K, section "Item 1A. Risk Factors"). Lawyers write these texts carefully. They're not opinions; they're what the company admits.
>
> Day 1: I downloaded Apple's last two reports and compared them paragraph by paragraph.
>
> What I found:
> 📈 The risk section grew 27% in one year (101 → 116 paragraphs).
> 🤖 A brand-new risk about artificial intelligence: "Issues related to artificial intelligence may result in reputational, competitive and financial harm…"
> 🔐 The cybersecurity risk changed tone. In 2025: losses of data "could subject the Company" to consequences. In 2026: "The Company experiences cybersecurity incidents." From "could" to "does".
>
> The engineering part: AI calls cost money (or free-tier quota), so I only send new or changed paragraphs to the AI. For Apple this year that saves 41% of the calls. Less than I expected, because Apple rewrote a lot.
>
> One honest limitation: my first version compares *words*, not *meaning*, so some "new" risks are just rewordings. Next week I'll use embeddings (AI that compares meaning) and scale to 30 companies.
>
> I'm a Python beginner with an economics background, and I'm documenting everything I learn. Follow along if you're curious what companies are worried about.
>
> #Python #AI #LearningInPublic #Finance #DataAnalysis

---

## Notes for me

- **Check before posting:** the cybersecurity quote compares two *titles* that my code labelled "new" and "removed". They are really the same risk, reworded, and that rewording is the interesting part. Make sure I can explain this if someone asks.
- **Numbers source:** `uv run python pipeline/compare.py AAPL 2025 2026` (run on 2026-11-14).
- Put the GitHub link in the first comment, not in the post (LinkedIn shows posts with links to fewer people). The repository must be pushed first, which is my decision.

## Known issue: `�` instead of apostrophes

Apple uses the curly apostrophe `’`. When Python prints to a terminal that uses an old Windows text encoding (cp1252), that character can appear as `�`. It happened when Claude ran the script through a pipe; in a normal PowerShell window it may look fine. If it doesn't, run this once in the same PowerShell window before the script:
```
$env:PYTHONIOENCODING = "utf-8"
```
This tells Python: "write text to the terminal as UTF-8". (UTF-8 = the standard encoding that can represent every character.) We can talk about encodings in a later lesson.
