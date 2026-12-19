"use client";
// The "companies vs the world" chapter (/year/2026/world), from docs/design/previews/year-2026-world-preview.html.
// [CODE] only: app/[lang]/year/2026/world/page.tsx counts on the server (lib/world.ts); this file draws.
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { NUMBER_LOCALE, type Locale } from "@/lib/i18n";
import { worldCopy } from "@/lib/world-copy";
import { corner, prediction, type Agreement, type Corner } from "@/lib/world";
import { newsText, pctText, Section, useReduced, useSeen } from "./YearStory";
import "./year.css";

export type WorldRow = {
  slug: string; name: string; query: string; news25: number; news26: number;
  tenk: number; before: number; after: number; sources: Record<string, number | null>; agree: Agreement | null; agreeNow: Agreement | null;
};
export type WorldData = {
  year: number;
  rows: WorldRow[];
  focusName: string;
  focusAgree: Agreement | null;
  bars: { label: string; pct: number; fed: boolean }[];
  officials: { key: string; name: string; values: number[]; prev: number | null; now: number | null; from: string; to: string }[];
  fetched: string;
  backHref: string;
};

type Tip = { x: number; y: number; html: ReactNode } | null;

/** False in the server HTML (charts drawn full, for no-JavaScript readers and search engines),
 *  true once the page runs in the browser, so off-screen charts can start empty and animate in. */
function useArmed() {
  const [armed, setArmed] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- runs once after hydration on purpose
  useEffect(() => setArmed(true), []);
  return armed;
}

/** Only risks whose news sources agree on the latest year's direction (a split is no basis for a forecast). */
const forecast = (rows: WorldRow[]) => prediction(rows.filter((r) => r.agreeNow === "all" || r.agreeNow === "most"));

export default function WorldStory({ d, lang }: { d: WorldData; lang: Locale }) {
  const t = worldCopy(lang);
  const louder = d.rows.filter((r) => r.news25 > 0);
  const watch = forecast(d.rows).up.slice(0, 2).map((r) => r.name.toLowerCase()).join(` ${t.and} `);
  const [tip, setTip] = useState<Tip>(null);
  const showTip = (e: React.MouseEvent, html: ReactNode) =>
    setTip({ x: Math.min(e.clientX + 14, window.innerWidth - 300), y: e.clientY + 14, html });
  return (
    <div className="ys-page">
      <section className="ys-section ys-hero">
        <div className="ys-wrap">
          <Link href={d.backHref} className="ys-mono underline">{t.back(d.year)}</Link>
          <div className="ys-mono" style={{ marginTop: 32 }}>{t.eyebrow(d.year)}</div>
          <h1 className="ys-serif ys-wTitle">{t.title}</h1>
          <p className="ys-sub" style={{ marginBottom: 20 }}>{t.answer(louder.length, louder.filter((r) => r.tenk > 0).length, d.year, watch)}</p>
          <p className="ys-lede" style={{ marginBottom: 12 }}>{t.lede(d.rows.length)}</p>
          <p className="ys-lede" style={{ marginBottom: 0 }}>{t.timing(d.year)}</p>
        </div>
      </section>
      <Scatter d={d} lang={lang} showTip={showTip} hideTip={() => setTip(null)} />
      <Sources d={d} lang={lang} />
      <Prediction d={d} lang={lang} />
      <Method d={d} lang={lang} />
      {tip && <div className="ys-tip" style={{ left: tip.x, top: tip.y }} role="status">{tip.html}</div>}
    </div>
  );
}

/** Two chart sizes: wide screens get names next to the dots; phones get a narrower chart with a
 *  number in each dot and a numbered list below (names at phone size would be about 5px tall). */
const WIDE = { W: 900, H: 585, L: 70, R: 860, TOP: 44, B: 500, r: 7 };
const NARROW = { W: 360, H: 470, L: 40, R: 350, TOP: 36, B: 410, r: 7.5 };
const PHONE = "(max-width: 640px)";
function useCompact() {
  return useSyncExternalStore(
    (cb) => { const m = matchMedia(PHONE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => matchMedia(PHONE).matches,
    () => false,
  );
}
const CAP = 90; // a news change above this sits at the right edge, with its real value in the label

function Scatter({ d, lang, showTip, hideTip }: { d: WorldData; lang: Locale; showTip: (e: React.MouseEvent, h: ReactNode) => void; hideTip: () => void }) {
  const t = worldCopy(lang);
  const [ref, seen] = useSeen<SVGSVGElement>(0.25);
  const reduced = useReduced();
  const full = !useArmed() || seen || reduced;
  const compact = useCompact();
  const { W, H, L, R, TOP, B, r: dotR } = compact ? NARROW : WIDE;
  const T = d.rows.toSorted((a, b) => b.news25 - a.news25); // numbered by news change on phones
  const cx = (r: WorldRow) => Math.min(r.news25, CAP);
  const xs = T.map(cx), ys = T.map((r) => r.tenk);
  const pad = (a: number, b: number) => [Math.min(-5, a) - 8, Math.max(5, b) + 8];
  const [x0, x1] = pad(Math.min(...xs), Math.max(...xs)), [y0, y1] = pad(Math.min(...ys), Math.max(...ys));
  const X = (v: number) => L + ((v - x0) / (x1 - x0)) * (R - L), Y = (v: number) => B - ((v - y0) / (y1 - y0)) * (B - TOP);
  const ticks = (a: number, b: number, step: number) => { const o: number[] = []; for (let v = Math.ceil(a / step) * step; v <= b; v += step) o.push(v); return o; };
  const xStep = x1 - x0 > 120 ? 40 : 20;
  const heat = (v: number) => (v >= 20 ? "var(--heat-5)" : v >= 8 ? "var(--heat-4)" : v >= 3 ? "var(--heat-3)" : v > 0 ? "var(--heat-2)" : "var(--heat-1)");

  // Labels: right of the dot, moved up/down (or to the left) until they overlap no other label or dot.
  type Box = { x: number; y: number; w: number; h: number };
  const dots = T.map((r) => [X(cx(r)), Y(r.tenk)] as const);
  const placed: Box[] = [];
  const hits = (b: Box) => placed.some((p) => b.x < p.x + p.w && b.x + b.w > p.x && b.y < p.y + p.h && b.y + b.h > p.y)
    || dots.some(([px, py]) => px > b.x - 7 && px < b.x + b.w + 7 && py > b.y - 7 && py < b.y + b.h + 7);
  const label = (r: WorldRow) => (r.news25 > CAP ? `${r.name} (${pctText(r.news25)} →)` : r.name);
  const boxes: Box[] = [];
  if (!compact) for (const i of T.map((_, i) => i).toSorted((a, b) => dots[a][1] - dots[b][1])) {
    const [px, py] = dots[i], w = label(T[i]).length * 6.4, h = 14;
    let best: Box | null = null;
    for (let k = 0; k < 12 && !best; k++) for (const side of [1, -1]) {
      const dy = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 15;
      const b = { x: side > 0 ? px + 10 : px - 10 - w, y: py - 10 + dy, w, h };
      if (b.x > L - 40 && b.x + b.w < R + 40 && !hits(b)) { best = b; break; }
    }
    best ??= { x: px - 10 - w, y: py - 10, w, h };
    placed.push(best);
    boxes[i] = best;
  }

  // Phones: dots closer than one dot width are drawn as one mark (else their numbers hide each other).
  const clusters: number[][] = [];
  if (compact) for (let i = 0; i < T.length; i++) {
    const near = clusters.find((c) => c.some((j) => Math.hypot(dots[i][0] - dots[j][0], dots[i][1] - dots[j][1]) < dotR * 2));
    if (near) near.push(i); else clusters.push([i]);
  }

  const groups: Record<Corner, string[]> = { both: [], companiesAhead: [], newsAhead: [], quiet: [] };
  for (const r of T.toSorted((a, b) => b.news25 - a.news25)) groups[corner(r.news25, r.tenk)].push(r.name);
  const reading: [string, string[]][] = [[t.readBoth, groups.both], [t.readAhead, groups.companiesAhead], [t.readGap, groups.newsAhead], [t.readQuiet, groups.quiet]];
  const tipFor = (r: WorldRow) => (
    <><b>{r.name}</b><br />{t.tipNews(d.year - 1, pctText(r.news25))}<br />{t.tipCo(pctText(r.tenk), r.before, r.after)}<br />{t.tipNews(d.year, pctText(r.news26))}</>
  );

  return (
    <Section id="followed" eyebrow={t.scEyebrow} title={t.scTitle}>
      <p className="ys-lede">{t.scAcross(d.year)}<br />{t.scUp}<br />{t.scHow}</p>
      <svg ref={ref} className={`ys-scatter ${compact ? "ys-compact" : ""}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.scChartLabel}>
        <rect x={X(0)} y={TOP} width={R - X(0)} height={Y(0) - TOP} fill="var(--heat-4)" opacity={0.07} />
        <rect x={L} y={Y(0)} width={X(0) - L} height={B - Y(0)} fill="var(--rewritten)" opacity={0.07} />
        <line x1={L} y1={Y(0)} x2={R} y2={Y(0)} stroke="var(--ink-3)" />
        <line x1={X(0)} y1={TOP} x2={X(0)} y2={B} stroke="var(--ink-3)" />
        <text className="ys-q" x={R - 6} y={TOP + 18} textAnchor="end">{t.corners.both}</text>
        {!compact && <text className="ys-q" x={X(0) - 8} y={TOP + 18} textAnchor="end">{t.corners.companiesAhead}</text>}
        <text className="ys-q" x={R - 6} y={B - 10} textAnchor="end">{t.corners.newsAhead}</text>
        {!compact && <text className="ys-q" x={X(0) - 8} y={B - 10} textAnchor="end">{t.corners.quiet}</text>}
        <text className="ys-axl" x={R} y={B + 46} textAnchor="end">{t.moreNews}</text>
        <text className="ys-axl" x={L} y={B + 46}>{t.lessNews}</text>
        <text className="ys-axl" x={X(0) + 8} y={TOP - 18}>{t.wroteMore}</text>
        <text className="ys-axl" x={X(0) + 8} y={B + 4}>{t.wroteLess}</text>
        {!compact && <text className="ys-ax" x={(L + R) / 2} y={B + 72} textAnchor="middle">{t.axisNote(d.year)}</text>}
        {ticks(x0, x1, xStep).map((v) => <text key={`x${v}`} className="ys-ax" x={X(v)} y={B + 24} textAnchor="middle">{pctText(v)}</text>)}
        {ticks(y0, y1, 10).map((v) => <text key={`y${v}`} className="ys-ax" x={L - 8} y={Y(v) + 4} textAnchor="end">{pctText(v)}</text>)}
        {compact && clusters.map((c, k) => {
          // Phones: one mark per group of touching dots, numbered like the list below ("4·5").
          const text = c.map((i) => i + 1).join("·"), first = T[c[0]];
          const px = c.reduce((s, i) => s + dots[i][0], 0) / c.length, py = c.reduce((s, i) => s + dots[i][1], 0) / c.length;
          const w = Math.max(dotR * 2, text.length * 6 + 6);
          const tip = <>{c.map((i, j) => <span key={T[i].slug}>{j > 0 && <><br /><br /></>}{tipFor(T[i])}</span>)}</>;
          return (
            <g key={first.slug} className="ys-pt" aria-hidden onMouseMove={(e) => showTip(e, tip)} onMouseLeave={hideTip} onClick={(e) => showTip(e, tip)}
              style={{ opacity: full ? 1 : 0, transition: "opacity .4s", transitionDelay: reduced ? "0ms" : `${k * 60}ms` }}>
              <rect x={px - w / 2} y={py - dotR} width={w} height={dotR * 2} rx={dotR} fill={heat(first.tenk)} stroke="var(--ink)" strokeWidth={0.6} />
              <text x={px} y={py + 3.5} textAnchor="middle" className="ys-dotNum" style={{ fill: first.tenk >= 8 ? "#fff" : "var(--ink)" }}>{text}</text>
            </g>
          );
        })}
        {!compact && T.map((r, i) => {
          const [px, py] = dots[i], b = boxes[i], left = b.x < px, lx = left ? b.x + b.w : b.x;
          return (
            <g key={r.slug} className="ys-pt" tabIndex={0} aria-label={`${r.name}: ${t.tipNews(d.year - 1, pctText(r.news25))}; ${t.tipCo(pctText(r.tenk), r.before, r.after)}`}
              onMouseMove={(e) => showTip(e, tipFor(r))} onMouseLeave={hideTip} onClick={(e) => showTip(e, tipFor(r))}>
              <line x1={px} y1={py} x2={lx} y2={b.y + 10} stroke="var(--rule)" />
              <circle cx={px} cy={py} r={full ? dotR : 0} fill={heat(r.tenk)} stroke="var(--ink)" strokeWidth={0.6} style={{ transitionDelay: reduced ? "0ms" : `${i * 60}ms` }} />
              <text x={lx} y={b.y + 11} textAnchor={left ? "end" : "start"}>{label(r)}</text>
            </g>
          );
        })}
      </svg>
      {compact && (
        <>
          <p className="ys-mono" style={{ marginTop: 8 }}>{t.axisNote(d.year)}</p>
          <ol className="ys-dotKey">
            {T.map((r) => (
              <li key={r.slug}><span>{r.name}</span><span className="ys-mono">{t.keyLine(pctText(r.news25), pctText(r.tenk))}</span></li>
            ))}
          </ol>
        </>
      )}
      <p className="ys-lede" style={{ marginTop: 20 }}>
        {reading.filter(([, list]) => list.length).map(([head, list]) => <span key={head}><b>{head}</b> {list.join(", ")}. </span>)}
      </p>
    </Section>
  );
}

function Sources({ d, lang }: { d: WorldData; lang: Locale }) {
  const t = worldCopy(lang);
  const loc = NUMBER_LOCALE[lang];
  const [ref, seen] = useSeen<HTMLDivElement>(0.3);
  const reduced = useReduced();
  const full = !useArmed() || seen || reduced;
  const max = Math.max(...d.bars.map((b) => b.pct));
  const groups: Record<Agreement, string[]> = { all: [], most: [], split: [] };
  for (const r of d.rows.toSorted((a, b) => b.news25 - a.news25)) if (r.agree) groups[r.agree].push(r.name);
  return (
    <Section id="sources" eyebrow={t.srcEyebrow} title={t.srcTitle(d.focusName, d.focusAgree === "all")}>
      <p className="ys-lede">{t.srcText(d.focusName, d.year - 1)}</p>
      <div ref={ref} className="ys-bars">
        {d.bars.map((b) => (
          <div key={b.label} className="ys-srcBar">
            <div>{b.label}</div>
            <div className="ys-barTrack"><div className={`ys-barFill ${b.fed ? "ys-fed" : ""}`} style={{ width: full ? `${Math.max(0, (b.pct / max) * 100)}%` : 0 }} /></div>
            <b className="ys-serif">{pctText(b.pct)}<span className="ys-mono">{t.times((1 + b.pct / 100).toLocaleString(loc, { maximumFractionDigits: 1 }))}</span></b>
          </div>
        ))}
      </div>
      <h3 className="ys-h3">{t.tallyTitle(d.year - 1)}</h3>
      <div className="ys-tally">
        {(["all", "most", "split"] as const).map((k) => (
          <div key={k}>
            <div className="ys-serif ys-tallyBig" style={{ color: k === "all" ? "var(--heat-4)" : k === "split" ? "var(--rewritten)" : "var(--ink)" }}>{groups[k].length}</div>
            <div className="ys-mono">{t.tally[k]}</div>
            <ul>{groups[k].map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
        ))}
      </div>
      <p className="ys-mono" style={{ marginTop: 16 }}>{t.srcNote}</p>

      <h3 className="ys-h3" style={{ marginTop: 56 }}>{t.offTitle}</h3>
      <p className="ys-lede">{t.offText}</p>
      <div className="ys-news">
        {d.officials.map((o) => {
          const n = o.values.length, mx = Math.max(...o.values, 100);
          const px = (i: number) => (i / (n - 1)) * 220, py = (v: number) => 64 - (v / mx) * 58;
          const pts = o.values.map((v, i) => `${px(i)},${py(v)}`).join(" ");
          return (
            <div key={o.key} className="ys-newsCell">
              <h3><span>{o.name}</span></h3>
              {o.prev != null && o.now != null && (
                <div className="ys-mono" style={{ color: newsText(o.prev) }}>{t.offChange(pctText(o.prev), d.year - 1, pctText(o.now), d.year)}</div>
              )}
              <div className="ys-newsPlot">
                <svg viewBox="0 0 220 70" preserveAspectRatio="none" aria-hidden>
                  <line x1={0} x2={220} y1={py(100)} y2={py(100)} stroke="var(--ink-3)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                  <polygon points={`0,64 ${pts} 220,64`} fill="var(--heat-4)" opacity={0.18} />
                  <polyline points={pts} fill="none" stroke="var(--heat-4)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                </svg>
              </div>
              <div className="ys-mono ys-newsPeak">{t.offRange(o.from, o.to)}</div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function Prediction({ d, lang }: { d: WorldData; lang: Locale }) {
  const t = worldCopy(lang);
  const p = forecast(d.rows);
  const item = (r: WorldRow) => (
    <li key={r.slug}><b className="ys-serif" style={{ color: r.news26 > 0 ? "var(--heat-4)" : "var(--rewritten)" }}>{r.name}</b><br />
      <span className="ys-mono">{t.predLine(pctText(r.news26), d.year)}</span></li>
  );
  return (
    <Section id="prediction" eyebrow={t.predEyebrow} title={t.predTitle(d.year + 1)}>
      <p className="ys-lede">{t.predText(d.year + 1)}</p>
      <div className="ys-pred">
        <div><div className="ys-mono">{t.predUp}</div><ol>{p.up.length ? p.up.map(item) : <li>{t.predNone}</li>}</ol></div>
        <div><div className="ys-mono">{t.predDown}</div><ol>{p.down.map(item)}</ol></div>
      </div>
      <div className="ys-stamp ys-mono">{t.stamp(d.fetched, d.year + 1)}</div>
    </Section>
  );
}

function Method({ d, lang }: { d: WorldData; lang: Locale }) {
  const t = worldCopy(lang);
  return (
    <section className="ys-section" style={{ borderBottom: 0 }} aria-labelledby="method-t">
      <div className="ys-wrap">
        <div className="ys-mono">{t.methodEyebrow}</div>
        <h2 id="method-t" className="ys-h2">{t.methodTitle}</h2>
        <p className="ys-lede">{t.methodText}</p>
        <div className="ys-tableWrap">
          <table className="ys-table">
            <thead><tr><th>{t.thSource}</th><th>{t.thWhat}</th><th>{t.thCount}</th></tr></thead>
            <tbody>{t.sources.map(([a, b, c]) => <tr key={a}><td><b>{a}</b></td><td>{b}</td><td>{c}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="ys-tableWrap" style={{ marginTop: 32 }}>
          <table className="ys-table">
            <thead><tr><th>{t.thRisk}</th><th>{t.thSearch}</th><th>{t.thChange(d.year - 1)}</th><th>{t.thChange(d.year)}</th></tr></thead>
            <tbody>{d.rows.map((r) => (
              <tr key={r.slug}><td>{r.name}</td><td className="ys-mono">{r.query}</td><td>{pctText(r.news25)}</td><td>{pctText(r.news26)}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <p className="ys-mono" style={{ marginTop: 16 }}>{t.fetched(d.fetched)}</p>
        <Link href={d.backHref} className="ys-mono underline" style={{ display: "inline-block", marginTop: 24 }}>{t.back(d.year)}</Link>
      </div>
    </section>
  );
}
