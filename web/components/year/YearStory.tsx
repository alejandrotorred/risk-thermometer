"use client";
// The 2026 story page (/year/2026): a scroll tour built from docs/design/previews/year-2026-preview.html.
// [CODE] only: the page component (app/[lang]/year/2026/page.tsx) does all counting on the server
// (lib/year.ts) and passes plain numbers and words here. This file only draws and animates.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { localePath, NUMBER_LOCALE, type Locale } from "@/lib/i18n";
import { yearCopy } from "@/lib/year-copy";
import { everyPair, oneIn } from "@/lib/plain-numbers";
import "./year.css";

export type RaceRow = { slug: string; name: string; desc: string; before: number; after: number; more: number; fewer: number; pct: number };
export type NewsRow = { slug: string; name: string; monthly: (number | null)[]; pct: number; peak: string; peakAt: number };
export type SlopeCo = { name: string; before: number; after: number };
export type StoryData = {
  year: number;
  hero: { paragraphs: number; companies: number; topName: string; topWhat: string; added: number };
  guess: { options: { slug: string; name: string }[]; answer: string };
  ai: { fastest: boolean; before: number; after: number; more: number; fewer: number; comparable: number;
        mentionNow: number; total: number; tech: SlopeCo[]; rest: SlopeCo[] };
  race: RaceRow[];
  raceCompanies: number;
  news: NewsRow[];
  newsMeta: { from: string; to: string; start: number; fetched: string; worldHref: string };
  calendar: { label: string; tickers: string[] }[];
  peakMonth: string;
  warned: {
    months: { label: string; tenk: number; eightK: number; serious: { ticker: string; date: string; what: string; url: string }[] }[];
    total8k: number; serious: number; routine: number;
    pairs: { warnedDate: string; title: string; text: string; happenedDate: string; happenedTitle: string; url: string }[];
  };
  rare: { text: string; from: string; href: string; link: string } | null;
  watch: { key: string; name: string; plain: string; why: string | null; cos: number }[];
  foot: { scope: string; notAdvice: string; counter: string; methodHref: string; methodLink: string };
};

export const pctText = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}%`;
const heat = (share: number) =>
  share >= 0.75 ? "var(--heat-5)" : share >= 0.5 ? "var(--heat-4)" : share >= 0.25 ? "var(--heat-3)" : share >= 0.1 ? "var(--heat-2)" : "var(--heat-1)";

const RM = "(prefers-reduced-motion: reduce)";
export function useReduced() {
  return useSyncExternalStore(
    (cb) => { const m = matchMedia(RM); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => matchMedia(RM).matches,
    () => false,
  );
}

/** True once the element has been on screen (then stays true). */
export function useSeen<T extends Element>(threshold = 0.3): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, threshold]);
  return [ref, seen];
}

function CountUp({ to, run, ms = 1300, lang }: { to: number; run: boolean; ms?: number; lang: Locale }) {
  const reduced = useReduced();
  // Starts at the final number, so the server HTML (search engines, screen readers, no JavaScript)
  // has the real value; the count-up only runs once the number is on screen.
  const [v, setV] = useState(to);
  useEffect(() => {
    if (!run || reduced) return;
    const t0 = performance.now();
    let id = 0;
    const step = (t: number) => { const p = Math.min(1, (t - t0) / ms); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [run, to, ms, reduced]);
  return <>{(reduced ? to : v).toLocaleString(NUMBER_LOCALE[lang])}</>;
}

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [ref, seen] = useSeen<HTMLDivElement>(0.2);
  return <div ref={ref} className={`ys-reveal ${seen ? "ys-in" : ""} ${className}`}>{children}</div>;
}

export function Section({ id, eyebrow, title, children }: { id?: string; eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="ys-section" aria-labelledby={id ? `${id}-t` : undefined}>
      <div className="ys-wrap">
        <div className="ys-mono">{eyebrow}</div>
        <h2 id={id ? `${id}-t` : undefined} className="ys-h2">{title}</h2>
        {children}
      </div>
    </section>
  );
}

type Tip = { x: number; y: number; html: ReactNode } | null;

export default function YearStory({ d, lang }: { d: StoryData; lang: Locale }) {
  const t = yearCopy(lang);
  const [tip, setTip] = useState<Tip>(null);
  const showTip = (e: React.MouseEvent, html: ReactNode) =>
    setTip({ x: Math.min(e.clientX + 14, window.innerWidth - 300), y: e.clientY + 14, html });
  return (
    <div className="ys-page">
      <Hero d={d} lang={lang} />
      <Guess d={d} lang={lang} />
      <AiSpot d={d} lang={lang} />
      <Race d={d} lang={lang} showTip={showTip} hideTip={() => setTip(null)} />
      {d.news.length > 0 && <News d={d} lang={lang} />}
      <Calendar d={d} lang={lang} />
      <Warned d={d} lang={lang} />
      {d.rare && <Rare rare={d.rare} lang={lang} />}
      {d.watch.length > 0 && <Watch d={d} lang={lang} />}
      <footer className="ys-foot">
        <div className="ys-wrap">
          <h2 className="mb-3 text-lg font-semibold text-ink">{t.methodTitle}</h2>
          <p>{d.foot.scope}</p>
          <p>{d.foot.counter}</p>
          <p>{d.foot.notAdvice}</p>
          <Link href={d.foot.methodHref} className="font-semibold text-ink underline">{d.foot.methodLink} ↗</Link>
        </div>
      </footer>
      {tip && <div className="ys-tip" style={{ left: tip.x, top: tip.y }} role="status">{tip.html}</div>}
    </div>
  );
}

function Hero({ d, lang }: { d: StoryData; lang: Locale }) {
  const t = yearCopy(lang);
  const reduced = useReduced();
  const [ref, seen] = useSeen<HTMLDivElement>(0.35);
  const [lit, setLit] = useState(0);
  useEffect(() => {
    if (!seen || reduced) return;
    let i = 0;
    const id = setInterval(() => { i++; setLit(i); if (i >= d.hero.added) clearInterval(id); }, 28);
    return () => clearInterval(id);
  }, [seen, reduced, d.hero.added]);
  return (
    <section className={`ys-section ys-hero`}>
      <div className="ys-wrap">
        <div className="ys-mono">{t.eyebrow(d.year)}</div>
        <h1 className={`ys-serif ys-count`}><CountUp to={d.hero.paragraphs} run ms={1800} lang={lang} /></h1>
        <p className={`ys-serif ys-sub`}>{t.countLine(d.hero.companies, d.year)}</p>
        <div ref={ref} className={`ys-reveal ${seen ? "ys-in" : ""} ys-winner`}>
          <div>
            <div className="ys-mono">{t.riskOfYear}</div>
            <div className={`ys-serif ys-winnerName`}>{d.hero.topName}</div>
            <p className="ys-soft" style={{ margin: "12px 0 0", maxWidth: 560 }}>
              {d.hero.topWhat}{" "}
              <b className="text-ink">{t.addedLine(d.hero.added, d.hero.companies)}</b>
            </p>
          </div>
          <div className="ys-dots" role="img" aria-label={t.addedLine(d.hero.added, d.hero.companies)}>
            {Array.from({ length: d.hero.companies }, (_, i) => <i key={i} className={i < (reduced && seen ? d.hero.added : lit) ? "ys-on" : ""} />)}
          </div>
        </div>
        <a className="ys-cue" href="#guess">{t.startTour} ↓</a>
      </div>
    </section>
  );
}

function Guess({ d, lang }: { d: StoryData; lang: Locale }) {
  const t = yearCopy(lang);
  const [pick, setPick] = useState<string | null>(null);
  const reduced = useReduced();
  const row = (slug: string) => d.race.find((r) => r.slug === slug)!;
  const ans = row(d.guess.answer);
  const choose = (slug: string) => {
    setPick(slug);
    setTimeout(() => document.getElementById("ai")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" }), 1600);
  };
  return (
    <Section id="guess" eyebrow={t.guessEyebrow} title={t.guessTitle}>
      <p className="ys-lede">{t.guessText}</p>
      <div className="ys-choices">
        {d.guess.options.map((o) => (
          <button key={o.slug} type="button" disabled={!!pick} onClick={() => choose(o.slug)}
            className={pick ? (o.slug === d.guess.answer ? "ys-right" : o.slug === pick ? "ys-wrong" : "") : ""}>
            {o.name}
          </button>
        ))}
      </div>
      <p className="ys-feedback" aria-live="polite">
        {pick && (pick === d.guess.answer ? `${t.guessRight} ` : `${t.guessWrong(row(pick).name, pctText(row(pick).pct))} `)}
        {pick && `${t.guessAnswer(ans.name, pctText(ans.pct), ans.before, ans.after)} ↓`}
      </p>
    </Section>
  );
}

function AiSpot({ d, lang }: { d: StoryData; lang: Locale }) {
  const t = yearCopy(lang);
  const a = d.ai;
  const [group, setGroup] = useState<"tech" | "rest">("tech");
  const [statsRef, statsSeen] = useSeen<HTMLDivElement>(0.3);
  const pct = a.before ? Math.round((a.after / a.before - 1) * 100) : 0;
  const pair = everyPair(a.before, a.after);
  const cos = a[group];
  const fell = a.tech.filter((c) => c.after < c.before).map((c) => c.name);
  const first = a.rest.filter((c) => c.before === 0 && c.after > 0).map((c) => c.name);
  const top = a.tech.toSorted((x, y) => y.after - y.before - (x.after - x.before))[0];
  const note = group === "tech" ? (top ? t.techNote(top.name, top.before, top.after, fell) : "") : t.restNote(first);
  return (
    <Section id="ai" eyebrow={t.aiEyebrow} title={a.fastest ? t.aiTitle(d.year) : t.aiTitlePlain}>
      <div ref={statsRef} className={`ys-reveal ${statsSeen ? "ys-in" : ""} ys-stats`}>
        <div><div className={`ys-serif ys-big`}>{pct > 0 ? "+" : ""}<CountUp to={pct} run={statsSeen} lang={lang} />%</div>
          <div>{t.aiMore}<br /><span className="ys-mono">{t.aiMoreSub(a.before, a.after, a.comparable)}</span>{pair && <><br /><span className="ys-soft">{t.aiEvery(pair[0], pair[1])}</span></>}</div></div>
        <div><div className={`ys-serif ys-big`}><CountUp to={a.more} run={statsSeen} lang={lang} />{t.of(a.comparable)}</div>
          <div>{t.aiWroteMore}<br /><span className="ys-mono">{t.aiWroteMoreSub(a.fewer)}</span></div></div>
        <div><div className={`ys-serif ys-big`}><CountUp to={a.mentionNow} run={statsSeen} lang={lang} />{t.of(a.total)}</div>
          <div>{t.aiMention}<br /><span className="ys-mono">{t.aiMentionSub(a.mentionNow, a.total)}</span></div></div>
      </div>
      <div className="ys-toolbar" role="group" style={{ marginTop: 48 }}>
        {(["tech", "rest"] as const).map((g) => (
          <button key={g} type="button" aria-pressed={group === g} className={group === g ? "ys-on" : ""} onClick={() => setGroup(g)}>
            {g === "tech" ? t.tabTech : t.tabRest}
          </button>
        ))}
      </div>
      <div className="ys-slopeWrap">
        <Slope key={group} cos={cos} lang={lang} />
        <p className="ys-note">{note}</p>
      </div>
    </Section>
  );
}

function Slope({ cos, lang }: { cos: SlopeCo[]; lang: Locale }) {
  const t = yearCopy(lang);
  const [ref, seen] = useSeen<SVGSVGElement>(0.25);
  const reduced = useReduced();
  const [drawn, setDrawn] = useState(false);
  useEffect(() => { if (seen) { const id = requestAnimationFrame(() => setDrawn(true)); return () => cancelAnimationFrame(id); } }, [seen]);
  const yMax = Math.max(4, Math.ceil(Math.max(...cos.flatMap((c) => [c.before, c.after])) / 4) * 4);
  const X0 = 110, X1 = 430, Y = (v: number) => 330 - (v / yMax) * 300;
  const labels = cos.map((c) => ({ ...c, y: Y(c.after) })).toSorted((p, q) => p.y - q.y);
  for (let i = 1; i < labels.length; i++) labels[i].y = Math.max(labels[i].y, labels[i - 1].y + 16);
  return (
    <svg ref={ref} className="ys-slope" viewBox="0 0 640 360" role="img" aria-label={t.axisAi(yMax)}>
      <text className="ys-ax" x={X0} y={350} textAnchor="middle">{t.axisBefore}</text>
      <text className="ys-ax" x={X1} y={350} textAnchor="middle">{t.axisAfter}</text>
      <text className="ys-ax" x={0} y={12}>{t.axisAi(yMax)}</text>
      <line x1={X0} y1={20} x2={X0} y2={330} stroke="var(--rule)" />
      <line x1={X1} y1={20} x2={X1} y2={330} stroke="var(--rule)" />
      {labels.map((c, i) => {
        const up = c.after > c.before;
        const col = !up ? "var(--heat-1)" : c.after / Math.max(c.before, 1) >= 2 ? "var(--heat-5)" : "var(--heat-4)";
        const len = Math.hypot(X1 - X0, Y(c.after) - Y(c.before));
        const on = drawn || reduced;
        return (
          <g key={c.name} className={`ys-co ${on ? "ys-in" : ""}`} style={{ transitionDelay: reduced ? "0ms" : `${i * 90}ms` }}>
            <title>{`${c.name}: ${c.before} → ${c.after}`}</title>
            <line className="ys-ln" x1={X0} y1={Y(c.before)} x2={X1} y2={Y(c.after)} stroke={col} strokeDasharray={len} strokeDashoffset={on ? 0 : len} />
            <circle cx={X0} cy={Y(c.before)} r={4} fill={col} />
            <circle cx={X1} cy={Y(c.after)} r={4} fill={col} />
            <text className="ys-ax" x={X0 - 10} y={Y(c.before) + 4} textAnchor="end">{c.before}</text>
            <text x={X1 + 12} y={c.y + 4}><tspan fontWeight={600}>{c.name}</tspan> <tspan className="ys-ax">{`${c.before} → ${c.after}`}</tspan></text>
          </g>
        );
      })}
    </svg>
  );
}

function Race({ d, lang, showTip, hideTip }: { d: StoryData; lang: Locale; showTip: (e: React.MouseEvent, h: ReactNode) => void; hideTip: () => void }) {
  const t = yearCopy(lang);
  const [mode, setMode] = useState<"pct" | "cos">("pct");
  const [ref, seen] = useSeen<HTMLDivElement>(0.2);
  const ROW = 40, N = d.raceCompanies;
  const key = (r: RaceRow) => (mode === "pct" ? r.pct : r.more - r.fewer);
  const order = d.race.toSorted((x, y) => key(y) - key(x) || y.pct - x.pct).map((r) => r.slug);
  const max = Math.max(1, ...d.race.map((r) => Math.abs(key(r))));
  const [lo, hi] = mode === "pct" ? t.keyPct : t.keyCos;
  return (
    <Section id="race" eyebrow={t.raceEyebrow} title={t.raceTitle(d.race.length)}>
      <p className="ys-lede">{t.raceText(d.raceCompanies)}</p>
      <div className="ys-toolbar" role="group">
        {(["pct", "cos"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} className={mode === m ? "ys-on" : ""} onClick={() => setMode(m)}>
            {m === "pct" ? t.viewPct : t.viewCos}
          </button>
        ))}
      </div>
      <div className="ys-key" aria-hidden><span>← {lo}</span><span>{hi} →</span></div>
      <div ref={ref} className="ys-race" style={{ height: d.race.length * ROW }}>
        {d.race.map((r) => {
          const v = seen ? key(r) : 0, w = (Math.abs(v) / max) * 50;
          const tipHtml = <><b>{r.name}</b><br />{r.desc}<br /><span style={{ opacity: 0.75 }}>{t.raceTip(r.before, r.after, r.more, r.fewer)}</span></>;
          return (
            <button key={r.slug} type="button" className="ys-row" style={{ top: order.indexOf(r.slug) * ROW }}
              onMouseMove={(e) => showTip(e, tipHtml)} onMouseLeave={hideTip} onClick={(e) => showTip(e, tipHtml)} onBlur={hideTip}
              aria-label={`${r.name}: ${pctText(r.pct)}. ${t.raceTip(r.before, r.after, r.more, r.fewer)}`}>
              <span className="ys-lab">{r.name}</span>
              <span className="ys-track">
                <span className="ys-zero" />
                <span className="ys-bar" style={{ width: `${w}%`, left: `${v >= 0 ? 50 : 50 - w}%`, background: v > 0 ? heat(r.more / N) : "var(--heat-1)" }} />
              </span>
              <span className="ys-val">{!seen ? "" : mode === "pct" ? `${r.pct > 0 ? "▲ " : r.pct < 0 ? "▼ " : ""}${pctText(r.pct)}` : `${r.more} / ${r.fewer}`}</span>
            </button>
          );
        })}
      </div>
      <p className="ys-calm">{t.calm}</p>
    </Section>
  );
}

/** Change in news, as heat: louder = warmer, quieter = blue-grey (same steps as the owner-approved preview). */
export const newsFill = (v: number) =>
  v >= 100 ? "var(--heat-5)" : v >= 30 ? "var(--heat-4)" : v >= 10 ? "var(--heat-3)" : v > 0 ? "var(--heat-2)" : v > -20 ? "var(--heat-1)" : "var(--rewritten)";
export const newsText = (v: number) => (v >= 100 ? "var(--heat-5)" : v > 0 ? "var(--heat-4)" : "var(--rewritten)");

function News({ d, lang }: { d: StoryData; lang: Locale }) {
  const t = yearCopy(lang);
  const m = d.newsMeta;
  const [ref, seen] = useSeen<HTMLDivElement>(0.15);
  const reduced = useReduced();
  const [old, now, quiet, loud] = t.newsLegend(d.year);
  return (
    <Section id="news" eyebrow={t.newsEyebrow} title={t.newsTitle}>
      <p className="ys-lede">{t.newsText(m.from, m.to, d.year)}</p>
      <div className="ys-legend ys-mono" aria-hidden>
        <span><i style={{ background: "var(--rule)" }} />{old}</span>
        <span><i style={{ background: "var(--heat-4)" }} />{now}</span>
        <span><i style={{ background: "var(--heat-1)" }} />{quiet}</span>
        <span><i style={{ background: "var(--ink)", borderRadius: "50%", width: 8, height: 8 }} />{loud}</span>
      </div>
      <div ref={ref} className="ys-news">
        {d.news.map((r, k) => {
          const vals = r.monthly.filter((v): v is number => v != null);
          const max = Math.max(...vals), n = r.monthly.length, s = m.start;
          const px = (i: number) => (i / (n - 1)) * 220, py = (v: number) => 64 - (v / max) * 58;
          const line = (a: number, b: number) => r.monthly.slice(a, b).flatMap((v, j) => (v == null ? [] : [`${px(a + j)},${py(v)}`])).join(" ");
          const col = newsFill(r.pct);
          const pctTxt = pctText(r.pct);
          return (
            <div key={r.slug} className={`ys-reveal ${seen ? "ys-in" : ""} ys-newsCell`} style={{ transitionDelay: reduced ? "0ms" : `${k * 50}ms` }}>
              <h3><span>{r.name}</span><span className="ys-mono" style={{ color: newsText(r.pct) }}>{pctTxt}</span></h3>
              <div className="ys-newsPlot">
              <svg viewBox="0 0 220 70" preserveAspectRatio="none" role="img" aria-label={`${r.name}: ${t.newsChange(pctTxt, d.year, r.peak)}`}>
                <polygon points={`${px(s)},64 ${line(s, n)} ${px(n - 1)},64`} fill={col} opacity={0.28} />
                <polyline points={line(0, s + 1)} fill="none" stroke="var(--rule)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                <polyline points={line(s, n)} fill="none" stroke={col} strokeWidth={2.2} vectorEffect="non-scaling-stroke" />
              </svg>
              <span className="ys-newsDot" style={{ left: `${(r.peakAt / (n - 1)) * 100}%`, top: `${(py(r.monthly[r.peakAt] ?? 0) / 70) * 100}%` }} aria-hidden />
              </div>
              <div className="ys-mono ys-newsPeak">{t.newsPeak(r.peak)}</div>
            </div>
          );
        })}
      </div>
      <p className="ys-mono" style={{ marginTop: 20 }}>{t.newsSource(m.fetched)}</p>
      <Link href={m.worldHref} className="ys-cue">{t.newsMore} →</Link>
    </Section>
  );
}

function Calendar({ d, lang }: { d: StoryData; lang: Locale }) {
  const t = yearCopy(lang);
  const [ref, seen] = useSeen<HTMLDivElement>(0.3);
  const reduced = useReduced();
  const busiest = d.calendar.reduce((b, m, i) => (m.tickers.length > d.calendar[b].tickers.length ? i : b), 0);
  const [sel, setSel] = useState(busiest);
  const m = d.calendar[sel];
  return (
    <Section id="calendar" eyebrow={t.calEyebrow} title={t.calTitle(d.peakMonth)}>
      <p className="ys-lede">{t.calText}</p>
      <div ref={ref} className={`ys-months ${seen ? "ys-monthsIn" : ""}`}>
        {d.calendar.map((mo, i) => (
          <button key={mo.label} type="button" className={`ys-month ${i === sel ? "ys-sel" : ""}`} aria-label={t.calMonth(mo.label, mo.tickers.length)}
            aria-pressed={i === sel} onClick={() => setSel(i)}>
            {mo.tickers.map((tk, j) => <span key={tk} style={{ transitionDelay: reduced ? "0ms" : `${i * 60 + j * 18}ms` }} />)}
          </button>
        ))}
      </div>
      <div className={`ys-mlabels ys-mono`}>{d.calendar.map((mo) => <span key={mo.label}>{mo.label}</span>)}</div>
      <div className="ys-picked" aria-live="polite">
        <b>{t.calPicked(m.label, m.tickers.length)}</b><br />
        <span className="ys-mono">{m.tickers.map((tk, i) => (
          <span key={tk}>{i > 0 && " · "}<Link href={localePath(lang, `/company/${tk}`)} className="underline-offset-2 hover:underline">{tk}</Link></span>
        ))}</span>
      </div>
    </Section>
  );
}

function Warned({ d, lang }: { d: StoryData; lang: Locale }) {
  const t = yearCopy(lang);
  const w = d.warned;
  const [ref, seen] = useSeen<HTMLDivElement>(0.3);
  const all = w.months.flatMap((m, i) => m.serious.map((e, j) => ({ ...e, k: `${i}-${j}` })));
  const [sel, setSel] = useState(all.find((e) => e.what && w.pairs.some((p) => p.url === e.url))?.k ?? all[0]?.k);
  const picked = all.find((e) => e.k === sel);
  const maxTenk = Math.max(1, ...w.months.map((m) => m.tenk)), max8k = Math.max(1, ...w.months.map((m) => m.eightK));
  return (
    <Section id="warned" eyebrow={t.whEyebrow} title={t.whTitle}>
      <p className="ys-lede">{t.whText(d.hero.companies, d.year, w.total8k.toLocaleString(NUMBER_LOCALE[lang]), w.serious, oneIn(w.serious, w.total8k))}</p>
      <div ref={ref} className="ys-lanes">
        <span />
        {w.months.map((m) => <span key={m.label} className="ys-mono" style={{ textAlign: "center" }}>{m.label}</span>)}
        <span className="ys-laneHead">{t.laneWarned}<br /><span className="ys-mono">{t.laneWarnedSub}</span></span>
        {w.months.map((m) => (
          <div key={m.label} className="ys-cell">
            <span className="ys-n">{m.tenk || ""}</span>
            <span className="ys-b" style={{ height: seen ? (m.tenk / maxTenk) * 50 : 0, background: "var(--heat-3)" }} />
          </div>
        ))}
        <span className="ys-laneHead">{t.laneHappened}<br /><span className="ys-mono">{t.laneHappenedSub}</span></span>
        {w.months.map((m, i) => (
          <div key={m.label} className={`ys-cell ys-cellEv`}>
            {m.serious.map((e, j) => {
              const k = `${i}-${j}`;
              return (
                <button key={k} type="button" className={`ys-evdot ${k === sel ? "ys-sel" : ""}`} aria-pressed={k === sel}
                  aria-label={`${e.ticker}: ${e.what}`} onClick={() => setSel(k)}>{e.ticker}</button>
              );
            })}
            <span className="ys-n">{m.eightK}</span>
            <span className="ys-b" style={{ height: seen ? (m.eightK / max8k) * 40 : 0, background: "var(--band)" }} />
          </div>
        ))}
      </div>
      <p className="ys-mono" style={{ marginTop: 14 }}>{t.whKey}</p>
      {picked && (
        <div className="ys-picked" aria-live="polite">
          <b>{picked.ticker} · {picked.date}</b><br />
          <span>{picked.what}</span> · <a href={picked.url} className="underline" target="_blank" rel="noreferrer">{t.filing} ↗</a>
        </div>
      )}
      {w.pairs.length > 0 && (
        <Reveal className="ys-pairs">
          {w.pairs.flatMap((p) => [
            <div key={`${p.url}-w`}><div className="ys-mono">{t.warnedK(p.warnedDate)}</div><b>{p.title}</b><br /><span className="ys-soft">{p.text}</span></div>,
            <div key={`${p.url}-h`}><div className="ys-mono">{t.happenedK(p.happenedDate)}</div><b>{p.happenedTitle}</b><br />
              <a href={p.url} className="text-sm underline" target="_blank" rel="noreferrer">{t.filing} ↗</a></div>,
          ])}
        </Reveal>
      )}
      {w.routine > 0 && <p className="ys-mono" style={{ marginTop: 20 }}>{t.routineNote(w.routine)}</p>}
    </Section>
  );
}

function Rare({ rare, lang }: { rare: NonNullable<StoryData["rare"]>; lang: Locale }) {
  const t = yearCopy(lang);
  const ref = useRef<HTMLParagraphElement>(null);
  const reduced = useReduced();
  const words = rare.text.split(" ");
  const [k, setK] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const on = () => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
      setK(Math.round(p * words.length));
    };
    const id = requestAnimationFrame(on);
    addEventListener("scroll", on, { passive: true });
    return () => { cancelAnimationFrame(id); removeEventListener("scroll", on); };
  }, [reduced, words.length]);
  return (
    <Section id="rare" eyebrow={t.rareTitle} title={t.rareHead}>
      <p ref={ref} className="ys-quote" lang="en">
        “{words.map((w, i) => <span key={i} className={reduced || i < k ? "ys-lit" : ""}>{w}{i < words.length - 1 ? " " : ""}</span>)}”
      </p>
      <p className="ys-mono" style={{ marginTop: 20 }}>{rare.from} · <Link href={rare.href} className="underline">{rare.link} ↗</Link></p>
    </Section>
  );
}

function Watch({ d, lang }: { d: StoryData; lang: Locale }) {
  const t = yearCopy(lang);
  const [open, setOpen] = useState<string | null>(null);
  const [ref, seen] = useSeen<HTMLDivElement>(0.3);
  return (
    <Section id="watch" eyebrow={t.watchTitle(d.year + 1)} title={t.watchHead}>
      <p className="ys-lede">{t.watchTap}</p>
      <div ref={ref} className="ys-cards">
        {d.watch.map((w) => (
          <button key={w.key} type="button" className={`ys-card ${open === w.key ? "ys-open" : ""}`} aria-expanded={open === w.key}
            onClick={() => setOpen(open === w.key ? null : w.key)}>
            <div className="ys-num"><CountUp to={w.cos} run={seen} ms={900} lang={lang} /></div>
            <div className="ys-mono">{t.watchCos(w.cos)}</div>
            <h3>{w.name}</h3>
            <p className="ys-soft" style={{ margin: 0 }}>{w.plain}</p>
            {w.why && <div className="ys-why"><p>{w.why}</p></div>}
            {w.why && <span className="ys-more">{open === w.key ? `${t.whyClose} ↑` : `${t.whyOpen} ↓`}</span>}
          </button>
        ))}
      </div>
      <Link href={localePath(lang, "/emerging")} className="mt-6 inline-block text-sm font-semibold underline">{t.watchLink} →</Link>
    </Section>
  );
}
