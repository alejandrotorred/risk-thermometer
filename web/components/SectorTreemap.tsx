"use client";
// [CODE] Every company as one tile, grouped in a box per sector. Bigger box = more companies.
// Client Component: "Colour by" recolours the tiles at once. Hover text uses `title`.
import Link from "next/link";
import { useState } from "react";
import { heatOf, tileStyle } from "@/lib/heat";
import { dict, localePath, sectorName, type Locale } from "@/lib/i18n";
import { treemap, type TreeData } from "@/lib/treemap";

type Props = { lang: Locale; data: TreeData }; // data.topics: hottest first, already in this language

export default function SectorTreemap({ lang, data }: Props) {
  const d = dict(lang);
  const t = d.sectorsPage;
  const { topics } = data;
  const k = topics.length;
  const [slug, setSlug] = useState("");
  const picked = topics.find((x) => x.slug === slug);
  const risk = picked && { slug: picked.slug, name: d.inSentence(picked.name) };
  const boxes = treemap(data, risk?.slug);

  return (
    <div className="flex flex-col gap-5">
      {/* "Colour by": one risk, or all of them. */}
      <div role="group" aria-label={t.lensLabel} className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 text-sm sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        <span className="mr-1 shrink-0 text-ink-soft">{t.lensLabel}</span>
        {[{ slug: "", name: t.lensAll }, ...topics].map((x) => (
          <button
            key={x.slug || "all"}
            type="button"
            onClick={() => setSlug(x.slug)}
            aria-pressed={slug === x.slug}
            className={`flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-3 transition ${
              slug === x.slug ? "border-ink bg-ink font-semibold text-paper" : "border-line hover:border-ink/50"
            }`}
          >
            {x.name}
          </button>
        ))}
      </div>

      <ul className="flex flex-wrap gap-2">
        {boxes.map((box) => {
          const n = box.tiles.length;
          const avg = box.tiles.reduce((s, x) => s + x.added, 0) / n;
          return (
            // flex-grow by company count: a sector with 27 companies takes ~27× the room of one with 1.
            <li
              key={box.sector}
              style={{ flexGrow: n, flexBasis: `${Math.min(n, 8) * 76}px` }}
              className="flex min-w-[156px] flex-col gap-2 rounded-xl border border-line bg-panel p-2.5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 px-0.5">
                <span className="font-semibold leading-tight">{sectorName(lang, box.sector)}</span>
                <span className="text-xs text-ink-soft tabular-nums">
                  {risk ? t.boxRisk(box.addedRisk, n) : t.boxAll(Math.round(avg * 10) / 10, n)}
                </span>
              </div>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-1">
                {box.tiles.map((x) => {
                  const label = risk ? t.tileRisk(x.name, risk.name, x.state!) : t.tileAll(x.name, x.added, k);
                  const style =
                    !risk ? tileStyle(heatOf(x.share).step)
                    : x.state === "added" ? tileStyle(5)
                    : x.state === "mentions" ? tileStyle(1)
                    : undefined;
                  return (
                    <li key={x.ticker}>
                      <Link
                        href={localePath(lang, `/company/${x.ticker}`)}
                        title={label}
                        style={style}
                        className={`flex h-14 flex-col items-center justify-center rounded-md border leading-none transition hover:brightness-125 ${
                          style ? "" : "border-transparent bg-off/60 text-ink-soft/60"
                        }`}
                      >
                        <span className="text-sm font-semibold tracking-wide">{x.ticker}</span>
                        <span aria-hidden className="mt-1 text-[11px] tabular-nums opacity-80">
                          {risk ? t.stateShort[x.state!] : `${x.added}/${k}`}
                        </span>
                        <span className="sr-only">{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>

      {/* Colour is never alone (design.md, section 3): the legend for the picked-risk view. */}
      {risk && (
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink-soft">
          {(["added", "mentions", "none"] as const).map((s) => (
            <li key={s} className="flex items-center gap-2">
              <span
                className="h-3 w-5 rounded-sm border"
                style={s === "added" ? tileStyle(5) : s === "mentions" ? tileStyle(1) : { background: "var(--off)" }}
              />
              {t.stateLong[s]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
