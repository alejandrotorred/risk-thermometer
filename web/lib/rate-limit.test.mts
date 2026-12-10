import { test } from "node:test";
import assert from "node:assert/strict";
import { clientIp, createLimiter } from "./rate-limit.ts";

test("allows up to the limit, then blocks until the window ends", () => {
  const allow = createLimiter(3, 60_000);
  assert.deepEqual([1, 2, 3, 4].map(() => allow("a", 0)), [true, true, true, false]);
  assert.equal(allow("b", 0), true); // other visitors are not affected
  assert.equal(allow("a", 59_999), false);
  assert.equal(allow("a", 60_000), true); // new window
});

test("memory stays bounded", () => {
  const allow = createLimiter(1, 1_000, 2);
  allow("a", 0); allow("b", 0);
  assert.equal(allow("c", 0), true); // full of live keys: cleared, not grown
  assert.equal(allow("c", 0), false);
});

test("prefers the IP headers Vercel sets", () => {
  const req = (h: Record<string, string>) => new Request("http://x", { headers: h });
  assert.equal(clientIp(req({ "x-vercel-forwarded-for": "1.1.1.1", "x-forwarded-for": "9.9.9.9" })), "1.1.1.1");
  assert.equal(clientIp(req({ "x-forwarded-for": "6.6.6.6, 2.2.2.2" })), "2.2.2.2");
  assert.equal(clientIp(req({})), "local");
});
