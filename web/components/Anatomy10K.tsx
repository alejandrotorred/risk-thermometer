// [CODE] "Inside one report" (homepage): one company's REAL risk section, cut into its paragraphs.
// Left: a waterfall, last year's paragraph count -> minus removed -> plus new -> this year's.
// Right: this year's report as a strip, one square per paragraph in reading order, coloured by
// what happened to it. The point, said in one sentence: most of a 10-K repeats; we read the rest.
// Idea from Simply Wall St's "what your broker tells you" waterfall (docs/ideas-from-similar-sites.md).
import Link from "next/link";
import CompanyLogo from "@/components/CompanyLogo";
import type { CompanyReport } from "@/lib/data";
import { dict, localePath, NUMBER_LOCALE, type Locale } from "@/lib/i18n";

type Kind = "same" | "rewritten" | "new";
const kindOf = (s: string | null): Kind => (s === "new" ? "new" : s === "changed" ? "rewritten" : "same");

const FILL: Record<Kind | "removed", string> = {
  same: "var(--off)",
  rewritten: "var(--insert)",
  new: "var(--mark)",
  removed: "var(--delete)",
};

export default function Anatomy10K({ report, lang }: { report: CompanyReport; lang: Locale }) {
  const t = dict(lang).home.anatomy;
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  const body = report.paragraphs.filter((p) => p.kind === "body");
  const kinds = body.map((p) => kindOf(p.status));
  const n = { same: 0, rewritten: 0, new: 0 };
  for (const k of kinds) n[k]++;
  const removed = report.removed.filter((p) => p.kind === "body").length;
  const thisYear = body.length;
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
          <rect x={x(0)} y={y(lastYear)} width={bw} height={base - y(lastYear)} fill="var(--line)" />
          <text x={x(0) + bw / 2} y={y(lastYear) - 8} textAnchor="middle" className="fill-ink text-[18px] font-semibold">{fmt(lastYear)}</text>
          {/* 2. removed: hangs from the top of last year's bar */}
          <rect x={x(1)} y={y(lastYear)} width={bw} height={y(kept) - y(lastYear)} fill={FILL.removed} />
          <line x1={x(0) + bw} x2={x(1)} y1={y(lastYear)} y2={y(lastYear)} stroke="var(--line)" strokeDasharray="3 3" />
          <text x={x(1) + bw / 2} y={y(lastYear) - 8} textAnchor="middle" className="fill-delete text-[18px] font-semibold">−{fmt(removed)}</text>
          {/* 3. new: sits on what was kept */}
          <rect x={x(2)} y={y(kept + n.new)} width={bw} height={y(kept) - y(kept + n.new)} fill={FILL.new} stroke="var(--insert)" strokeWidth={1.5} />
          <line x1={x(1) + bw} x2={x(2)} y1={y(kept)} y2={y(kept)} stroke="var(--line)" strokeDasharray="3 3" />
          <text x={x(2) + bw / 2} y={y(kept + n.new) - 8} textAnchor="middle" className="fill-insert text-[18px] font-semibold">+{fmt(n.new)}</text>
          {/* 4. this year: same + rewritten + new, stacked */}
          <rect x={x(3)} y={y(n.same)} width={bw} height={base - y(n.same)} fill="var(--line)" />
          <rect x={x(3)} y={y(kept)} width={bw} height={y(n.same) - y(kept)} fill={FILL.rewritten} />
          <rect x={x(3)} y={y(thisYear)} width={bw} height={y(kept) - y(thisYear)} fill={FILL.new} stroke="var(--insert)" strokeWidth={1.5} />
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

        <div className="mt-6 flex flex-col gap-3 border border-line bg-panel p-4 sm:p-5">
          <p className="text-[13px] font-semibold text-ink-soft">{t.strip(report.newYear)}</p>
          <ol aria-hidden className="flex flex-wrap gap-[3px]">
            {kinds.map((k, i) => (
              <li
                key={i}
                className="h-5 w-2.5"
                style={{ background: FILL[k], outline: k === "new" ? "1.5px solid var(--insert)" : undefined, outlineOffset: -1.5 }}
              />
            ))}
          </ol>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-sm">
            {(["same", "rewritten", "new"] as const).map((k) => (
              <li key={k} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="inline-block h-3.5 w-2.5"
                  style={{ background: FILL[k], outline: k === "new" ? "1.5px solid var(--insert)" : undefined, outlineOffset: -1.5 }}
                />
                <b className="tabular-nums">{fmt(n[k])}</b> {t.legend[k]}
              </li>
            ))}
            <li className="flex items-center gap-2">
              <span aria-hidden className="inline-block h-3.5 w-2.5" style={{ background: FILL.removed }} />
              <b className="tabular-nums">{fmt(removed)}</b> {t.legend.removed}
            </li>
          </ul>
        </div>
        <Link
          href={localePath(lang, `/company/${co.ticker}`)}
          className="-my-1 w-fit py-1 text-sm font-semibold underline decoration-line underline-offset-4 hover:decoration-ink"
        >
          {t.link(co.name)} →
        </Link>
      </div>
    </div>
  );
}
