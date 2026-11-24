"""The ONE place where the project talks to an LLM.

[EXTERNAL] Google Gemini (free tier) through the `google-genai` package.

Every other file calls `ask_json(...)` and never imports Google's package.
So if we switch provider later (Claude, OpenAI, a local model), only this
file changes.

Needs GEMINI_API_KEY in the environment. Run scripts with:
    uv run --env-file .env python pipeline/<script>.py
"""

import json
import os
import time

from google import genai
from google.genai import errors, types

# Model choice (tested 2026-11-14 with a tiny JSON request):
#   gemini-2.5-flash       -> 404, closed to new API keys
#   gemini-3.8-flash / 3.7 -> no answer within 45-90 s
#   gemini-3.5-flash       -> works, but 25 s
#   gemini-3.5-flash-lite  -> works, 1.3 s  <- good enough to pick topics from a list
# To see what your key can use: client.models.list()
MODEL = "gemini-3.5-flash-lite"
# The monthly report (monthly_report.py) uses another model on purpose: Google's free daily
# limit is PER MODEL, so the labelling can use up its 500 without blocking the report.
REPORT_MODEL = "gemini-3.1-flash-lite"
# The "In short" lines on the company risk cards (risk_summary.py): one call per company,
# only when its paragraphs changed, so it shares the report's quota.
SUMMARY_MODEL = REPORT_MODEL
MAX_ATTEMPTS = 4            # retry when Google says "too many requests"
TIMEOUT_MS = 60_000         # never wait more than 60 s for one answer

_client = None  # created on first use, so importing this file needs no key


class LLMQuotaError(RuntimeError):
    """Google still says "too many requests" after all retries.

    Usually the free DAILY limit is used up. Callers can stop cleanly and
    continue tomorrow, without importing Google's package themselves.
    """


class LLMBusyError(LLMQuotaError):
    """Google is still overloaded or failing (500/503/504) after all retries.

    A kind of LLMQuotaError, so every caller already stops cleanly and can try again later.
    """


def _get_client() -> genai.Client:
    global _client
    if _client is None:
        key = os.environ.get("GEMINI_API_KEY")
        if not key:
            raise RuntimeError(
                "GEMINI_API_KEY is missing. Put it in .env and run with: "
                "uv run --env-file .env python ..."
            )
        _client = genai.Client(
            api_key=key, http_options=types.HttpOptions(timeout=TIMEOUT_MS)
        )
    return _client


def ask_json(prompt: str, system: str = "", model: str = MODEL) -> dict:
    """Send a prompt, get back the answer parsed as JSON (a Python dict).

    Raises ValueError if the model's answer is not valid JSON.
    The caller must still check the CONTENT (e.g. allowed topics only).
    """
    config = types.GenerateContentConfig(
        system_instruction=system or None,
        response_mime_type="application/json",  # ask Gemini to answer in JSON
        temperature=0,                          # same input -> (almost) same answer
    )
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            response = _get_client().models.generate_content(
                model=model, contents=prompt, config=config
            )
            break
        except errors.APIError as e:
            # 429 = too many requests (free-tier rate limit), 503 = overloaded,
            # 500 / 504 = Google's server failed or timed out (seen 2026-11-19).
            # A 429 for the DAILY limit ("...PerDay..." in Google's message) won't
            # go away in a few seconds, and each retry may use up a request too
            # (learning log 2026-11-17), so stop at once instead of retrying.
            if e.code == 429 and "PerDay" in str(e):
                raise LLMQuotaError(f"daily free limit reached: {e}") from e
            if e.code in (429, 500, 503, 504) and attempt < MAX_ATTEMPTS:
                wait = 15 * attempt
                print(f"  [llm_client] Google said {e.code}; waiting {wait}s and retrying...", flush=True)
                time.sleep(wait)
            elif e.code == 429:
                raise LLMQuotaError(f"rate limit still reached after {MAX_ATTEMPTS} tries: {e}") from e
            elif e.code in (500, 503, 504):
                raise LLMBusyError(f"Google still busy after {MAX_ATTEMPTS} tries: {e}") from e
            else:
                raise

    text = response.text or ""
    try:
        return json.loads(text)
    except json.JSONDecodeError as e:
        raise ValueError(f"LLM answer is not valid JSON: {text[:200]!r}") from e


if __name__ == "__main__":
    # Smoke test: one tiny call.
    answer = ask_json('Reply with this JSON exactly: {"ok": true}')
    print("Answer:", answer)
    assert answer == {"ok": True}, answer
    print("llm_client works!")
