# Lesson 02: Reading `pipeline/paragraphs.py`

Time: about 30–40 minutes. Goal: you can explain every line of [paragraphs.py](../../pipeline/paragraphs.py) in your own words.

**How to use this lesson**
1. Open a terminal in the project folder and start Python: `python`. You see `>>>`.
2. For each concept, **type the example yourself** (don't copy-paste). Before you press Enter, **predict** the output. Then compare with the "Output" shown here (these were run by Claude).
3. Then read the lines of `paragraphs.py` listed under "Where it's used".
4. At the end, answer the review questions. The answer key is at the very bottom. Don't look until you've written your answers.

**What the file does, in one sentence:** [CODE] it takes the raw text of Item 1A and returns a list of paragraphs, each one labelled with its category ("Business Risks"…) and its kind (`title` or `body`).

---

## Concept 1: `.split()` cuts a text into a list

```python
>>> text = 'Title\n\nFirst block.\n\n\n\nSecond block.'
>>> text.split('\n\n')
['Title', 'First block.', '', 'Second block.']
```
- `\n` = a line break. `\n\n` = an empty line between two blocks.
- A **list** is an ordered collection in square brackets: `['a', 'b']`.
- Notice the empty string `''`: four line breaks in a row = two separators with nothing between them.

## Concept 2: list comprehension, a loop in one line

```python
>>> nums = [1, 2, 3, 4]
>>> [n * 10 for n in nums]
[10, 20, 30, 40]
>>> [n for n in nums if n % 2 == 0]
[2, 4]
```
Read it as: "give me `n * 10`, **for** each `n` **in** `nums`". The optional `if` at the end keeps only some items (`%` = remainder, so `n % 2 == 0` means "even").

Now the real line, which removes the empty blocks and the spaces around each block:
```python
>>> [b.strip() for b in text.split('\n\n') if b.strip()]
['Title', 'First block.', 'Second block.']
```
Why does `if b.strip()` remove `''`? Because of Concept 3.

## Concept 3: "truthy" and "falsy"

```python
>>> bool('')
False
>>> bool('x')
True
```
An empty string counts as `False` in an `if`; any non-empty string counts as `True`. Same for lists: `[]` is `False`, `[1]` is `True`.

**Where it's used:** line 20 (`if b.strip()`), line 32 (`if joined and ...` = "if the list is not empty"), line 58 (`bool(next_block)`).

## Concept 4: indexing and slicing

```python
>>> nums[-1]
4
>>> nums[:2]
[1, 2]
>>> 'hello'[:1]
'h'
>>> ''[:1]
''
```
- `[-1]` = the **last** item.
- `[:2]` = from the start up to (not including) position 2.
- `[:1]` = the first character. Why not `block[0]`? Because `''[0]` **crashes** (IndexError), but `''[:1]` safely gives `''`.

**Where it's used:** line 32 (`joined[-1]`, `block[:1]`), line 43 (`block[:-1]` = everything except the last character).

## Concept 5: `.endswith()` with a tuple, and `.islower()`

```python
>>> 'Done.'.endswith(('.', '!'))
True
>>> 'and if they'.endswith(('.', '!'))
False
>>> 'stop, sales'[:1].islower()
True
>>> 'Apple'[:1].islower()
False
```
A **tuple** is like a list but in round brackets and can't be changed. `.endswith` accepts a tuple and means "ends with **any** of these".

**Where it's used:** line 12 defines `SENTENCE_END` (a tuple), used on lines 32 and 40.

## Concept 6: the "join cut paragraphs" loop (lines 30–35)

A page break in the PDF/HTML can cut a paragraph in two. Here's a mini version:
```python
>>> j = []
>>> for b in ['Carriers sell, and if they', 'stop, sales fall.', 'The Company faces competition.']:
...     if j and not j[-1].endswith(('.',)) and b[:1].islower():
...         j[-1] = j[-1] + ' ' + b
...     else:
...         j.append(b)
...
>>> j
['Carriers sell, and if they stop, sales fall.', 'The Company faces competition.']
```
(After `...` press Enter on an empty line to finish the loop. The 4 spaces at the start of the lines matter: they tell Python which lines are inside the loop.)

The rule: **if** there's a previous block **and** it didn't end a sentence **and** this block starts in lowercase → glue it to the previous one. **Otherwise** → start a new item.

## Concept 7: `enumerate` gives position + item

```python
>>> for k, w in enumerate(['a', 'b', 'c']):
...     print(k, w)
...
0 a
1 b
2 c
```
**Where it's used:** line 47. We need the position `k` to look at the **next** block: `joined[k + 1]` (line 55).

## Concept 8: dictionaries

```python
>>> p = {'position': 0, 'kind': 'title', 'text': 'Hi.'}
>>> p['kind']
'title'
>>> len(p)
3
```
A **dictionary** (dict) stores **key → value** pairs. Each paragraph we return is one dict (lines 62–67). This is the same shape as JSON, so it's easy to save.

## Concept 9: functions inside a function, and `continue`

- `is_heading` and `is_one_short_sentence` (lines 39–43) are small helper functions defined **inside** `split_paragraphs`. They only exist there. They make line 56–61 readable: you read the *rule*, not the details.
- `continue` (line 50) = "skip the rest of this loop round and go to the next block". A heading isn't saved as a paragraph; it only updates `category`.

---

## The whole file, step by step

| Lines | What happens | Why |
|---|---|---|
| 9 | `FOOTER` regex: `\| 2025 Form 10-K \| 5` at the end of a block | Page footers are not risk text |
| 17 | `\xa0` → normal space | HTML "non-breaking spaces" would break our comparisons |
| 20 | Split on empty lines, strip, drop empty blocks | Concepts 1–3 |
| 23–26 | Remove the "Item 1A" title and footers | Concept 2 with an `if` |
| 30–35 | Glue paragraphs cut by page breaks | Concept 6 |
| 39–43 | Rules: what is a heading, what is one short sentence | Concept 9 |
| 47–67 | Label each block: heading → becomes `category`; otherwise `title` or `body` | Concepts 7–9 |
| 71–92 | Tests: run `python pipeline/paragraphs.py` → `All tests passed!` | Same idea as `normalize.py` |

The **title rule** (lines 56–61) has 4 conditions, all must be true:
1. the block is one short sentence;
2. there **is** a next block;
3. the next block is **not** a heading;
4. the next block is **not** another short sentence (a real title is followed by a long body).

---

## Review questions (write your answers first!)

1. Why does line 32 check `if joined and ...` first? What would crash without it?
2. Why `block[:1].islower()` and not `block[0].islower()`?
3. What would `split_paragraphs` do with the block `"Business Risks"`? Which lines decide it, and what happens to it?
4. Predict: a 10-K has a bullet list where items **don't** end with a period, e.g. `"Changes in tax rates"`. What will the code think it is? What problem would that cause for the paragraphs below it? (This is a real weakness. There's no perfect answer; think about it.)
5. In the test at the bottom, why is `"Any of the foregoing could adversely affect the Company."` a `body` and not a `title`? Walk through the 4 conditions.
6. **Your turn to write code (optional, 5 minutes):** in `>>>`, write a list comprehension that keeps only the words longer than 3 letters from `['the', 'company', 'faces', 'risk', 'in', 'asia']`. Expected: `['company', 'faces', 'risk', 'asia']`.

---
---
---

## Answer key (only after you've answered!)

1. On the first block, `joined` is empty, so `joined[-1]` would crash with `IndexError`. Because `and` stops at the first `False`, `joined[-1]` is never reached when the list is empty.
2. `block[0]` crashes on an empty string; `block[:1]` gives `''`. (Line 20 already removes empty blocks, so here it's "safety first".)
3. It doesn't end with punctuation and is shorter than 100 characters → `is_heading` is True (line 40). Line 49 stores it as the current `category`, and `continue` skips saving it. Every paragraph after it gets `"category": "Business Risks"`.
4. It will look like a **heading** (no final punctuation, short). So `category` would change to `"Changes in tax rates"` for every paragraph below it, until the next real heading. The data would show wrong categories. A possible fix later: only accept as headings the known category names, or check that headings are followed by a title. This is why we test on real filings, not just samples.
5. Condition 1: it's one short sentence ✔. Condition 2: there's a next block ✔. Condition 3: the next block ("The Company faces competition.") is not a heading ✔. Condition 4: the next block **is** a short sentence ✘. So `is_title` is False → `body`.
6. `[w for w in ['the', 'company', 'faces', 'risk', 'in', 'asia'] if len(w) > 3]`
