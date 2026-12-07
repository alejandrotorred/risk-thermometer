// [CODE] Records a short, muted demo video of the LIVE homepage for LinkedIn (`npm run demo`).
// A real browser (Playwright, dev-only) scrolls through the page like a visitor on a phone: a
// title card, the paragraph wall, the hottest risks, the risk of the day, the company finder
// (opens Nvidia), "Just filed" and "Cooling down" on /now, then an end card with the address.
// Output: private/linkedin/demo-<date>.mp4, 1080x1350 (4:5, the shape LinkedIn's feed shows best):
// the phone layout (540 px wide) at double sharpness, so the text is big enough on a phone.
// Frames come from Chrome's screencast (real device pixels). Playwright's own recordVideo writes the
// page at CSS size (540x675) and pads the rest of a 1080x1350 frame with grey, so it is not used.
// Needs ffmpeg on PATH. The video file is not committed (see .gitignore).
import { chromium } from "playwright";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const config = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../site.config.json"), "utf8"));
const SITE = process.env.DEMO_URL ?? config.url;
const OUT = path.resolve(import.meta.dirname, "../../private/linkedin");
const TMP = path.join(OUT, ".video-tmp");
const viewport = { width: 540, height: 675 };
const size = { width: 1080, height: 1350 };

mkdirSync(TMP, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });

// Warm the cache, so the real visit paints at once (this page is not recorded).
const warm = await context.newPage();
await warm.goto(SITE, { waitUntil: "load" });
await warm.waitForTimeout(3000);
await warm.close();

const page = await context.newPage();

// Screencast: Chrome sends a JPEG each time the screen changes, with its time. Saved as numbered files.
const frames = [];
const cdp = await context.newCDPSession(page);
cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
  const file = `f${String(frames.length).padStart(5, "0")}.jpg`;
  writeFileSync(path.join(TMP, file), Buffer.from(data, "base64"));
  frames.push({ file, t: metadata.timestamp });
  cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: size.width, maxHeight: size.height, everyNthFrame: 1 });
const wait = (ms) => page.waitForTimeout(ms);

/** A full-screen card in the site's cream colours (title and end cards). */
const card = (big, small) => `<!doctype html><html><body style="margin:0;height:100vh;display:flex;flex-direction:column;
  justify-content:center;gap:20px;padding:0 40px;background:#f4efe6;color:#1c1a17;font-family:'IBM Plex Sans',sans-serif">
  <div style="font-size:14px;font-family:monospace;color:#6b645a">${config.name}</div>
  <div style="font-size:44px;line-height:1.06;font-family:Newsreader,Georgia,serif;letter-spacing:-.01em">${big}</div>
  <div style="font-size:19px;color:#524c44">${small}</div>
  <div style="height:1px;width:100%;background:#d9d0c0"></div></body></html>`;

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
// 1. The headline, then the paragraph wall: one real report, paragraph by paragraph.
await wait(2600);
await glide("main section .bg-raised", 1600, 12);
await wait(7000);
// 2. The hottest risks, then the risk of the day.
await glide("#risks", 1800, 12);
await wait(3500);
await glide("#risks + p", 1400, 120);
await wait(3000);
// 3. Find a company: type a name, open it.
await glide("#companies", 1600, 12);
await page.locator("#find-co").click();
await page.keyboard.type("nvid", { delay: 180 });
await wait(1600);
await page.keyboard.press("ArrowDown");
await page.keyboard.press("Enter");
await page.waitForLoadState("load");
await wait(1500);
if (!page.url().includes("/company/")) await page.goto(`${SITE}/company/NVDA`, { waitUntil: "load" });
await wait(3500);
await page.mouse.wheel(0, 700);
await wait(3000);
// 4. What changed lately: just filed, then cooling down.
await page.goto(`${SITE}/now`, { waitUntil: "load" });
await wait(1200);
await glide("#just-filed", 1600, 12);
await wait(3500);
// "Cooling down" only shows in months when a risk is fading.
if (await page.locator("#cooling").count()) {
  await glide("#cooling", 1800, 12);
  await wait(3500);
}
// 6. End card with the address.
await page.setContent(card("What do big companies admit about their risks?", SITE.replace(/^https?:\/\//, "")));
await wait(3000);

await cdp.send("Page.stopScreencast");
await browser.close();

// Each frame stays on screen until the next one: ffmpeg's concat list with durations, then 30 fps H.264.
const end = Date.now() / 1000;
const list = frames
  .map((f, i) => `file '${f.file}'\nduration ${((frames[i + 1]?.t ?? end) - f.t).toFixed(3)}`)
  .join("\n");
writeFileSync(path.join(TMP, "list.txt"), `${list}\nfile '${frames.at(-1).file}'\n`);
const name = `demo-${new Date().toISOString().slice(0, 10)}.mp4`;
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", path.join(TMP, "list.txt"),
  "-vf", `scale=${size.width}:${size.height}:flags=lanczos,fps=30`, "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p",
  "-movflags", "+faststart", "-an", path.join(OUT, name)]);
rmSync(TMP, { recursive: true, force: true });
console.log(`Saved private/linkedin/${name} (${frames.length} frames)`);
