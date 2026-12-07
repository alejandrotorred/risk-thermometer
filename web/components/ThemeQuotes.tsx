// [CODE] "In their own words" on the Supply chain page: real 10-K paragraphs per theme,
// with the words that matched the theme highlighted, so the reader sees WHY a quote was picked.
// Server Component: no JavaScript in the browser.
// Colour rule (design.md, section 3): heat colours mean heat, so the highlight is neutral.
// Language: the labels follow the page (lib/i18n.tsx); the quotes stay in English
// (the companies' own words), marked lang="en" so screen readers pronounce them right.
import CompanyLogo from "@/components/CompanyLogo";
import Link from "next/link";
import type { Example, ThemeQuotes as Theme } from "@/lib/data";
import { SUPPLY_THEMES } from "@/lib/supply-themes";
import { dict, localePath, type Dict, type Locale } from "@/lib/i18n";
import { ArrowUpRight } from "lucide-react";

export default function ThemeQuotes({
  themes,
  nameOf,
  lang,
}: {
  themes: Theme[];
  nameOf: Map<string, string>;
  lang: Locale;
}) {
  const d = dict(lang);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-10 lg:grid-cols-3">
      {themes.map((t) => {
        // The pattern comes from the ENGLISH theme name; the heading uses the page's language.
        const pattern = SUPPLY_THEMES.find((s) => s.name === t.name)!.pattern;
        const shown = d.supply.themes[t.name] ?? t;
        return (
          <section key={t.name} className="flex flex-col gap-4">
            <h3 className="border-b border-line pb-1.5">
              <span className="block text-lg font-semibold">{shown.name}</span>
              <span className="text-sm text-ink-soft">{shown.plain}</span>
            </h3>
            {t.quotes.map((q) => (
              <Quote key={q.ticker} quote={q} pattern={pattern} name={nameOf.get(q.ticker) ?? q.ticker} lang={lang} d={d} />
            ))}
          </section>
        );
      })}
    </div>
  );
}

// Also used by the Emerging risks page.
export function Quote({
  quote: q,
  pattern,
  name,
  lang,
  d,
}: {
  quote: Example;
  pattern: RegExp;
  name: string;
  lang: Locale;
  d: Dict;
}) {
  // Some filings start a paragraph with a list bullet (▪, •). Inside a quote it is just noise.
  const text = q.text.replace(/^[\s▪•●◦·-]+/, "");
  return (
    <figure className="flex flex-col gap-2 border-l-2 border-line pl-3">
      <blockquote lang="en" className="text-sm leading-relaxed text-ink/85">
        <Highlight text={text} pattern={pattern} />
      </blockquote>
      <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
        <Link href={localePath(lang, `/company/${q.ticker}`)} className="flex items-center gap-1.5 font-semibold text-ink hover:underline">
          <CompanyLogo ticker={q.ticker} className="size-4" />
          {name}
        </Link>
        <span>{d.bars.fiscalYear(q.year)}</span>
        {/* Status stays neutral (design.md, 8c): new = white outline. */}
        {q.status === "new" && (
          <span className="rounded border border-ink/40 px-1.5 py-px text-[11px] text-ink">{d.bars.newThisYear}</span>
        )}
        {q.status === "changed" && (
          <span className="rounded border border-ink-soft/40 px-1.5 py-px text-[11px]">{d.supply.rewritten}</span>
        )}
        {q.url && (
          <a href={q.url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-ink">
            {d.bars.source}
             <ArrowUpRight aria-hidden className="icon-inline" />
          </a>
        )}
      </figcaption>
    </figure>
  );
}

/**
 * Wrap every match of the pattern in <mark>.
 * split() with a CAPTURE GROUP "( )" keeps the matches in the list, so the list goes
 * text, match, text, match, text... Odd positions (1, 3, 5...) are always the matches.
 */
function Highlight({ text, pattern }: { text: string; pattern: RegExp }) {
  const parts = text.split(new RegExp(`(${pattern.source})`, "i"));
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded-sm bg-ink/15 px-0.5 font-semibold text-ink">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
