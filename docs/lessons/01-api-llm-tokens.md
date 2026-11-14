# Lesson 01: API, LLM, tokens

Reading time: about 10 minutes. These are the three ideas behind every AI call in this project.

---

## 1. What is an API?

An **API** (Application Programming Interface) is a way for one program to ask another program for something, using a fixed format.

Think of a restaurant:
- You (your program) don't go into the kitchen (the other company's computers).
- You give your order to the waiter (the API) in a format the kitchen understands.
- The waiter brings back your dish (the response).

On the web, an API call is usually an **HTTP request**: the same thing your browser does when it opens a page, but the answer is data for programs, not a page for humans.

**In this project:**
- **SEC EDGAR** has an API. We ask "give me Apple's 10-K filings" and get back data.
- **Gemini** (the LLM) has an API. We send a paragraph and an instruction, and get back the topic.

Every API call has:
| Part | Example |
|---|---|
| **Address (URL)** | `https://data.sec.gov/submissions/CIK0000320193.json` (Apple's filing list) |
| **Who you are** | SEC: your name + email. Gemini: a secret **API key** (like a password for programs) |
| **What you ask** | "the list of filings" / "classify this paragraph" |
| **The answer** | Usually **JSON**: text organized as labels and values, e.g. `{"topic": "tariffs"}` |

**Rules you must respect:** most APIs have **rate limits** (maximum calls per second or per day). The SEC allows at most 10 requests per second. Gemini's free tier has a daily limit. Breaking the limits gets you blocked.

---

## 2. What is an LLM?

An **LLM** (Large Language Model) is a program trained on huge amounts of text to do one thing: **predict the next piece of text**.

Given "The capital of France is", it predicts "Paris". Repeat that prediction many times, one piece after another, and you get full answers, summaries or classifications.

What this means for us:
- **It's very good with language.** It can read a legal paragraph and say "this is about tariffs".
- **It can be wrong, and sound sure.** Inventing something false is called a **hallucination**. That's why we always **validate** its answers (is the JSON valid? does the topic exist in our list?) and **measure** its accuracy against paragraphs we labeled by hand.
- **Its answers can vary.** Ask twice, and you may get slightly different answers. That's another reason to reuse labels for paragraphs that didn't change (decision 001).

**LLM vs. embeddings** (both are AI, but they do different jobs):
| | Embeddings model | LLM |
|---|---|---|
| Input → output | text → a list of numbers (its meaning) | text → new text |
| Our use | "Are these two paragraphs similar?" | "What topic is this paragraph?" |
| Cost | Free, runs on the laptop | API call with daily limits |

---

## 3. What are tokens?

LLMs don't read letters or whole words. They read **tokens**: small pieces of text, often a word or part of a word.

```
"Tariffs may affect our results."
→ "Tar" "iffs" " may" " affect" " our" " results" "."   (about 7 tokens)
```

A rough rule for English: **1 token ≈ 4 characters ≈ ¾ of a word**. So 100 words ≈ 130 tokens.

Why tokens matter:
- **Limits and prices are counted in tokens**, not in calls. Free tiers allow a certain number of tokens per minute and per day.
- **Both directions count:** the tokens you send (the paragraph + instructions) and the tokens you get back (the answer).
- **There's a maximum per call** (the "context window"). A full 10-K doesn't need to fit, because we send one paragraph at a time.

**Quick estimate for this project:** Apple's risk section has roughly 15,000 words ≈ 20,000 tokens. With decision 001, only the new or changed paragraphs (maybe 10–30%) go to the LLM.

---

## 4. What an LLM call looks like (no frameworks)

Under the hood, an LLM call is just an HTTP request with JSON in it:

```
POST https://<the LLM provider's address>
Header:  API key = <your secret key, read from .env>
Body (JSON):
{
  "instructions": "Classify this paragraph into one topic from this list: tariffs, cybersecurity, ...
                   Answer only with JSON like {\"topic\": \"...\"}",
  "text": "We are subject to tariffs on products imported from China..."
}
```

The answer comes back as JSON, for example:
```
{"topic": "tariffs"}
```

Then **our code** (not the AI) checks it:
1. Is it valid JSON? If not, retry or log an error.
2. Is `"tariffs"` in our allowed topic list? If not, reject it.

All of this will live in one module, `llm_client`, so that we can switch from Gemini to another provider by changing one place.

---

## Check yourself

1. What does the SEC need from us on every request, and why does Gemini need a key instead?
2. Why do we validate the LLM's answer with normal code?
3. About how many tokens is a 300-word paragraph?
4. Which job uses embeddings and which uses the LLM in our pipeline?

(Answers: 1. name + email so they know who is calling; the key identifies and limits *your* account. 2. LLMs can hallucinate or break the format. 3. ≈ 400 tokens. 4. Embeddings: compare years. LLM: assign topics.)
