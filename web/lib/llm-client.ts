// [EXTERNAL] The ONE place where the WEBSITE talks to an LLM (decision 010).
// The Python pipeline has its own twin, pipeline/llm_client.py. Same rules in both:
// one provider in one file, JSON answers only, temperature 0, and the CALLER must still
// check the content.
//
// Google Gemini (free tier) through its REST API with plain fetch(): no extra package.
// The key lives in GEMINI_API_KEY (server only, no NEXT_PUBLIC_ prefix): it never reaches a browser.
// To switch provider later, only this file changes.

// Google counts the free daily limit PER MODEL. The website's visitors get their OWN model first,
// so the nightly pipeline (labelling: gemini-3.5-flash-lite; report, summaries, 8-K reader:
// gemini-3.1-flash-lite) never uses up the Analyst's quota, and the other way round.
// gemini-3.6-flash: no other user, ~2-3 s per call with thinking off, but only 20 free requests a
// day (Google's 429 said quotaValue 20 on 2026-11-25), so ~10 questions; after that we fall back to
// gemini-3.1-flash-lite (500 a day, SHARED with the pipeline's report, summaries and 8-K reader).
export const MODELS = ["gemini-3.6-flash", "gemini-3.1-flash-lite"] as const;
export const MODEL = MODELS[0];
const SKIP_AFTER_DAILY_LIMIT_MS = 60 * 60_000; // a model out of daily quota is skipped for 1 hour
const exhaustedUntil = new Map<string, number>(); // per server instance; resets on a cold start
/** For tests: forget which models were out of quota. */
export const resetModelSkips = () => exhaustedUntil.clear();
const ENDPOINT = (model: string) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
const TIMEOUT_MS = 25_000; // a visitor is waiting: never more than 25 s per call
const MAX_ATTEMPTS = 2; // one quick retry for "busy"; daily-limit errors are never retried

/** No key configured on this server. */
export class LLMConfigError extends Error {}
/** Google says "too many requests" (usually the free daily limit). */
export class LLMQuotaError extends Error {}
/** Google failed, timed out or is overloaded. */
export class LLMBusyError extends Error {}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Sends a prompt and returns the answer parsed as JSON. Throws ValueError-like Error when the
 * answer is not JSON. The caller checks the content (allowed values, citations, numbers).
 */
export async function askJson(prompt: string, system: string, opts: { maxOutputTokens?: number } = {}): Promise<unknown> {
  const now = Date.now();
  const ready = MODELS.filter((m) => (exhaustedUntil.get(m) ?? 0) <= now);
  const order = ready.length ? ready : [...MODELS]; // all marked out: try again anyway
  for (let i = 0; i < order.length; i++) {
    try {
      return await askModel(order[i], prompt, system, opts);
    } catch (e) {
      // Only a DAILY limit moves to the next model; any other error stops here as before.
      if (!(e instanceof LLMQuotaError) || /per minute/.test(e.message) || i === order.length - 1) throw e;
      exhaustedUntil.set(order[i], now + SKIP_AFTER_DAILY_LIMIT_MS);
    }
  }
  throw new LLMBusyError("no model available"); // not reached: the loop returns or throws
}

async function askModel(model: string, prompt: string, system: string, opts: { maxOutputTokens?: number }): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new LLMConfigError("GEMINI_API_KEY is missing on the server");
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0,
      responseMimeType: "application/json",
      maxOutputTokens: opts.maxOutputTokens ?? 2048,
      // No hidden "thinking": on flash models it used up maxOutputTokens (cut JSON) and took 10-50 s.
      thinkingConfig: { thinkingBudget: 0 },
    },
  });

  let res: Response | null = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      res = await fetch(ENDPOINT(model), {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
    } catch (e) {
      if (attempt < MAX_ATTEMPTS) continue;
      throw new LLMBusyError(`Gemini did not answer: ${(e as Error).message}`);
    }
    if (res.ok) break;
    const full = await res.text();
    const detail = full.slice(0, 300);
    if (res.status === 429) {
      // Per-MINUTE limit (free tier, ~15 requests a minute): wait the time Google asks (at most
      // 8 s) and try once more. A DAILY limit will not go away soon: stop at once.
      const perMinute = /PerMinute/i.test(full);
      if (perMinute && attempt < MAX_ATTEMPTS) {
        const wait = Number(full.match(/"retryDelay":\s*"(\d+)s"/)?.[1] ?? 5);
        await sleep(Math.min(wait, 8) * 1000);
        continue;
      }
      throw new LLMQuotaError(`Gemini 429${perMinute ? " (per minute)" : ""}: ${detail}`);
    }
    if ([500, 502, 503, 504].includes(res.status) && attempt < MAX_ATTEMPTS) {
      await sleep(1500);
      continue;
    }
    if ([500, 502, 503, 504].includes(res.status)) throw new LLMBusyError(`Gemini ${res.status}: ${detail}`);
    throw new Error(`Gemini ${res.status}: ${detail}`);
  }

  const data = (await res!.json()) as GeminiResponse;
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error(`Gemini returned no text (${data.promptFeedback?.blockReason ?? data.candidates?.[0]?.finishReason ?? "unknown"})`);
  try {
    return JSON.parse(text);
  } catch {
    // Never put the reply itself in the error: it can repeat the visitor's question, and errors are logged.
    throw new Error(`LLM answer is not valid JSON (${text.length} characters, finish: ${data.candidates?.[0]?.finishReason ?? "unknown"})`);
  }
}
