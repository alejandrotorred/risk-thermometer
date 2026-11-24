// [CODE] Sentence-level comparison of last year's and this year's version of a paragraph.
// Each sentence gets one label (taxonomy from edgar.tools):
//   added      only in this year's text
//   removed    only in last year's text
//   expanded   matched to an old sentence, clearly longer now
//   tightened  matched to an old sentence, clearly shorter now
//   reworded   matched, about the same length but different words
//   same       identical (ignoring spaces)
// Matching: word overlap on lower-case words (see overlap()). Pairs are taken best-first,
// so each old sentence is used at most once. No AI involved.

export type SentenceKind = "added" | "removed" | "expanded" | "tightened" | "reworded" | "same";
export type SentenceChange = { kind: SentenceKind; text: string; old?: string };
export type SentenceSummary = Record<Exclude<SentenceKind, "same">, number> & { same: number };

// Two sentences with at least this much word overlap are "the same sentence, edited".
const MATCH = 0.5;
// A matched sentence is expanded/tightened when its length changes by this share AND at least MIN_WORDS words.
const GROW = 0.2;
const MIN_WORDS = 4;

// Abbreviations that end with a dot but do not end a sentence.
const ABBR = /\b(?:Inc|Corp|Co|Ltd|LLC|No|Nos|vs|etc|e\.g|i\.e|U\.S|U\.K|E\.U|Mr|Ms|Dr|St|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.$/i;

export function splitSentences(text: string): string[] {
  const parts = text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?;:])\s+(?=[A-Z0-9"“‘(•\-–])/);
  // Glue back pieces that were split after an abbreviation ("Apple Inc. and ...").
  const out: string[] = [];
  for (const p of parts) {
    const last = out.at(-1);
    if (last !== undefined && (ABBR.test(last) || /\b[A-Z]\.$/.test(last))) out[out.length - 1] = `${last} ${p}`;
    else out.push(p);
  }
  return out.filter((s) => s.length > 0);
}

const words = (s: string) => s.toLowerCase().match(/[a-z0-9$%]+(?:['’][a-z]+)?/g) ?? [];

// Similarity on word multisets. Dice (2 x shared / (a + b)) for edits; "containment"
// (shared / shorter) so a sentence that only grew or shrank still matches, weighted lower.
function overlap(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const count = new Map<string, number>();
  for (const w of a) count.set(w, (count.get(w) ?? 0) + 1);
  let shared = 0;
  for (const w of b) {
    const n = count.get(w) ?? 0;
    if (n > 0) {
      shared++;
      count.set(w, n - 1);
    }
  }
  const dice = (2 * shared) / (a.length + b.length);
  const short = Math.min(a.length, b.length);
  return short >= 3 ? Math.max(dice, 0.75 * (shared / short)) : dice;
}

export function sentenceDiff(oldText: string, newText: string): SentenceChange[] {
  const olds = splitSentences(oldText);
  const news = splitSentences(newText);
  const ow = olds.map(words);
  const nw = news.map(words);

  // Every pair above the threshold, best first; take a pair only if both sides are still free.
  const pairs: { i: number; j: number; s: number }[] = [];
  for (let i = 0; i < olds.length; i++)
    for (let j = 0; j < news.length; j++) {
      const s = olds[i] === news[j] ? 2 : overlap(ow[i], nw[j]);
      if (s >= MATCH) pairs.push({ i, j, s });
    }
  pairs.sort((a, b) => b.s - a.s || Math.abs(a.i - a.j) - Math.abs(b.i - b.j));
  const oldOf = new Map<number, number>(); // new index -> old index
  const usedOld = new Set<number>();
  for (const { i, j } of pairs) {
    if (usedOld.has(i) || oldOf.has(j)) continue;
    usedOld.add(i);
    oldOf.set(j, i);
  }

  // Reading order: this year's sentences; a removed sentence goes right after the
  // new sentence that matched the old sentence just before it.
  const out: SentenceChange[] = [];
  const placeRemoved = (upTo: number) => {
    for (let i = 0; i < upTo; i++) {
      if (usedOld.has(i)) continue;
      usedOld.add(i);
      out.push({ kind: "removed", text: olds[i] });
    }
  };
  news.forEach((text, j) => {
    const i = oldOf.get(j);
    if (i === undefined) {
      out.push({ kind: "added", text });
      return;
    }
    placeRemoved(i);
    out.push({ kind: kindOf(olds[i], text, ow[i].length, nw[j].length), text, old: olds[i] });
  });
  placeRemoved(olds.length);
  return out;
}

function kindOf(oldS: string, newS: string, a: number, b: number): SentenceKind {
  if (oldS === newS) return "same";
  const d = b - a;
  if (Math.abs(d) >= MIN_WORDS && Math.abs(d) >= GROW * a) return d > 0 ? "expanded" : "tightened";
  return "reworded";
}

export function summarize(changes: SentenceChange[]): SentenceSummary {
  const s: SentenceSummary = { added: 0, removed: 0, expanded: 0, tightened: 0, reworded: 0, same: 0 };
  for (const c of changes) s[c.kind]++;
  return s;
}
