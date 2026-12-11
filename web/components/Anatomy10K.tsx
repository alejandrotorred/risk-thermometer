// [CODE] "Inside one report" (/companies; the wall alone is the homepage hero): one company's REAL risk section, cut into its paragraphs.
// Left: a waterfall, last year's paragraph count -> minus removed -> plus new -> this year's.
// Right: this year's report as a strip, one square per paragraph in reading order, coloured by
// what happened to it. The point, said in one sentence: most of a 10-K repeats; we read the rest.
// Idea from Simply Wall St's "what your broker tells you" waterfall (docs/research/ideas-from-similar-sites.md).
import Link from "next/link";
import CompanyLogo from "@/components/CompanyLogo";
import type { CompanyReport } from "@/lib/data";
import { dict, localePath, NUMBER_LOCALE, type Locale } from "@/lib/i18n";
import { ArrowRight } from "lucide-react";

type Kind = "same" | "rewritten" | "new";
const kindOf = (s: string | null): Kind => (s === "new" ? "new" : s === "changed" ? "rewritten" : "same");

// Redesign brief 2026-11-28: unchanged = --same, rewritten = --rewritten (the only other hue),
// new = the heat family. Removed is never a colour fill: a dashed outline and struck text.
const FILL: Record<Kind, string> = {
  same: "var(--same)",
  rewritten: "var(--rewritten)",
  new: "var(--heat-3)",
};

/** Counts for one report: this year's body paragraphs by kind, plus the removed ones. */
export function reportCounts(report: CompanyReport) {
  const body = report.paragraphs.filter((p) => p.kind === "body");
  const kinds = body.map((p) => kindOf(p.status));
  const n = { same: 0, rewritten: 0, new: 0 };
  for (const k of kinds) n[k]++;
  const removed = report.removed.filter((p) => p.kind === "body").length;
  return { kinds, n, removed, thisYear: body.length };
}

export default function Anatomy10K({ report, lang }: { report: CompanyReport; lang: Locale }) {
  const t = dict(lang).home.anatomy;
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  const { kinds, n, removed, thisYear } = reportCounts(report);
  const kept = n.same + n.rewritten;
  const lastYear = kept + removed;
  const y0 = report.oldYear ?? report.newYear - 1;
  const co = report.company;

  // Waterfall geometry (SVG units). Bars stand on a baseline; the two middle bars float.
  const W = 420;
  const H = 270;
  const base = 220;
  const top = 30;
  const max = Math.max(lastYear, thisYear, 1);
  const y = (v: number) => base - (v / max) * (base - top);
  const bw = 64;
  const x = (i: number) => 24 + i * 100;
  const label = (i: number, a: string, b: string) => (
    <g key={a}>
      <text x={x(i) + bw / 2} y={base + 20} textAnchor="middle" className="fill-ink-soft text-[15px]">{a}</text>
      <text x={x(i) + bw / 2} y={base + 38} textAnchor="middle" className="fill-ink-soft text-[14px]">{b}</text>
    </g>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:gap-14">
      <figure className="flex w-full max-w-[440px] flex-col gap-3">
        <figcaption className="flex items-center gap-2 text-sm font-semibold">
          <CompanyLogo ticker={co.ticker} className="size-5" />
          {t.caption(co.name, y0, report.newYear)}
        </figcaption>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.sr(co.name, lastYear, removed, n.new, thisYear)} className="w-full">
          <line x1={10} x2={W - 10} y1={base} y2={base} stroke="var(--line)" />
          {/* 1. last year */}
          <rect x={x(0)} y={y(lastYear)} width={bw} height={base - y(lastYear)} fill={FILL.same} />
          <text x={x(0) + bw / 2} y={y(lastYear) - 8} textAnchor="middle" className="fill-ink text-[18px] font-semibold">{fmt(lastYear)}</text>
          {/* 2. removed: hangs from the top of last year's bar */}
          <rect x={x(1)} y={y(lastYear)} width={bw} height={y(kept) - y(lastYear)} fill="none" stroke="var(--ink-2)" strokeDasharray="4 3" />
          <line x1={x(0) + bw} x2={x(1)} y1={y(lastYear)} y2={y(lastYear)} stroke="var(--line)" strokeDasharray="3 3" />
          <text x={x(1) + bw / 2} y={y(lastYear) - 8} textAnchor="middle" className="fill-ink-2 text-[18px] font-semibold line-through">−{fmt(removed)}</text>
          {/* 3. new: sits on what was kept */}
          <rect x={x(2)} y={y(kept + n.new)} width={bw} height={y(kept) - y(kept + n.new)} fill={FILL.new} />
          <line x1={x(1) + bw} x2={x(2)} y1={y(kept)} y2={y(kept)} stroke="var(--line)" strokeDasharray="3 3" />
          <text x={x(2) + bw / 2} y={y(kept + n.new) - 8} textAnchor="middle" className="fill-heat-4 text-[18px] font-semibold">+{fmt(n.new)}</text>
          {/* 4. this year: same + rewritten + new, stacked */}
          <rect x={x(3)} y={y(n.same)} width={bw} height={base - y(n.same)} fill={FILL.same} />
          <rect x={x(3)} y={y(kept)} width={bw} height={y(n.same) - y(kept)} fill={FILL.rewritten} />
          <rect x={x(3)} y={y(thisYear)} width={bw} height={y(kept) - y(thisYear)} fill={FILL.new} />
          <text x={x(3) + bw / 2} y={y(thisYear) - 8} textAnchor="middle" className="fill-ink text-[18px] font-semibold">{fmt(thisYear)}</text>
          {label(0, String(y0), t.paragraphs)}
          {label(1, t.removed, "")}
          {label(2, t.added, "")}
          {label(3, String(report.newYear), t.paragraphs)}
        </svg>
      </figure>

      <div className="flex flex-col gap-6">
        {/* The takeaway, with a hand-drawn arrow towards the strip below. */}
        <div className="relative">
          <p className="font-condensed max-w-[24ch] text-[clamp(26px,3vw,36px)] leading-[1.05]">
            {t.takeaway(fmt(n.same), fmt(thisYear), fmt(n.rewritten + n.new))}
          </p>
          <svg aria-hidden viewBox="0 0 120 70" className="absolute -bottom-12 left-[55%] hidden w-24 text-ink sm:block">
            <path d="M6 6 C 40 8, 70 20, 92 56" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M80 50 L 93 58 L 96 43" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-rule pt-4">
          <p className="text-[13px] font-semibold text-ink-soft">{t.strip(report.newYear)}</p>
          <ol aria-hidden className="flex flex-wrap gap-[3px]">
            {kinds.map((k, i) => (
              <li
                key={i}
                className="h-5 w-2.5"
                style={{ background: FILL[k] }}
              />
            ))}
          </ol>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-sm">
            {(["same", "rewritten", "new"] as const).map((k) => (
              <li key={k} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="inline-block h-3.5 w-2.5"
                  style={{ background: FILL[k] }}
                />
                <b className="tabular-nums">{fmt(n[k])}</b> {t.legend[k]}
              </li>
            ))}
            <li className="line-through decoration-ink-2">
              <b className="tabular-nums">{fmt(removed)}</b> {t.legend.removed}
            </li>
          </ul>
        </div>
        <Link
          href={localePath(lang, `/company/${co.ticker}`)}
          className="-my-1 w-fit py-1 text-sm font-semibold underline decoration-line underline-offset-4 hover:decoration-ink"
        >
          {t.link(co.name)} <ArrowRight aria-hidden className="icon-inline" />
        </Link>
      </div>
    </div>
  );
}

/** The homepage hero visual: this year's report as a wall, one square per paragraph in reading
 *  order, 16 columns. The conclusion comes first as the title (Criterio, 2026-12-07), then the
 *  wall, its legend, one note on how to read it, and the link to the company. */
export function ParagraphWall({ report, lang, label }: {
  report: CompanyReport;
  lang: Locale;
  label: { title: (co: string, changed: string, total: string) => string; note: string };
}) {
  const t = dict(lang).home.anatomy;
  const fmt = (x: number) => x.toLocaleString(NUMBER_LOCALE[lang]);
  const { kinds, n, removed, thisYear } = reportCounts(report);
  const co = report.company;
  return (
    <figure className="m-0 flex min-w-0 flex-col">
      <figcaption className="font-display mb-6 text-[clamp(22px,2vw,26px)] leading-[1.25]">
        {label.title(co.name, fmt(n.rewritten + n.new), fmt(thisYear))}
      </figcaption>
      <div role="img" aria-label={t.sr(co.name, n.same + n.rewritten + removed, removed, n.new, thisYear)} className="grid grid-cols-16 gap-1">
        {kinds.map((k, i) => (
          <span key={i} aria-hidden className="wall-sq block aspect-square" style={{ background: FILL[k], ["--i" as string]: i }} />
        ))}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-ink-2">
        {(["same", "rewritten", "new"] as const).map((k) => (
          <li key={k} className="flex items-center gap-2">
            <span aria-hidden className="size-3" style={{ background: FILL[k], boxSizing: "border-box", border: k === "same" ? "1px solid var(--rule)" : undefined }} />
            {fmt(n[k])} {t.legend[k]}
          </li>
        ))}
        <li>
          <span className="line-through">
            {fmt(removed)} {t.legend.removed}
          </span>{" "}
          {t.legend.notShown}
        </li>
      </ul>
      <p className="label-mono mt-4">{label.note}</p>
      <p className="mt-6">
        <Link
          href={localePath(lang, `/company/${co.ticker}`)}
          className="text-[15px] font-medium whitespace-nowrap underline decoration-rule underline-offset-4 hover:decoration-ink"
        >
          {t.link(co.name)} <ArrowRight aria-hidden className="icon-inline" />
        </Link>
      </p>
    </figure>
  );
}
