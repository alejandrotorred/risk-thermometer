// [CODE] The homepage hero (Redline look, docs/redesign-brief.md): one REAL risk paragraph that a
// company rewrote this year, shown as a lawyer's blackline. On load, last year's words get struck
// out and this year's new words appear underlined, one after the other: the whole method in one
// look. A margin note gives the real count for the paragraph's topic.
import type { Piece } from "@/lib/diff";
import type { Paragraph } from "@/lib/data";
import { wordDiff } from "@/lib/diff";
import CompanyLogo from "@/components/CompanyLogo";

export type HeroParagraph = { company: string; ticker: string; y0: number; y1: number; url: string | null; pieces: Piece[]; topic: string };

/** Picks the hero paragraph: a rewritten body paragraph of readable length, with words both
 *  removed and added, on a preferred topic if possible. Fixed order, so the page never shuffles. */
export function pickHeroParagraph(
  paragraphs: Paragraph[],
  preferTopics: string[],
): { p: Paragraph; pieces: Piece[]; topic: string } | null {
  const ok = paragraphs
    .filter((p) => p.kind === "body" && p.status === "changed" && p.oldText && p.text.length >= 160 && p.text.length <= 560)
    // Bullet characters copied from the filing are dropped; they are layout, not words.
    .map((p) => ({ p, pieces: wordDiff(clean(p.oldText!), clean(p.text)) }))
    .filter((x): x is { p: Paragraph; pieces: Piece[] } => {
      if (!x.pieces) return false;
      const added = x.pieces.filter((k) => k.kind === "added");
      // A removed word that comes back inside an added one only changed its punctuation: not a real edit.
      const addedLetters = added.map((k) => letters(k.text)).join(" ");
      const removed = x.pieces.filter((k) => k.kind === "removed" && !addedLetters.includes(letters(k.text)));
      // A clear, short edit: something removed, something added, and most of the text kept.
      const changedWords = [...added, ...removed].reduce((n, k) => n + k.text.split(/\s+/).length, 0);
      const addedWords = added.reduce((n, k) => n + k.text.split(/\s+/).length, 0);
      return removed.length > 0 && addedWords >= 3 && changedWords >= 4 && changedWords <= 40;
    });
  // Show punctuation-only edits as unchanged text, so the eye goes to the real changes.
  for (const x of ok) x.pieces = tidy(x.pieces);
  for (const t of preferTopics) {
    const hit = ok.find((x) => x.p.topics.includes(t));
    if (hit) return { ...hit, topic: t };
  }
  return ok[0] && ok[0].p.topics[0] ? { ...ok[0], topic: ok[0].p.topics[0] } : null;
}

const clean = (s: string) => s.replace(/[•●▪]\s*/g, "").trim();
const letters = (s: string) => s.replace(/[^a-z]/gi, "").toLowerCase();

/** "Acquisitions," struck + "Acquisitions," added -> one unchanged "Acquisitions,". */
function tidy(pieces: Piece[]): Piece[] {
  const out: Piece[] = [];
  for (let i = 0; i < pieces.length; i++) {
    const a = pieces[i];
    const b = pieces[i + 1];
    if (a.kind === "removed" && b?.kind === "added" && letters(a.text) === letters(b.text)) {
      out.push({ text: b.text, kind: "same" });
      i++;
    } else out.push(a);
  }
  return out;
}

type Texts = {
  label: (co: string, y0: number, y1: number) => string;
  removed: string;
  added: string;
  note: (n: number, total: number, topic: string) => string;
  source: string;
};

export default function RedlineHero({
  h1,
  intro,
  start,
  aboutLink,
  para,
  count,
  t,
}: {
  h1: string;
  intro: React.ReactNode;
  start: React.ReactNode;
  aboutLink: React.ReactNode;
  para: HeroParagraph | null;
  count: { n: number; total: number; topicName: string } | null;
  t: Texts;
}) {
  // Each change is revealed in turn: removed words strike, then added words appear.
  let step = 0;
  return (
    <section className="grid gap-10 pt-12 pb-16 md:grid-cols-[minmax(0,1fr)_minmax(0,540px)] md:items-center md:gap-14 md:pt-20">
      <div className="flex flex-col gap-6">
        <h1 className="font-condensed text-[clamp(40px,5.4vw,76px)] leading-[0.95]">{h1}</h1>
        <p className="max-w-[40ch] text-lg text-ink-soft md:text-xl">{intro}</p>
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
          <span>
            <del className="decoration-delete decoration-2 text-delete">{t.removed}</del>
          </span>
          <span>
            <ins className="bg-mark decoration-insert decoration-2 underline-offset-3 text-insert">{t.added}</ins>
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {start}
          {aboutLink}
        </div>
      </div>

      {para && (
        <figure className="relative border border-line bg-panel px-6 py-8 sm:px-10">
          {/* The margin bar lawyers draw next to a changed paragraph. */}
          <span aria-hidden className="rl-bar absolute top-20 bottom-24 left-0 w-[3px] bg-insert" />
          <figcaption className="mb-4 flex items-center gap-2 text-[13px] font-semibold text-ink-soft">
            <CompanyLogo ticker={para.ticker} className="size-4 text-ink" />
            {t.label(para.company, para.y0, para.y1)}
          </figcaption>
          <blockquote className="font-serif text-[18px] leading-[1.7] sm:text-[19px]">
            {para.pieces.map((k, i) => {
              if (k.kind === "same") return <span key={i}>{k.text} </span>;
              const delay = { animationDelay: `${1.4 + step++ * 1.3}s` };
              return k.kind === "removed" ? (
                <del key={i} className="rl-del text-delete" style={delay}>
                  {k.text}{" "}
                </del>
              ) : (
                <ins key={i} className="rl-ins text-insert" style={delay}>
                  {k.text}{" "}
                </ins>
              );
            })}
          </blockquote>
          {count && (
            <p
              className="rl-note mt-6 flex items-baseline gap-3 border-t border-line pt-5 text-[15px]"
              style={{ animationDelay: `${1.8 + step * 1.3}s` }}
            >
              <b className="font-condensed text-[40px] leading-none text-insert tabular-nums">{count.n}</b>
              <span>{t.note(count.n, count.total, count.topicName)}</span>
            </p>
          )}
          {para.url && (
            <a
              href={para.url}
              className="mt-4 inline-block text-sm font-medium underline decoration-line underline-offset-4 hover:decoration-ink"
            >
              {t.source}
            </a>
          )}
        </figure>
      )}
    </section>
  );
}
