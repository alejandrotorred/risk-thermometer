// [CODE] "Findings" on /now: a dated list of one-sentence discoveries (data: lib/findings.ts,
// text: lib/findings-copy.ts). Each row: date + type label, the finding, a source line and one link.
// Cream style: thin rules between rows, no boxes, colour none (the sentences carry no heat scale).
import type { Finding } from "@/lib/findings";
import { FINDINGS_COPY } from "@/lib/findings-copy";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { displayName } from "@/lib/sec-name";
import { MoreLink } from "@/components/Section";
import { ArrowRight } from "lucide-react";
import { localePath, NUMBER_LOCALE, type Locale } from "@/lib/i18n";

export default function Findings({ findings, companies, lang }: { findings: Finding[]; companies: number; lang: Locale }) {
  const t = FINDINGS_COPY[lang];
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  const day = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(NUMBER_LOCALE[lang], { day: "numeric", month: "short", timeZone: "UTC" });
  const theme = (key: string) => EMERGING_THEMES.find((e) => e.key === key)?.copy[lang].name ?? key;

  // One finding -> [sentence, source line, link]. A link that leaves the site is a plain <a>.
  const row = (f: Finding): [string, string, { href: string; text: string; external?: boolean; plain?: boolean }] => {
    switch (f.kind) {
      case "cyber":
        return [
          t.cyber(displayName(f.company)),
          t.source.events,
          f.ticker ? { href: `/company/${f.ticker}`, text: t.more.company } : { href: f.url, text: t.more.sec, external: true },
        ];
      case "events":
        return [t.events(f.companies, t.item[f.item] ?? t.itemFallback(f.item), fmt), t.source.events, { href: `/now#events/${f.item}/${f.from}`, text: t.more.events, plain: true }];
      case "filing": {
        const form = f.form.replace("-", "‑"); // "10‑K" never breaks across lines
        return [
          t.filing(f.name, form, f.newParas, f.changedParas, fmt),
          t.source.filing(form, f.year),
          { href: `/company/${f.ticker}`, text: t.more.company },
        ];
      }
      case "rising":
        return [t.rising(theme(f.key), f.cosBefore, f.cosAfter, fmt), t.source.themes(companies), { href: "/emerging", text: t.more.themes }];
      case "fading":
        return [t.fading(theme(f.key), f.before, f.after, f.stopped, fmt), t.source.themes(companies), { href: "/emerging#fading", text: t.more.themes }];
    }
  };

  return (
    <section aria-labelledby="findings-title" id="findings" className="scroll-mt-8">
      <h2 id="findings-title" className="text-[clamp(30px,3.6vw,44px)] leading-[1.1]">{t.title}</h2>
      <p className="mt-2 max-w-[62ch] text-ink-2">{t.text}</p>
      {findings.length === 0 ? (
        <p className="mt-6 border-y border-rule py-4 text-ink-2">{t.empty}</p>
      ) : (
        <ol className="mt-6 border-t border-rule">
          {findings.map((f, i) => {
            const [sentence, source, link] = row(f);
            return (
              <li key={i} className="grid gap-x-8 gap-y-2 border-b border-rule py-5 md:grid-cols-[180px_minmax(0,1fr)]">
                <p className="label-mono flex flex-wrap gap-x-2 text-ink-3">
                  {"date" in f && (
                    <>
                      <time dateTime={f.date}>{day(f.date)}</time>
                      <span aria-hidden>·</span>
                    </>
                  )}
                  <span>{t.label[f.kind]}</span>
                </p>
                <div className="min-w-0">
                  <p className="max-w-[62ch] font-display text-[clamp(19px,2vw,22px)] leading-snug">{sentence}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink-3">
                    <span>{source}</span>
                    <span aria-hidden className="hidden sm:inline">·</span>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink"
                      >
                        {link.text}
                      </a>
                    ) : link.plain ? (
                      // A plain link on purpose: the browser then fires "hashchange", which the
                      // event list (EventFeed.tsx) listens to so it can filter to this type.
                      <a
                        href={localePath(lang, link.href)}
                        className="inline-flex min-h-11 items-center font-medium underline decoration-rule underline-offset-4 hover:decoration-ink"
                      >
                        {link.text}&nbsp;<ArrowRight aria-hidden className="icon-inline" />
                      </a>
                    ) : (
                      <MoreLink href={link.href} lang={lang}>{link.text}</MoreLink>
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
