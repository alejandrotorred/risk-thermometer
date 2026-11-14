# Lesson 03: Reading `pipeline/compare.py`

Time: about 40 minutes. Do [Lesson 02](02-reading-paragraphs-py.md) first. Goal: you can explain how [compare.py](../../pipeline/compare.py) decides **unchanged / minor / changed / new / removed**.

Same method: type each example in `>>>`, predict first, then compare. Answer key at the bottom.

**Important:** for the examples that import our own files, start Python **inside the `pipeline` folder**:
```
cd pipeline
python
```

**What the file does, in one sentence:** [CODE] it loads Apple's 2025 and 2026 paragraphs, pairs each 2026 paragraph with its best 2025 match, gives each pair a status, prints a report and saves everything as JSON.

---

## Concept 1: importing from our own files

```python
from normalize import normalize, paragraph_hash
from paragraphs import split_paragraphs
```
(lines 23–24). Python looks for `normalize.py` in the same folder and takes those two functions from it. This is why we split code into small files: each file does one job, and others reuse it.

## Concept 2: constants in CAPITALS

```python
MINOR = 0.95
CHANGED = 0.50
```
(lines 26–27). Python doesn't force it, but CAPITAL names mean "a setting, don't change it while the program runs". All the tuning lives in one place: when you finish the calibration sheet, you only change these two lines.

## Concept 3: measuring similarity of wording with `SequenceMatcher`

```python
>>> from difflib import SequenceMatcher
>>> a = 'this may affect us'.split()
>>> b = 'this has affected us'.split()
>>> SequenceMatcher(None, a, b).ratio()
0.5
>>> SequenceMatcher(None, 'the company faces strong competition'.split(), 'the company faces competition'.split()).ratio()
0.8888888888888888
```
- `.ratio()` = 2 × (words in common, in order) ÷ (total words in both texts). 1.0 = identical, 0.0 = nothing in common.
- First example: 2 words in common ("this", "us"), 8 words in total → 2×2/8 = 0.5.
- **Look at the first result again.** "may affect" → "has affected" is a big change in meaning (a risk *became reality*), and the score is exactly 0.50, our `CHANGED` threshold. Short texts move a lot with each word. Keep this in mind for the calibration sheet.

Our `similarity()` (line 33) does the same, but on the **normalized** text:
```python
>>> from compare import similarity
>>> similarity('Fiscal 2025 results were strong.', 'fiscal 2026 results were strong.')
1.0
```

## Concept 4: a dictionary of lists with `.setdefault()`

```python
>>> d = {}
>>> d.setdefault('h1', []).append(0)
>>> d.setdefault('h1', []).append(5)
>>> d.setdefault('h2', []).append(2)
>>> d
{'h1': [0, 5], 'h2': [2]}
```
`setdefault(key, [])` = "give me the list for this key; if the key doesn't exist yet, create an empty list first".

**Where it's used:** lines 43–45 build `old_by_hash`: **hash → list of 2025 positions with that hash**. Why a list and not one number? Because Apple can repeat the same paragraph twice (e.g. the same closing sentence).

Then lines 48–55: for each 2026 paragraph, look up its hash. Found → `unchanged`, and `.pop(0)` removes that 2025 paragraph from the list so it can't be used twice.

## Concept 5: sorting, `break` and `continue`

```python
>>> sorted([(0.6, 'b'), (0.9, 'a'), (0.7, 'c')], reverse=True)
[(0.9, 'a'), (0.7, 'c'), (0.6, 'b')]
>>> for x in [0.9, 0.7, 0.4, 0.3]:
...     if x < 0.5:
...         print('break at', x)
...         break
...     print('keep', x)
...
keep 0.9
keep 0.7
break at 0.4
```
- Tuples are sorted by their **first** item, so sorting `(score, j, i)` sorts by score. `reverse=True` = highest first.
- `break` = **stop the whole loop**. `continue` = skip only this round (you saw it in Lesson 02).

## Concept 6: sets, "have I used this already?"

```python
>>> s = set()
>>> s.add(3)
>>> s.add(3)
>>> s
{3}
>>> 3 in s, 4 in s
(True, False)
```
A **set** keeps each value once and answers `in` very fast. Lines 63–70 use two sets: 2026 paragraphs already matched, and 2025 paragraphs already matched.

## Concept 7: the matching algorithm (lines 57–72)

This is the heart of the file. In plain words:
1. Score **every** possible pair (each leftover 2026 paragraph × each leftover 2025 paragraph). For Apple: about 81 × 66 ≈ 5,000 pairs.
2. Sort the pairs from best score to worst.
3. Walk down the list:
   - score below `CHANGED` → `break` (all remaining pairs are worse);
   - one of the two paragraphs is already matched → `continue`;
   - otherwise, match them: `minor` if score ≥ `MINOR`, else `changed`.
4. 2026 paragraphs never matched → `new`. 2025 paragraphs never matched → `removed` (lines 74–79).

This is called a **greedy** algorithm: it always takes the best option available right now, without going back. Simple, fast and usually good enough.

## Concept 8: f-strings with formatting

```python
>>> n = 23
>>> t = 116
>>> f'{n / t:.0%}'
'20%'
>>> f'{"new":<10}|'
'new       |'
>>> f'{n:>4}|'
'  23|'
```
- `f'...{x}...'` puts the value of `x` inside the text.
- After `:` comes the format: `.0%` = percentage with 0 decimals; `<10` = left-aligned in 10 spaces; `>4` = right-aligned in 4 spaces. That's how the report's columns line up (lines 95–102).

## Concept 9: `sys.argv`, the words after the command

When you run `python pipeline/compare.py AAPL 2025 2026`, Python stores the words in a list:
`sys.argv == ['pipeline/compare.py', 'AAPL', '2025', '2026']`. So `sys.argv[1:4]` = `['AAPL', '2025', '2026']`.

Line 116 is the trickiest line of the file: if you type fewer words, it fills the missing ones with the defaults `AAPL`, `2025`, `2026`. Honestly, it's too clever for a beginner's codebase. **Question 6 below asks you to rewrite it more simply.**

## Concept 10: saving JSON (lines 120–123)

- `Path("data/processed")` = a folder path as an object (works on Windows and Mac).
- `.mkdir(parents=True, exist_ok=True)` = create the folder, and don't complain if it already exists.
- `json.dumps(results, indent=2, ensure_ascii=False)` = turn our list of dicts into JSON text; `indent=2` makes it readable; `ensure_ascii=False` keeps characters like `’` as they are.

---

## Review questions

1. Why does step 1 (hash) run **before** step 2 (similarity)? Think about speed: how many pairs would step 2 score if step 1 didn't exist? (Apple 2026: 116 paragraphs, 2025: 101.)
2. In line 51, what would go wrong if we didn't `.pop(0)` the 2025 paragraph?
3. Why can we `break` (line 66) instead of `continue`? What would change if the list were **not** sorted?
4. Imagine a 2026 paragraph X has its best score 0.80 with 2025 paragraph A, but A was already matched with another 2026 paragraph Y (score 0.85). What happens to X? Could it end up `new` even though it's similar to A?
5. "may affect us" → "has affected us" scored exactly 0.50. With our thresholds, which status does it get? Is that what you want? (Look at decision 001, "Small wording, big meaning".)
6. **Write code (10 minutes):** rewrite line 116 in a simpler way that a beginner can read. Hint: start with `ticker = "AAPL"` and the two years, then use `if len(sys.argv) > 1:` … Try it, run `python pipeline/compare.py` and `python pipeline/compare.py AAPL 2025 2026` and check both still work. Don't worry about it being longer: clear beats short.

---
---
---

## Answer key

1. Without step 1, step 2 would score up to 116 × 101 = 11,716 pairs. With step 1, 35 unchanged paragraphs are removed from both sides first, leaving about 81 × 66 ≈ 5,300 pairs. Hashing is almost instant; `SequenceMatcher` is slow. Cheap check first, expensive check only for what's left. (Same idea as "embeddings before LLM".)
2. Two 2026 paragraphs with the same hash could both match the **same** 2025 paragraph, and the other identical 2025 paragraph would wrongly show as `removed`.
3. The list is sorted from highest to lowest, so once one score is below `CHANGED`, every next one is too. Not sorted → `break` would stop too early and miss good pairs; we'd need `continue` and the matching would also stop being "best first".
4. X skips A (line 67, `continue`) and keeps walking down the list. It can still match another 2025 paragraph if one scores ≥ 0.50. If none does, X becomes `new`. Yes, that can happen. It's a limitation of greedy matching, and one reason some "new" paragraphs are really rewordings (Part C of the calibration sheet).
5. `0.50 >= CHANGED`, so it's matched, and `0.50 < MINOR`, so it's `changed` → sent to the LLM. Good: the meaning changed. But if the score had been 0.49, it would be `new` instead. In long paragraphs, the same two-word change would score ~0.98 and become `minor`. Decision 001 says that's acceptable for the **topic**, but the Company page must still show the change.
6. One possible answer:
   ```python
   ticker = "AAPL"
   old_year = "2025"
   new_year = "2026"
   if len(sys.argv) > 1:
       ticker = sys.argv[1]
   if len(sys.argv) > 2:
       old_year = sys.argv[2]
   if len(sys.argv) > 3:
       new_year = sys.argv[3]
   ```
