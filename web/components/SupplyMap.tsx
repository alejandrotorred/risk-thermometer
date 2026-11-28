"use client";
// [CODE] Company page: "Who and what it depends on" (supply-chain map, pipeline/supply_mapper.py).
// Names grouped by kind, a chip each with how strong the dependency is; picking one shows the
// role and the exact 10-K sentence. Names that are also our companies link to their page.
import Link from "next/link";
import { useState } from "react";
import { localePath, type Locale } from "@/lib/i18n";
import { displayName, groupByKind, tickerFor, type Dependency, type SupplyLink } from "@/lib/supply-map";
import { supplyCopy } from "@/lib/supply-map-copy";

export function DepChip({ dep, lang }: { dep: Dependency; lang: Locale }) {
  const t = supplyCopy(lang);
  const style =
    dep === "sole"
      ? { background: "var(--heat-5)", color: "white" }
      : dep === "key"
        ? { background: "var(--heat-3-bg)", color: "var(--heat-3-text)" }
        : undefined;
  return (
    <span title={t.depHelp[dep]} className="w-fit shrink-0 rounded-full border border-line px-2 py-0.5 text-xs font-semibold whitespace-nowrap" style={style}>
      {t.dep[dep]}
    </span>
  );
}

export default function SupplyMap({
  company,
  year,
  links,
  others,
  companies,
  lang,
}: {
  company: string;
  year: number;
  links: SupplyLink[];
  others: Record<string, number>; // entity (lower case) -> how many OTHER companies name it
  companies: { ticker: string; name: string }[];
  lang: Locale;
}) {
  const t = supplyCopy(lang);
  const groups = groupByKind(links);
  const [open, setOpen] = useState<string | null>(null);
  const keyOf = (l: SupplyLink) => `${l.kind}:${l.entity}`;
  const picked = links.find((l) => keyOf(l) === open);

  return (
    <section className="flex flex-col gap-5" aria-labelledby="supply-h">
      <div className="flex flex-col gap-1">
        <h2 id="supply-h" className="font-condensed text-[clamp(30px,4.5vw,44px)] leading-none tracking-[-0.02em]">
          {t.title}
        </h2>
        <p className="max-w-[70ch] text-ink-soft">{links.length ? t.intro(company, year) : t.none(company)}</p>
      </div>

      {groups.length > 0 && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            {groups.map((g) => (
              <div key={g.kind} className="flex flex-col gap-2">
                <h3 className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.kind[g.kind]}</h3>
                <ul className="flex flex-wrap gap-2">
                  {g.links.map((l) => {
                    const on = keyOf(l) === open;
                    return (
                      <li key={keyOf(l)}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => setOpen(on ? null : keyOf(l))}
                          className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                            on ? "border-ink bg-ink text-paper" : "border-line bg-panel hover:border-ink/50"
                          }`}
                        >
                          <span className="font-semibold">{displayName(l.entity, l.kind, lang)}</span>
                          {l.dependency !== "named" && <DepChip dep={l.dependency} lang={lang} />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div aria-live="polite" className="rounded-2xl border border-line bg-panel p-5">
            {picked ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-xl leading-tight font-medium">{displayName(picked.entity, picked.kind, lang)}</h3>
                  <DepChip dep={picked.dependency} lang={lang} />
                </div>
                <p className="text-[15px]">{picked.role[lang]}</p>
                <figure className="flex flex-col gap-1">
                  <figcaption className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.quoteLabel} {picked.year}</figcaption>
                  <blockquote className="border-l-2 border-[var(--heat-3)] pl-3 text-[15px] text-ink-soft italic">“{picked.quote}”</blockquote>
                </figure>
                <p className="text-xs text-ink-soft">{t.depHelp[picked.dependency]}</p>
                <div className="flex flex-wrap gap-3 text-sm">
                  {picked.kind !== "customer" && (others[picked.entity.toLowerCase()] ?? 0) > 0 && (
                    <Link href={localePath(lang, "/risks/supply-chain#network")} className="underline underline-offset-4 hover:text-ink-soft">
                      {t.alsoNamed(others[picked.entity.toLowerCase()])}
                    </Link>
                  )}
                  {(() => {
                    const tk = picked.kind !== "place" && picked.kind !== "material" ? tickerFor(picked.entity, companies) : null;
                    return tk ? (
                      <Link href={localePath(lang, `/company/${tk}`)} className="underline underline-offset-4 hover:text-ink-soft">
                        {t.ourCompany} ({tk})
                      </Link>
                    ) : null;
                  })()}
                </div>
              </div>
            ) : (
              <p className="text-ink-soft">{t.pickOne}</p>
            )}
          </div>
        </div>
      )}
      {links.length > 0 && <p className="text-xs text-ink-soft">{t.aiNote}</p>}
    </section>
  );
}
