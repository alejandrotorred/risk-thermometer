"use client";
// [CODE] The interactive part of a company page:
//  1. Risk profile: one tile per topic, coloured by the topic's heat: how many of the 30
//     companies added new text about it this year (lib/heat.ts, topicHeat).
//     Click a tile to follow that topic through the strip and the paragraphs.
//  2. Change strip: every risk paragraph in reading order. Hover to preview, click to open it.
//  3. Paragraph list with tabs (New / Rewritten / Removed / Same). Rewritten paragraphs show
//     a word-by-word comparison with last year, a sentence-by-sentence view (lib/sentences.ts)
//     and the two years side by side.
import RiskArt from "@/components/RiskArt";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduceMotion } from "@/lib/use-reduce-motion";
import { ChevronRight, X } from "lucide-react";
import type { Paragraph } from "@/lib/data";
import { wordDiff, type Piece } from "@/lib/diff";
import { LEGEND, tileStyle } from "@/lib/heat";
import { dict, type Dict, type Locale } from "@/lib/i18n";
import { WORDING_COPY } from "@/lib/wording-copy";
import { sentenceDiff, summarize, type SentenceKind } from "@/lib/sentences";
import { SENTENCE_COPY } from "@/lib/sentence-copy";

type Wording = "all" | "specific" | "common";
type View = "words" | "sentences" | "sides";
const VIEWS: View[] = ["words", "sentences", "sides"];

// Sentence label colours: added/removed reuse the redline ink; edits stay neutral.
const KIND_STYLE: Record<SentenceKind, string> = {
  added: "bg-mark text-insert",
  removed: "text-delete border border-delete/40",
  expanded: "bg-ink text-paper",
  tightened: "border border-ink text-ink",
  reworded: "border border-dashed border-ink-soft/60 text-ink-soft",
  same: "text-ink-soft",
};

export type TopicTile = {
  slug: string;
  name: string;
  step: 1 | 2 | 3 | 4 | 5; // heat across all 30 companies
  share: number; // % of the 30 companies that added new text about it this year
  here: number; // how many of THIS company's labelled paragraphs mention it
};

type Tab = "new" | "changed" | "removed" | "same";
const TAB_IDS: Tab[] = ["new", "changed", "removed", "same"];

const tabOf = (p: Paragraph): Tab =>
  p.status === "new" ? "new" : p.status === "changed" ? "changed" : p.status === "removed" ? "removed" : "same";

// Strip colours: neutral (white = new, grey = rewritten), so they never look like a risk level.
// When a topic is picked, its paragraphs take the topic's heat colour instead.
const STRIP: Record<Tab, string> = {
  new: "var(--ink)",
  changed: "color-mix(in srgb, var(--ink) 45%, transparent)",
  same: "var(--line)",
  removed: "var(--line)",
};

export default function CompanyExplorer({
  newYear,
  oldYear,
  body,
  removed,
  tiles,
  lang,
}: {
  lang: Locale;
  newYear: number;
  oldYear: number | null;
  body: Paragraph[]; // this year's risk paragraphs, in order
  removed: Paragraph[]; // last year's paragraphs that are gone
  tiles: TopicTile[];
}) {
  const reduce = useReduceMotion();
  const d = dict(lang);
  const t = d.explorer;
  const TABS = TAB_IDS.map((id) => ({ id, label: t.tabs[id] }));
  const [topic, setTopic] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("new");
  const [open, setOpen] = useState<string | null>(null); // key of the open card
  const [hover, setHover] = useState<number | null>(null); // strip index under the mouse
  const [wording, setWording] = useState<Wording>("all"); // common wording vs specific filter
  const w = WORDING_COPY[lang];

  const picked = tiles.find((t) => t.slug === topic) ?? null;
  const keyOf = (p: Paragraph) => `${tabOf(p)}-${p.position}`;
  const all = useMemo(() => [...body, ...removed.map((p) => ({ ...p, status: "removed" as const }))], [body, removed]);
  const inTab = (t: Tab) =>
    all.filter(
      (p) => tabOf(p) === t && (!topic || p.topics.includes(topic)) && (wording === "all" || p.wording?.label === wording),
    );
  const shown = inTab(tab);
  const nameOf = (slug: string) => tiles.find((t) => t.slug === slug)?.name ?? slug;

  // Click on the strip: jump to that paragraph's tab, open it and scroll it into view.
  const jumpTo = (p: Paragraph) => {
    setTab(tabOf(p));
    if (topic && !p.topics.includes(topic)) setTopic(null);
    setOpen(keyOf(p));
    requestAnimationFrame(() =>
      document.getElementById(`p-${keyOf(p)}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }),
    );
  };

  const hovered = hover === null ? null : body[hover];
  const mentioned = tiles.filter((t) => t.here > 0);
  const missing = tiles.filter((t) => t.here === 0);

  return (
    <div className="flex flex-col gap-14">
      {/* 1. Risk profile */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-[26px] tracking-tight">{t.profileTitle}</h2>
          <p className="max-w-[62ch] text-sm text-ink-soft">{t.profileText}</p>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {mentioned.map((x) => {
            const on = topic === x.slug;
            return (
              <li key={x.slug}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTopic(on ? null : x.slug)}
                  style={tileStyle(x.step)}
                  className={`flex h-full w-full flex-col items-start gap-3 rounded-xl border p-3 text-left transition-[filter,opacity,transform] hover:brightness-125 aria-pressed:ring-2 aria-pressed:ring-current ${
                    topic && !on ? "opacity-45" : ""
                  }`}
                >
                  <span className="flex w-full items-start justify-between gap-2">
                    <span className="text-sm leading-snug font-medium">{x.name}</span>
                    <RiskArt slug={x.slug} className="size-8 text-current" />
                  </span>
                  <span className="flex w-full items-end justify-between gap-2">
                    <span className="font-display text-3xl leading-none font-medium tabular-nums">{x.here}</span>
                    <span className="text-[11px] opacity-80">{t.newAt(x.share)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {missing.length > 0 && (
          <p className="text-sm text-ink-soft">
            <span className="text-ink">{t.notMentioned}</span>{" "}
            {missing.map((x) => x.name).join(", ")}.
          </p>
        )}
        <ol aria-label={d.heat.scale} className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
          {LEGEND.map((l) => (
            <li key={l.step} className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px]" style={{ background: `var(--heat-${l.step})` }} />
              {d.heat.legend[l.step]} <span className="opacity-70">{d.heat.range[l.step]}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* 2. Change strip */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[26px] tracking-tight">{t.stripTitle}</h2>
          <AnimatePresence>
            {picked && (
              <motion.button
                type="button"
                onClick={() => setTopic(null)}
                initial={reduce ? false : { opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, scale: 0.95 }}
                style={tileStyle(picked.step)}
                className="inline-flex items-center gap-1.5 rounded-full border py-1 pr-2 pl-3 text-sm"
              >
                {t.following} {picked.name}
                <X aria-label={t.stopFollowing} className="size-3.5" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div className="relative">
          {/* The strip is for mouse and touch; keyboard users get the same paragraphs in the list below. */}
          <div aria-hidden className="flex h-14 gap-px overflow-hidden rounded-lg" onMouseLeave={() => setHover(null)}>
            {body.map((p, i) => {
              const tb = tabOf(p);
              const match = !picked || p.topics.includes(picked.slug);
              return (
                <button
                  key={p.position}
                  type="button"
                  tabIndex={-1}
                  onMouseEnter={() => setHover(i)}
                  onClick={() => jumpTo(p)}
                  className="min-w-px flex-1 transition-[background-color,opacity] duration-300 hover:opacity-100"
                  style={{
                    background: picked && match ? `var(--heat-${picked.step})` : STRIP[tb],
                    opacity: match ? 1 : 0.25,
                    outline: hover === i ? "2px solid var(--ink)" : undefined,
                    outlineOffset: -2,
                  }}
                />
              );
            })}
          </div>

          {/* Preview of the paragraph under the mouse. */}
          <AnimatePresence>
            {hovered && (
              <motion.div
                key={hovered.position}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="pointer-events-none absolute top-full z-10 mt-2 w-full max-w-md rounded-lg border border-line bg-panel p-3 text-sm"
                // Follows the mouse, but never leaves the strip's width.
                style={{ left: `clamp(0px, ${(hover! / body.length) * 100}%, calc(100% - 28rem))` }}
              >
                <span className="mb-1 block text-xs font-medium text-ink-soft">
                  {TABS.find((x) => x.id === tabOf(hovered))!.label}, {t.paragraphOf(hover! + 1, body.length)}
                </span>
                {hovered.text.slice(0, 180)}
                {hovered.text.length > 180 ? "…" : ""}
                <span className="mt-1 block text-xs text-ink-soft">{t.clickToRead}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-soft">
          <Key colour={STRIP.new} label={t.tabs.new} />
          <Key colour={STRIP.changed} label={t.tabs.changed} />
          <Key colour={STRIP.same} label={t.tabs.same} />
          <span className="sm:ml-auto">{t.stripNote}</span>
        </p>
      </section>

      {/* 3. The paragraphs */}
      <section className="flex flex-col gap-4">
        {t.originalNote && <p className="-mb-1 text-xs text-ink-soft">{t.originalNote}</p>}
        <div role="tablist" aria-label={t.which} className="flex flex-wrap gap-2">
          {TABS.map((x) => {
            const n = inTab(x.id).length;
            const label = x.id === "new" ? t.newIn(newYear) : x.id === "removed" && oldYear ? t.removedSince(oldYear) : x.label;
            return (
              <button
                key={x.id}
                type="button"
                role="tab"
                aria-selected={tab === x.id}
                onClick={() => setTab(x.id)}
                className="relative rounded-full border border-line px-4 py-2 text-[15px] font-medium text-ink-soft transition-colors hover:text-ink aria-selected:border-ink aria-selected:text-paper"
              >
                {tab === x.id && (
                  <motion.span
                    layoutId={reduce ? undefined : "tab-pill"}
                    className="absolute inset-0 rounded-full bg-ink"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                  />
                )}
                <span className="relative">
                  {label} <span className="tabular-nums opacity-70">{n}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Common wording vs specific (pipeline/commonness.py): a filter and what it means. */}
        <div className="flex flex-col gap-2">
          <div role="group" aria-label={w.filter} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-ink-soft">{w.filter}:</span>
            {(["all", "specific", "common"] as const).map((x) => (
              <button
                key={x}
                type="button"
                aria-pressed={wording === x}
                onClick={() => setWording(x)}
                className="min-h-8 rounded-full border border-line px-3 text-ink-soft hover:text-ink aria-pressed:border-ink aria-pressed:text-ink aria-pressed:font-semibold"
              >
                {x === "all" ? w.all : x === "specific" ? w.specificShort : w.commonShort}
              </button>
            ))}
          </div>
          <p className="max-w-[80ch] text-xs text-ink-soft">{w.note}</p>
        </div>

        {shown.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line p-6 text-ink-soft">
            {picked ? t.noneAbout(TABS.find((x) => x.id === tab)!.label, picked.name) : t.noParagraphs}
          </p>
        ) : (
          <ul role="tabpanel" className="flex flex-col gap-2.5">
            {shown.map((p) => (
              <Card
                key={keyOf(p)}
                id={`p-${keyOf(p)}`}
                p={p}
                tab={tab}
                open={open === keyOf(p)}
                onToggle={() => setOpen(open === keyOf(p) ? null : keyOf(p))}
                nameOf={nameOf}
                tiles={tiles}
                topic={topic}
                reduce={!!reduce}
                t={t}
                w={w}
                sc={SENTENCE_COPY[lang]}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Key({ colour, label }: { colour: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-2.5 rounded-[3px]" style={{ background: colour }} />
      {label}
    </span>
  );
}

function Card({
  id,
  p,
  tab,
  open,
  onToggle,
  nameOf,
  tiles,
  topic,
  reduce,
  t,
  w,
  sc,
}: {
  sc: (typeof SENTENCE_COPY)[Locale];
  t: Dict["explorer"];
  w: (typeof WORDING_COPY)[Locale];
  id: string;
  p: Paragraph;
  tab: Tab;
  open: boolean;
  onToggle: () => void;
  nameOf: (slug: string) => string;
  tiles: TopicTile[];
  topic: string | null;
  reduce: boolean;
}) {
  const [view, setView] = useState<View>("words");
  const diff = useMemo(() => (open && p.oldText ? wordDiff(p.oldText, p.text) : null), [open, p.oldText, p.text]);
  // Sentence matching is cheap (a few sentences per paragraph), so it runs for every rewritten card.
  const sentences = useMemo(
    () => (tab === "changed" && p.oldText ? sentenceDiff(p.oldText, p.text) : null),
    [tab, p.oldText, p.text],
  );
  const summary = sentences ? sc.summary(summarize(sentences)) : null;
  const shownView: View = view === "words" && !diff ? "sides" : view;
  const stepOf = (slug: string) => tiles.find((t) => t.slug === slug)?.step ?? 1;

  return (
    <li
      id={id}
      className={`scroll-mt-24 rounded-xl border border-line bg-panel transition-colors ${open ? "bg-off" : "hover:border-ink-soft/40"} ${
        tab === "new" ? "border-l-ink" : tab === "changed" ? "border-l-ink-soft" : ""
      } border-l-[3px] ${tab === "removed" ? "border-dashed" : ""}`}
    >
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full gap-3 p-4 text-left">
        <ChevronRight
          aria-hidden
          className={`mt-1 size-4 shrink-0 text-ink-soft transition-transform motion-reduce:transition-none ${open ? "rotate-90" : ""}`}
        />
        <span className="flex flex-col gap-2">
          <span lang="en" className={`leading-relaxed ${tab === "removed" ? "text-ink-soft" : ""}`}>
            {open ? firstSentence(p.text) : p.text.slice(0, 170) + (p.text.length > 170 ? "…" : "")}
          </span>
          {summary && <span className="font-mono text-xs text-ink-soft">{summary}</span>}
          {(p.topics.length > 0 || p.wording) && (
            <span className="flex flex-wrap gap-1.5">
              {p.wording && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    p.wording.label === "specific" ? "bg-ink text-paper" : "border border-dashed border-ink-soft/60 text-ink-soft"
                  }`}
                >
                  {p.wording.label === "specific" ? w.specific : w.common(p.wording.n)}
                </span>
              )}
              {p.topics.map((slug) => (
                <span
                  key={slug}
                  style={tileStyle(stepOf(slug))}
                  className={`rounded-full border px-2 py-0.5 text-xs ${topic && topic !== slug ? "opacity-50" : ""}`}
                >
                  {nameOf(slug)}
                </span>
              ))}
            </span>
          )}
        </span>
      </button>

      {/* Opening and closing animate the height, so the list below moves smoothly. */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-line p-4 text-[15px] leading-relaxed sm:pl-11">
              {tab === "changed" && p.oldText ? (
                <>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
                    {shownView === "words" ? (
                      <span className="flex gap-3">
                        <span>
                          <ins className="bg-mark text-insert underline decoration-2 underline-offset-3">{t.added}</ins>
                        </span>
                        <span>
                          <del className="text-delete decoration-2">{t.removed}</del>
                        </span>
                      </span>
                    ) : (
                      <span />
                    )}
                    <span role="group" className="inline-flex overflow-hidden rounded-full border border-line">
                      {VIEWS.map((v) => (
                        <button
                          key={v}
                          type="button"
                          aria-pressed={shownView === v}
                          onClick={() => setView(v)}
                          className={`min-h-7 px-3 py-1 ${shownView === v ? "bg-ink text-paper" : "hover:text-ink"}`}
                        >
                          {sc.views[v]}
                        </button>
                      ))}
                    </span>
                  </div>
                  {shownView === "sentences" && sentences ? (
                    <>
                      <ol className="flex flex-col gap-2">
                        {sentences.map((c, i) => (
                          <li key={i} className="grid items-baseline gap-1 sm:grid-cols-[5.5rem_1fr] sm:gap-3">
                            <span
                              className={`justify-self-start rounded-full px-2 py-0.5 font-sans text-[11px] font-medium ${KIND_STYLE[c.kind]}`}
                            >
                              {sc.label[c.kind]}
                            </span>
                            <span lang="en" className={c.kind === "same" ? "text-ink-soft" : ""}>
                              {c.kind === "removed" ? (
                                <del className="text-delete decoration-2">{c.text}</del>
                              ) : c.kind === "added" ? (
                                <ins className="bg-mark text-insert underline decoration-2 underline-offset-3">{c.text}</ins>
                              ) : c.kind === "same" || !c.old ? (
                                c.text
                              ) : (
                                <Pieces pieces={wordDiff(c.old, c.text)} fallback={c.text} />
                              )}
                            </span>
                          </li>
                        ))}
                      </ol>
                      <p className="mt-3 text-xs text-ink-soft">{sc.note}</p>
                    </>
                  ) : shownView === "words" && diff ? (
                    <p>
                      <Pieces pieces={diff} fallback={p.text} />
                    </p>
                  ) : (
                    <div className="grid gap-4 text-sm sm:grid-cols-2">
                      <div>
                        <h3 className="mb-1 font-sans text-sm font-medium tracking-normal text-ink-soft">{t.lastYear}</h3>
                        <p className="whitespace-pre-line text-ink-soft">{p.oldText}</p>
                      </div>
                      <div>
                        <h3 className="mb-1 font-sans text-sm font-medium tracking-normal">{t.thisYear}</h3>
                        <p className="whitespace-pre-line">{p.text}</p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className={`whitespace-pre-line ${tab === "removed" ? "text-ink-soft" : ""}`}>{p.text}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

// Word changes as redline marks. The pieces are whole words; a space goes between neighbours.
function Pieces({ pieces, fallback }: { pieces: Piece[] | null; fallback: string }) {
  if (!pieces) return <>{fallback}</>;
  return (
    <>
      {pieces.map((d, i) => {
        const gap = i > 0 ? " " : "";
        if (d.kind === "same") return <span key={i}>{gap + d.text}</span>;
        return (
          <span key={i}>
            {gap}
            {d.kind === "added" ? (
              <ins className="bg-mark text-insert underline decoration-2 underline-offset-3">{d.text}</ins>
            ) : (
              <del className="text-delete decoration-2">{d.text}</del>
            )}
          </span>
        );
      })}
    </>
  );
}

// When a card is open, its header shows only the first sentence (the full text is just below).
function firstSentence(text: string): string {
  const m = text.match(/^[\s\S]{20,}?[.!?](\s|$)/);
  return m ? m[0].trim() : text.slice(0, 170) + "…";
}
