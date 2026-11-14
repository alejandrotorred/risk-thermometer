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
3. Stop on the summary table (30% unchanged … 20% new). Caption: "Apple's risk section grew 27% this year. Only new or changed paragraphs (59%) go to the AI."
4. Scroll to "New risk titles in 2026". Highlight the AI title and the cybersecurity title.
5. Type and run (labels 5 paragraphs, about 30 seconds):
   ```
   uv run --env-file .env python pipeline/classify.py AAPL 2025 2026 5
   ```
   Caption: "[AI] Gemini labels each paragraph with topics. [CODE] My code rejects any topic outside the fixed list."
6. Show the AI headline as a final card or caption: "'Artificial intelligence' in Apple's risks: 6 mentions (2025) → 45 (2026)."
7. End caption: "Next week: 30 companies and embeddings (AI that compares meaning, not words)."

**Careful on camera:** the `.env` file holds the API key. Never open it while recording.

---

## Part 2: post text (draft v3, 2026-11-14)

**Images** (made with `uv run python pipeline/chart.py AAPL 2025 2026`, warm editorial style, 1080 × 1350):
1. `images/AAPL_2026_ai_mentions.png`: first image, the 6 → 45 card.
2. `images/AAPL_2026_topics.png`: second image, what Apple rewrote.

Voice: human, first person, short sentences, little jargon. Lead with AI, say openly that I use AI too, cybersecurity as the second point.

> Last year, Apple's list of risks mentioned "artificial intelligence" 6 times.
> This year: 45.
>
> Every US public company has to publish the risks it faces each year. Lawyers choose every word carefully, so when the words change, something changed.
>
> I come from economics and I'm learning to code. So I'm building a small tool that reads these reports and spots what's new. I started with Apple.
>
> Three things stood out:
>
> → AI now has its own risk. Apple added a new one: "Issues related to artificial intelligence may result in reputational, competitive and financial harm…"
>
> → Cyberattacks moved from "could" to "does." In 2025, data losses "could" hurt the company. In 2026, Apple writes: "The Company experiences cybersecurity incidents."
>
> → Laws and lawsuits were the biggest theme. 4 in 10 of the paragraphs Apple rewrote were about regulation, lawsuits or investigations.
>
> And yes, I use AI to help read the reports. I'm careful about it. The 6 → 45 is a simple word count, anyone can check it. The AI only sorts paragraphs into a fixed list of topics, and my code checks every answer.
>
> Next week: 30 companies instead of one. I'm curious to see whether AI is showing up everywhere, or just at Apple.
>
> If you work with risk, finance or data, I'd love to hear what you would look for in these reports.
>
> #RiskManagement #AI #Finance #Python #LearningInPublic

---

## Notes for me

- **Check before posting:** the cybersecurity quote compares two *titles* that my code labelled "new" and "removed". They are really the same risk, reworded, and that rewording is the interesting part. Make sure I can explain this if someone asks.
- **Numbers source:** `uv run python pipeline/compare.py AAPL 2025 2026` (run on 2026-11-14).
- **AI count (6 → 45):** occurrences of "artificial intelligence" (any case) in `data/raw/AAPL/2025.txt` vs `2026.txt`, the Item 1A text. If asked: it's a word count, not the AI's opinion.
- **Topic numbers:** `pipeline/classify.py AAPL 2025 2026 68`, 68/68 valid; regulation-legal in 27 of 68 new/changed paragraphs (40%). I checked: all 17 paragraphs labelled `artificial-intelligence` really mention AI.
- **GitHub link:** the repository is pushed but **private**. Make it public only if I want to share the code (my decision); then put the link in the first comment, not in the post (LinkedIn shows posts with links to fewer people).

## Known issue: `�` instead of apostrophes

Apple uses the curly apostrophe `’`. When Python prints to a terminal that uses an old Windows text encoding (cp1252), that character can appear as `�`. It happened when Claude ran the script through a pipe; in a normal PowerShell window it may look fine. If it doesn't, run this once in the same PowerShell window before the script:
```
$env:PYTHONIOENCODING = "utf-8"
```
This tells Python: "write text to the terminal as UTF-8". (UTF-8 = the standard encoding that can represent every character.) We can talk about encodings in a later lesson.
