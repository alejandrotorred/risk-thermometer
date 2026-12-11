// [CODE] The homepage hero (Redline look, docs/design/redesign-brief.md): one REAL risk paragraph that a
// company rewrote this year, shown as a lawyer's blackline. On load, last year's words get struck
// out and this year's new words appear underlined, one after the other: the whole method in one
// look. A margin note gives the real count for the paragraph's topic. Several paragraphs play
// in turn, like a short film (components/RedlineFilm.tsx).
import type { Piece } from "@/lib/diff";
import type { Paragraph } from "@/lib/data";
import { wordDiff } from "@/lib/diff";
import RedlineFilm, { type FilmSlide } from "@/components/RedlineFilm";
import type { HeroSlide } from "@/lib/hero";

export type HeroParagraph = { company: string; ticker: string; y0: number; y1: number; url: string | null; pieces: Piece[]; topic: string };

/** Picks the hero paragraph: a rewritten body paragraph of readable length, with words both
 *  removed and added, on a preferred topic if possible. Fixed order, so the page never shuffles. */
export function pickHeroParagraph(
  paragraphs: Paragraph[],
  preferTopics: string[],
  fits: (pieces: Piece[]) => boolean = () => true, // extra rule, e.g. "about as long as slide 1"
): { p: Paragraph; pieces: Piece[]; topic: string } | null {
  const all = paragraphs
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
  for (const x of all) x.pieces = tidy(x.pieces);
  const ok = all.filter((x) => fits(x.pieces));
  for (const t of preferTopics) {
    const hit = ok.find((x) => x.p.topics.includes(t));
    if (hit) return { ...hit, topic: t };
  }
  return ok[0] && ok[0].p.topics[0] ? { ...ok[0], topic: ok[0].p.topics[0] } : null;
}

/** How long a paragraph looks on screen: kept, struck and new words all take space. */
export const shownLength = (pieces: Piece[]) => pieces.reduce((n, k) => n + k.text.length + 1, 0);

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
  pause: string;
  play: string;
  slide: string; // "Paragraph" in "Paragraph 2 of 3"
  of: string;
};

export default function RedlineHero({
  h1,
  intro,
  actions,
  reassure,
  slides,
  t,
}: {
  h1: string;
  intro: React.ReactNode;
  actions: React.ReactNode;
  reassure: React.ReactNode;
  slides: HeroSlide[];
  t: Texts;
}) {
  // The texts with numbers are made here (server): functions cannot be sent to the browser part.
  const film: FilmSlide[] = slides.map(({ para, count }) => ({
    para,
    label: t.label(para.company, para.y0, para.y1),
    n: count?.n ?? null,
    note: count ? t.note(count.n, count.total, count.topicName) : null,
  }));
  return (
    <section className="grid gap-8 pt-10 pb-12 md:grid-cols-[minmax(0,1fr)_minmax(0,540px)] md:items-center md:gap-14 md:pt-20">
      <div className="flex flex-col gap-6">
        <h1 className="font-condensed text-[clamp(40px,5.4vw,76px)] leading-[0.95]">{h1}</h1>
        <p className="max-w-[40ch] text-lg text-ink-soft md:text-xl">{intro}</p>
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
        <div className="text-sm text-ink-soft">{reassure}</div>
      </div>

      {film.length > 0 && (
        <div className="flex flex-col gap-3">
          {/* The legend sits on the example it explains. */}
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
            <span>
              <del className="decoration-delete decoration-2 text-delete">{t.removed}</del>
            </span>
            <span>
              <ins className="bg-mark decoration-insert decoration-2 underline-offset-3 text-insert">{t.added}</ins>
            </span>
          </p>
          <RedlineFilm slides={film} t={{ source: t.source, pause: t.pause, play: t.play, slide: t.slide, of: t.of }} />
        </div>
      )}
    </section>
  );
}
