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
# The 8-K reader agent (event_reader.py), tested 2026-11-25: gemini-3.5-flash read well but its
# free tier is only 20 requests a day (one 8-K takes 4-9), and 2.5-flash-lite is closed to new
# keys. This model shares the report's quota; the reader does at most a few 8-Ks per night.
AGENT_MODEL = "gemini-3.1-flash-lite"
# Interview questions in the company brief (interview_questions.py): one call per company, only when
# its "In short" lines change. free-tier-guardian (2026-11-30): shares the report's quota; the
# first full run is capped at 20 calls a night (--max 20).
QUESTIONS_MODEL = REPORT_MODEL
# The AI quality auditor (ai_audit.py): a DIFFERENT and stronger model than the ones it checks
# (labels: MODEL, summaries and 8-K readings: REPORT_MODEL). Its free tier is only 20 requests a
# day, enough for the auditor's 3 batched calls a night.
AUDIT_MODEL = "gemini-3.5-flash"
MAX_ATTEMPTS = 4          # retry when Google says "too many requests"
TIMEOUT_MS = 60_000         # never wait more than 60 s for one answer
# Total seconds ONE run may spend sleeping between retries (2026-11-29). On 28 Nov Google was
# busy all evening: 27 retries cost ~10 paid GitHub minutes for little work. After this budget
# a busy answer stops the step at once (LLMBusyError); the next night tries again.
MAX_RETRY_WAIT = int(os.environ.get("LLM_MAX_RETRY_WAIT", "180"))
_waited = 0  # seconds slept so far in this process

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
    response = _generate(model, prompt, config)
    text = response.text or ""
    try:
        return json.loads(text)
    except json.JSONDecodeError as e:
        raise ValueError(f"LLM answer is not valid JSON: {text[:200]!r}") from e


def run_agent(
    system: str,
    task: str,
    tools: list[dict],
    finish: dict,
    max_steps: int = 8,
    model: str = AGENT_MODEL,
) -> tuple[dict, list[dict]]:
    """A small agent loop: the model picks tools until it calls `finish`.

    tools  = [{"name", "description", "parameters" (JSON schema), "fn" (Python function)}]
    finish = {"name", "description", "parameters", "check" (optional)}: the model's final answer
             goes in its arguments. check(args) returns None if the answer is fine, else a message
             that goes back to the model so it can fix the answer (and the loop goes on).
             "last_resort" (optional): called when check fails on the LAST step; returns None if it
             could still accept part of the answer.

    Each step: send the conversation -> the model asks for one or more tool calls -> we run them
    (in OUR code, so the model can only do what these functions allow) -> send back the results.
    After max_steps the model is forced to call `finish`. Returns (finish arguments, the steps
    taken: [{"tool", "args", "ok"}]). The caller must still check the answer's content.
    """
    by_name = {t["name"]: t for t in tools}
    declare = lambda t: types.FunctionDeclaration(  # noqa: E731
        name=t["name"], description=t["description"], parameters_json_schema=t["parameters"]
    )
    tool_box = [types.Tool(function_declarations=[declare(t) for t in [*tools, finish]])]
    contents: list = [types.Content(role="user", parts=[types.Part(text=task)])]
    steps: list[dict] = []

    for step in range(1, max_steps + 2):
        last = step > max_steps
        config = types.GenerateContentConfig(
            system_instruction=system,
            tools=tool_box,
            temperature=0,
            # We run the tools ourselves (never Google's automatic mode), and on the last step
            # the only allowed call is `finish`.
            automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
            tool_config=types.ToolConfig(function_calling_config=types.FunctionCallingConfig(
                mode="ANY", allowed_function_names=[finish["name"]] if last else None,
            )),
        )
        response = _generate(model, contents, config)
        calls = response.function_calls or []
        if not calls:
            contents.append(types.Content(role="user", parts=[types.Part(text="Call a tool, or call finish.")]))
            continue
        contents.append(response.candidates[0].content)
        replies = []
        for call in calls:
            args = dict(call.args or {})
            if call.name == finish["name"]:
                problem = finish["check"](args) if "check" in finish else None
                steps.append({"tool": call.name, "args": {"rejected": problem} if problem else {}, "ok": problem is None})
                if problem is None:
                    return args, steps
                if last:
                    # No step left to fix it. finish["last_resort"](args) may still accept a part
                    # of the answer (e.g. drop the bad items); it returns None when it did.
                    if "last_resort" in finish and finish["last_resort"](args) is None:
                        steps[-1]["ok"] = True
                        return args, steps
                    raise ValueError(f"final answer rejected: {problem}")
                replies.append(types.Part.from_function_response(
                    name=call.name, response={"error": f"Answer rejected, fix it and call finish again: {problem}"},
                ))
                continue
            tool = by_name.get(call.name)
            try:
                if tool is None:
                    raise ValueError(f"unknown tool {call.name!r}")
                result = {"result": tool["fn"](**args)}
                ok = True
            except Exception as e:  # a bad call goes back to the model as an error, not a crash
                result, ok = {"error": str(e)[:300]}, False
            steps.append({"tool": call.name, "args": args, "ok": ok})
            replies.append(types.Part.from_function_response(name=call.name, response=result))
        if replies:
            contents.append(types.Content(role="user", parts=replies))
    raise ValueError(f"agent did not call {finish['name']} within {max_steps + 1} steps")


def _generate(model: str, contents, config: types.GenerateContentConfig):
    """One request to Gemini, with the retry rules for busy / rate-limited answers."""
    global _waited
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            return _get_client().models.generate_content(
                model=model, contents=contents, config=config
            )
        except errors.APIError as e:
            # 429 = too many requests (free-tier rate limit), 503 = overloaded,
            # 500 / 504 = Google's server failed or timed out (seen 2026-11-19).
            # A 429 for the DAILY limit ("...PerDay..." in Google's message) won't
            # go away in a few seconds, and each retry may use up a request too
            # (learning log 2026-11-17), so stop at once instead of retrying.
            if e.code == 429 and "PerDay" in str(e):
                raise LLMQuotaError(f"daily free limit reached: {e}") from e
            wait = 15 * attempt
            busy = e.code in (500, 503, 504)  # only "busy" waits use the budget; a per-minute
            # 429 is normal pacing in long labelling batches and keeps its own retries
            if (e.code == 429 or busy) and attempt < MAX_ATTEMPTS and (not busy or _waited + wait <= MAX_RETRY_WAIT):
                print(f"  [llm_client] Google said {e.code}; waiting {wait}s and retrying...", flush=True)
                if busy:
                    _waited += wait
                time.sleep(wait)
            elif e.code == 429:
                raise LLMQuotaError(f"rate limit still reached after {attempt} tries: {e}") from e
            elif e.code in (500, 503, 504):
                raise LLMBusyError(f"Google still busy after {attempt} tries "
                                   f"({_waited}s of {MAX_RETRY_WAIT}s retry budget used): {e}") from e
            else:
                raise
    raise AssertionError("unreachable")  # the loop always returns or raises


if __name__ == "__main__":
    # Smoke test: one tiny call.
    answer = ask_json('Reply with this JSON exactly: {"ok": true}')
    print("Answer:", answer)
    assert answer == {"ok": True}, answer
    print("llm_client works!")
