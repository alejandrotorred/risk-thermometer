// [CODE] The share image (1200 x 630): the picture LinkedIn, WhatsApp, X and Slack show when
// someone shares a link to the site. Built by Next.js itself (next/og, free, no outside
// service at visit time), with TODAY's real redline: the same paragraph and count as the
// homepage hero (lib/hero.ts). Pages without their own image inherit this one.
import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/logo";
import site from "@/site.config.json";
import { getTopicGrid } from "@/lib/data";
import { getHero } from "@/lib/hero";
import { dict, type Locale } from "@/lib/i18n";
import { HOME_COPY } from "@/lib/home-copy";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Risk Thermometer: what big US companies add to the risk section of their annual reports";

// Colours copied from globals.css (the image cannot read CSS variables).
const C = { desk: "#f3f5f8", page: "#ffffff", ink: "#0d1424", soft: "#3b4356", line: "#aeb6c3", insert: "#1640d6", del: "#b3261e", mark: "#fff0a3" };

/** Downloads one IBM Plex font as TTF while the image is built (Google Fonts sends TTF to
 *  simple clients). If it fails, the image still renders with the default font. */
async function plex(family: string, weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const lang = ((await params).lang === "es" ? "es" : "en") as Locale;
  const t = dict(lang).home;
  const grid = await getTopicGrid();
  const { hero, count } = await getHero(grid, lang);

  // A short excerpt: the changes plus a little of the kept text, about two lines.
  const pieces: { text: string; kind: string }[] = [];
  let chars = 0;
  const BUDGET = 150; // characters of kept text around the changes
  for (const k of hero?.pieces ?? []) {
    if (k.kind !== "same") {
      pieces.push(k);
      continue;
    }
    // Kept text: only as many words as still fit, then "…".
    const words: string[] = [];
    for (const w of k.text.split(/\s+/)) {
      if (chars + w.length > BUDGET) break;
      words.push(w);
      chars += w.length + 1;
    }
    if (words.length) pieces.push({ text: words.join(" ") + (words.length < k.text.split(/\s+/).length ? "…" : ""), kind: "same" });
    if (chars >= BUDGET - 10) break;
  }

  const [cond, sans, serif] = await Promise.all([plex("IBM Plex Sans Condensed", 700), plex("IBM Plex Sans", 500), plex("IBM Plex Serif", 400)]);
  const fonts = [
    cond && { name: "Cond", data: cond, weight: 700 as const },
    sans && { name: "Sans", data: sans, weight: 500 as const },
    serif && { name: "Serif", data: serif, weight: 400 as const },
  ].filter((f): f is { name: string; data: ArrayBuffer; weight: 400 | 500 | 700 } => !!f);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.desk, padding: "52px 64px", fontFamily: "Sans", color: C.ink }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24 }}>
          {/* The logo, "Change bar" (lib/logo.ts). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoDataUri()} width={44} height={44} alt="" />
          <span style={{ fontWeight: 500 }}>{site.name}</span>
          <span style={{ color: C.soft, marginLeft: "auto" }}>{site.url.replace("https://", "")}</span>
        </div>

        <div style={{ display: "flex", fontFamily: "Cond", fontWeight: 700, fontSize: 54, lineHeight: 1.02, marginTop: 26, maxWidth: 1000, letterSpacing: -0.5 }}>
          {HOME_COPY[lang].h1}
        </div>

        {hero && (
          <div style={{ display: "flex", position: "relative", marginTop: "auto" }}>
            {/* The second sheet, peeking out under the page. */}
            <div style={{ position: "absolute", left: 8, top: 8, right: -8, bottom: -8, background: C.page, border: `1px solid ${C.line}` }} />
            <div style={{ display: "flex", flexDirection: "column", width: "100%", background: C.page, border: `1px solid ${C.line}`, borderTop: `4px solid ${C.insert}`, padding: "22px 30px 24px" }}>
              <div style={{ display: "flex", fontSize: 18, color: C.soft }}>{t.redline.label(hero.company, hero.y0, hero.y1)}</div>
              <div style={{ display: "flex", flexWrap: "wrap", fontFamily: "Serif", fontSize: 24, lineHeight: 1.45, marginTop: 8 }}>
                {pieces.map((k, i) => (
                  <span
                    key={i}
                    style={
                      k.kind === "removed"
                        ? { color: C.del, textDecoration: "line-through", marginRight: 7 }
                        : k.kind === "added"
                          ? { color: C.insert, background: C.mark, textDecoration: "underline", marginRight: 7 }
                          : { marginRight: 7 }
                    }
                  >
                    {k.text}
                  </span>
                ))}
              </div>
              {count && (
                <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 14, fontSize: 20, color: C.soft }}>
                  <span style={{ fontFamily: "Cond", fontWeight: 700, fontSize: 40, color: C.insert }}>{count.n}</span>
                  {t.redline.note(count.n, count.total, count.topicName)}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    ),
    { ...size, fonts },
  );
}
