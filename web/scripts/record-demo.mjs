// [CODE] Records a short, muted demo video of the LIVE homepage for LinkedIn (`npm run demo`).
// A real browser (Playwright, dev-only) scrolls through the page like a visitor on a phone: a
// title card, the hero film, the company finder, "Inside one report", the risk grid, the live
// previews, Apple's page, then an end card with the address.
// Output: private/linkedin/demo-<date>.webm, 1080x1350 (4:5, the shape LinkedIn's feed shows best):
// the phone layout (540 px wide) at double sharpness, so the text is big enough on a phone.
// For an MP4 copy (H.264, plays everywhere): ffmpeg -i demo.webm -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart -an demo.mp4
// WebM is accepted by LinkedIn. The video file is not committed (see .gitignore).
// No cutting afterwards (Playwright's video tool cannot read its own VP8 files), so the video
// starts on a title card instead of a blank loading page, with the site already in the cache.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import path from "node:path";

const config = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../site.config.json"), "utf8"));
const SITE = process.env.DEMO_URL ?? config.url;
const OUT = path.resolve(import.meta.dirname, "../../private/linkedin");
const TMP = path.join(OUT, ".video-tmp");
const viewport = { width: 540, height: 675 };
const size = { width: 1080, height: 1350 };

mkdirSync(TMP, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport, deviceScaleFactor: 2, recordVideo: { dir: TMP, size } });

// Warm the cache, so the real visit paints at once (this page's own video is thrown away).
const warm = await context.newPage();
await warm.goto(SITE, { waitUntil: "load" });
await warm.waitForTimeout(3000);
await warm.close();

const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);

/** A full-screen card in the site's colours (title and end cards). */
const card = (big, small) => `<!doctype html><html><body style="margin:0;height:100vh;display:flex;flex-direction:column;
  justify-content:center;gap:18px;padding:0 40px;background:#f3f5f8;color:#0d1424;font-family:'IBM Plex Sans Condensed',
  'Arial Narrow',sans-serif"><div style="font-size:15px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;
  color:#1640d6">${config.name}</div><div style="font-size:44px;font-weight:700;line-height:1.02">${big}</div>
  <div style="font-size:19px;color:#3b4356;font-family:sans-serif">${small}</div>
  <div style="height:4px;width:120px;background:#1640d6"></div></body></html>`;

/** Smooth scroll so the top of `selector` lands `offset` px below the top, over `ms`. */
async function glide(selector, ms = 1800, offset = 40) {
  await page.evaluate(
    ([sel, ms, offset]) =>
      new Promise((done) => {
        const el = document.querySelector(sel);
        const from = scrollY;
        const to = el ? el.getBoundingClientRect().top + scrollY - offset : from;
        const t0 = performance.now();
        const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
        const step = (now) => {
          const t = Math.min(1, (now - t0) / ms);
          scrollTo(0, from + (to - from) * ease(t));
          if (t < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      }),
    [selector, ms, offset],
  );
}

await page.setContent(card("Every year, companies rewrite their list of dangers.", "We read the changes. Free, from official SEC filings."));
await wait(2600);

await page.goto(SITE, { waitUntil: "load" });
// 1. The headline, then the hero film: one real paragraph being rewritten.
await wait(2200);
await glide("figure.relative", 1400, 12);
await wait(10000);
// 2. Numbers strip + "start here": type a company name.
await glide("#start", 1600, 12);
await page.locator("#find-co").click();
await page.keyboard.type("nvid", { delay: 180 });
await wait(1800);
await page.locator("#find-co").fill("");
await page.locator("#find-co").blur();
// 3. Inside one report: the pen drawing, the waterfall, the big sentence, the strip.
await glide("#inside", 2000, 12);
await wait(3000);
await glide("#inside figure", 1600, 12);
await wait(2800);
await glide("#inside .font-condensed", 1600, 40);
await wait(3000);
// 4. Which risks are hot: the grid, then pick the AI risk.
await glide("#hot", 2000, 12);
await wait(2400);
await glide("#hot .grid", 1400, 12);
await wait(1500);
const ai = page.getByRole("button", { name: /^Artificial intelligence/ }).first();
if (await ai.isVisible().catch(() => false)) {
  await ai.click();
  await wait(2500);
}
// 5. The live previews, then open one company.
await glide("#deeper", 2400, 12);
await wait(2800);
await page.getByRole("link", { name: /One company/ }).first().click();
await page.waitForLoadState("load");
await wait(3500);
// 6. End card with the address.
await page.setContent(card("What do big companies admit about their risks?", SITE.replace(/^https?:\/\//, "")));
await wait(3000);

const video = page.video();
await context.close(); // videos are written when the context closes
const file = await video.path();
await browser.close();

const name = `demo-${new Date().toISOString().slice(0, 10)}.webm`;
renameSync(file, path.join(OUT, name));
rmSync(TMP, { recursive: true, force: true });
console.log(`Saved private/linkedin/${name}`);
