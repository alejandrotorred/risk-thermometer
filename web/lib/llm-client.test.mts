// Tests for lib/llm-client.ts model fallback (run: npm test). No real Gemini calls: fetch is replaced.
import { test } from "node:test";
import assert from "node:assert/strict";
import { askJson, LLMQuotaError, MODELS, resetModelSkips } from "./llm-client.ts";

process.env.GEMINI_API_KEY = "test-key";
const realFetch = globalThis.fetch;

function fakeGemini(handler: (model: string) => { status: number; body: string }) {
  resetModelSkips();
  const calls: string[] = [];
  globalThis.fetch = (async (url: string) => {
    const model = String(url).match(/models\/([^:]+):/)![1];
    calls.push(model);
    const { status, body } = handler(model);
    return new Response(body, { status });
  }) as typeof fetch;
  return calls;
}
const ok = (obj: unknown) => ({ status: 200, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }) });
const daily = { status: 429, body: '{"error":{"message":"GenerateRequestsPerDayPerProjectPerModel quota exceeded"}}' };

test("uses the Analyst's own model first", async () => {
  const calls = fakeGemini(() => ok({ a: 1 }));
  assert.deepEqual(await askJson("q", "s"), { a: 1 });
  assert.deepEqual(calls, [MODELS[0]]);
  globalThis.fetch = realFetch;
});

test("daily limit on the first model falls back, then skips it next time", async () => {
  const calls = fakeGemini((m) => (m === MODELS[0] ? daily : ok({ b: 2 })));
  assert.deepEqual(await askJson("q", "s"), { b: 2 });
  assert.deepEqual(await askJson("q", "s"), { b: 2 });
  assert.deepEqual(calls, [MODELS[0], MODELS[1], MODELS[1]]);
  globalThis.fetch = realFetch;
});

test("daily limit on every model still throws LLMQuotaError", async () => {
  const calls = fakeGemini(() => daily);
  await assert.rejects(askJson("q", "s"), LLMQuotaError);
  assert.deepEqual(calls, [...MODELS]);
  globalThis.fetch = realFetch;
});
