// One comparison: /compare/nvda-vs-amd. The first suggested pairs are built ahead of time;
// any other pair is built on its first visit and then kept (like the company pages).
import CompanyLogo from "@/components/CompanyLogo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ComparePicker from "@/components/ComparePicker";
import { clip, comparePair, pairSlug, parsePair, type RiskRow, type Side, SUGGESTED } from "@/lib/compare";
import { type CompanyReport, getCompanies, getCompanyReport, getTopicGrid } from "@/lib/data";
import { FingerprintFlower, fingerprintCopy } from "@/components/Fingerprint";
import { maxFresh, type Petal, petalsOf } from "@/lib/fingerprint";
import { heatOf, tileStyle } from "@/lib/heat";
import { dict, localePath, type Locale, sectorName, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { PREBUILT_PAIRS } from "@/lib/prebuild";
import { ArrowLeft } from "lucide-react";

export async function generateStaticParams() {
  const have = new Set((await getCompanies()).map((c) => c.ticker));
  return SUGGESTED.slice(0, PREBUILT_PAIRS).filter(([a, b]) => have.has(a) && have.has(b)).map(([a, b]) => ({ pair: pairSlug(a, b) }));
}

/** Both companies, or null if the address is wrong or we do not follow one of them. */
async function load(pair: string) {
  const tickers = parsePair(pair);
  if (!tickers) return null;
  const [a, b] = await Promise.all(tickers.map((t) => getCompanyReport(t)));
  return a && b ? { a, b } : null;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/compare/[pair]">): Promise<Metadata> {
  const [{ pair }, lang] = await Promise.all([params, getLang()]);
  const both = await load(pair);
  if (!both) notFound(); // a real 404 status, before the page starts streaming
  const t = dict(lang).compare;
  const [na, nb] = [both.a.company.name, both.b.company.name];
  return { title: t.meta(na, nb), description: t.metaDescription(na, nb) };
}

export default async function PairPage({ params }: PageProps<"/[lang]/compare/[pair]">) {
  const lang = await getLang();
  const t = dict(lang).compare;
  return (
    <main className="mx-auto flex w-full max-w-[1080px] flex-col gap-12 px-4 pt-10 pb-24 sm:px-6">
      <Link href={localePath(lang, "/compare")} className="-mt-3 -mb-9 w-fit py-3 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="icon-inline" /> {t.back}
      </Link>
      <Suspense fallback={<p className="text-ink-soft">{dict(lang).company.loading}</p>}>
        {params.then(({ pair }) => (
          <Comparison pair={pair} lang={lang} />
        ))}
      </Suspense>
    </main>
  );
}

async function Comparison({ pair, lang }: { pair: string; lang: Locale }) {
  const both = await load(pair);
  if (!both) notFound();
  const [grid, companies] = await Promise.all([getTopicGrid(), getCompanies()]);
  const d = dict(lang);
  const t = d.compare;
  const { a, b } = both;
  const topics = grid.topics.map((x) => ({ slug: x.slug, name: topicName(lang, x.slug, x.name) }));
  const cmp = comparePair(a, b, topics);
  const k = topics.length;
  const na = cmp.rows.filter((r) => r.a.state === "added").length;
  const nb = cmp.rows.filter((r) => r.b.state === "added").length;
  const [A, B] = [a.company.name, b.company.name];
  // Risk fingerprints on one shared scale, so petal lengths compare across the two.
  const heated = topics.map((x) => ({ ...x, step: heatOf(((grid.added[x.slug]?.length ?? 0) / Math.max(1, grid.companies.length)) * 100).step }));
  const [pa, pb] = [a, b].map((r) => petalsOf(r.paragraphs.filter((p) => p.kind === "body"), heated));
  const scale = Math.max(maxFresh(pa), maxFresh(pb));
  const fp = fingerprintCopy(lang);

  return (
    <>
      <header className="flex flex-col gap-6">
        <h1 className="font-condensed text-[clamp(44px,8vw,96px)] leading-[0.9] tracking-[-0.03em]">
          {A} <span className="text-ink-soft">vs</span> {B}
        </h1>
        <p className="max-w-[46ch] text-[clamp(20px,2.4vw,26px)] leading-snug">
          {t.takeaway(A, B, na, nb, cmp.both.length, k)}
        </p>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
          <CompanyCard report={a} petals={pa} scale={scale} lang={lang} />
          <CompanyCard report={b} petals={pb} scale={scale} lang={lang} />
        </div>
        <p className="max-w-[70ch] text-sm text-ink-soft">
          <span className="font-medium text-ink">{fp.h2}.</span> {fp.howLong} {fp.howColour} {fp.dot} {fp.compareNote} {fp.note}
        </p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-2 lg:gap-6">
        <OnlyOne rows={cmp.onlyA} me={a} other={b} pick="a" lang={lang} />
        <OnlyOne rows={cmp.onlyB} me={b} other={a} pick="b" lang={lang} />
      </div>

      {cmp.both.length > 0 && (
        <section aria-labelledby="both" className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h2 id="both" className="text-[clamp(28px,4vw,40px)] leading-none">{t.bothTitle}</h2>
            <p className="max-w-[62ch] text-ink-soft">{t.bothText}</p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {cmp.both.map((r) => (
              <li key={r.slug} className="rounded-full border px-3 py-1.5 text-sm font-medium" style={tileStyle(4)}>
                {r.name}
                <span className="ml-2 tabular-nums opacity-80">{r.a.added}, {r.b.added}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="table" className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h2 id="table" className="text-[clamp(28px,4vw,40px)] leading-none">{t.tableTitle}</h2>
          <p className="max-w-[62ch] text-ink-soft">{t.tableText}</p>
        </div>
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-ink-soft">
              <th scope="col" className="w-[40%] py-2 pr-2 font-medium">{t.risk}</th>
              <th scope="col" className="py-2 pr-2 font-medium">{a.company.ticker}</th>
              <th scope="col" className="py-2 font-medium">{b.company.ticker}</th>
            </tr>
          </thead>
          <tbody>
            {cmp.rows.map((r) => (
              <tr key={r.slug} className="border-b border-line/60">
                <th scope="row" className="py-2 pr-2 text-left font-medium break-words">{r.name}</th>
                <td className="py-2 pr-2"><Cell side={r.a} lang={lang} /></td>
                <td className="py-2"><Cell side={r.b} lang={lang} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="max-w-[70ch] border-l-2 border-heat-3 pl-3 text-sm text-ink-soft">{t.note}</p>

      <section className="flex flex-col gap-4 rounded-2xl border border-line p-5">
        <h2 className="text-xl font-semibold">{d.compare.h1}</h2>
        <ComparePicker lang={lang} companies={companies} a={a.company.ticker} b={b.company.ticker} />
      </section>
    </>
  );
}

function CompanyCard({ report, petals, scale, lang }: { report: CompanyReport; petals: Petal[]; scale: number; lang: Locale }) {
  const t = dict(lang).compare;
  const body = report.paragraphs.filter((p) => p.kind === "body");
  const added = body.filter((p) => p.status === "new").length;
  const changed = body.filter((p) => p.status === "changed").length;
  return (
    <Link
      href={localePath(lang, `/company/${report.company.ticker}`)}
      className="flex items-center gap-4 rounded-2xl border border-line bg-panel p-4 transition hover:border-ink/50"
    >
      <FingerprintFlower petals={petals} max={scale} name={report.company.name} lang={lang} className="size-24 shrink-0 sm:size-28" />
      <span className="flex min-w-0 flex-col gap-1">
      <span className="text-sm text-ink-soft">
        {sectorName(lang, report.company.sector)}, <span className="font-semibold tracking-wide">{report.company.ticker}</span>
      </span>
      <span className="flex items-center gap-2.5 text-lg font-semibold">
        <CompanyLogo ticker={report.company.ticker} className="size-7" />
        {report.company.name}
      </span>
      <span className="text-sm text-ink-soft tabular-nums">{t.stat(report.newYear, added, changed)}</span>
      </span>
    </Link>
  );
}

function OnlyOne({ rows, me, other, pick, lang }: {
  rows: RiskRow[]; me: CompanyReport; other: CompanyReport; pick: "a" | "b"; lang: Locale;
}) {
  const t = dict(lang).compare;
  const [name, otherName] = [me.company.name, other.company.name];
  const id = `only-${pick}`;
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 id={id} className="text-[clamp(26px,3.4vw,36px)] leading-none">{t.onlyTitle(name)}</h2>
        <p className="text-ink-soft">{t.onlyText(name, otherName)}</p>
      </div>
      {rows.length === 0 ? (
        <p className="text-ink-soft">
          {/* No new paragraph at all reads differently from "nothing the other did not add". */}
          {me.paragraphs.some((p) => p.kind === "body" && p.status === "new") ? t.noneOnly(name) : t.noneAtAll(name)}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => {
            const mine = r[pick];
            const theirs = r[pick === "a" ? "b" : "a"];
            return (
              <li key={r.slug} className="flex flex-col gap-2 rounded-2xl border border-line bg-panel p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="text-lg font-semibold leading-tight">{r.name}</span>
                  <span className="rounded-full border px-2 py-0.5 text-xs font-medium tabular-nums" style={tileStyle(4)}>
                    {t.cell("added", mine.paragraphs, mine.added)}
                  </span>
                </div>
                {mine.quote && (
                  <blockquote className="border-l-2 border-line pl-3 text-[15px] leading-relaxed whitespace-pre-line" lang="en">
                    {quoted(clip(mine.quote.text))}
                  </blockquote>
                )}
                <p className="text-sm text-ink-soft">{t.otherSays(otherName, theirs.state === "added" ? "mentions" : theirs.state)}</p>
              </li>
            );
          })}
        </ul>
      )}
      <Link href={localePath(lang, `/company/${me.company.ticker}`)} className="text-sm underline underline-offset-4 hover:text-ink-soft">
        {t.openCompany(name)}
      </Link>
    </section>
  );
}

function Cell({ side, lang }: { side: Side; lang: Locale }) {
  const t = dict(lang).compare;
  const label = t.cell(side.state, side.paragraphs, side.added);
  if (side.state === "added")
    return (
      <span title={t.stateLong.added} className="inline-block rounded-full border px-2 py-0.5 font-medium tabular-nums" style={tileStyle(4)}>
        {label}
      </span>
    );
  return (
    <span title={t.stateLong[side.state]} className="tabular-nums text-ink-soft">
      {label}
    </span>
  );
}

/** Quote marks around a quote, unless the text already starts with one. */
const quoted = (text: string) => (/^[“"]/.test(text) ? text : `“${text}”`);
