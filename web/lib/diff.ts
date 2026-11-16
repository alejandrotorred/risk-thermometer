// [CODE] Word-by-word comparison of last year's and this year's version of a paragraph.
// Method: LCS ("longest common subsequence"): the longest list of words both versions share,
// in order. Words outside it were removed (only in the old text) or added (only in the new).
// Then a clean-up step makes it readable for people (see group() below).

export type Piece = { text: string; kind: "same" | "added" | "removed" };

// Above this size (old words x new words) the table gets slow, so we give up and return null.
const MAX_CELLS = 400_000;
// A run of shared words this short, between two changes, is folded into the change.
const TINY = 2;

type Op = { word: string; kind: Piece["kind"] };

export function wordDiff(oldText: string, newText: string): Piece[] | null {
  const a = oldText.trim().split(/\s+/);
  const b = newText.trim().split(/\s+/);
  if (a.length * b.length > MAX_CELLS) return null;

  // len[i][j] = length of the LCS of a[i..] and b[j..], filled from the end.
  const len: Uint32Array[] = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
    }
  }

  // Walk the table from the start: equal words are "same"; otherwise step the side that keeps the LCS longest.
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      ops.push({ word: a[i++], kind: "same" });
      j++;
    } else if (len[i + 1][j] >= len[i][j + 1]) {
      ops.push({ word: a[i++], kind: "removed" });
    } else {
      ops.push({ word: b[j++], kind: "added" });
    }
  }
  while (i < a.length) ops.push({ word: a[i++], kind: "removed" });
  while (j < b.length) ops.push({ word: b[j++], kind: "added" });

  return group(ops);
}

// Clean-up for reading: split the words into runs of "same" and "changed". A tiny "same" run
// between two changes joins the change. Each changed run is shown as one removed block,
// then one added block, instead of words jumping back and forth.
function group(ops: Op[]): Piece[] {
  // 1. Runs: consecutive "same" words vs consecutive changed words.
  type Run = { same: boolean; ops: Op[] };
  const runs: Run[] = [];
  for (const op of ops) {
    const same = op.kind === "same";
    const last = runs.at(-1);
    if (last && last.same === same) last.ops.push(op);
    else runs.push({ same, ops: [op] });
  }
  // 2. Fold tiny "same" runs that sit between two changed runs.
  for (let k = 1; k < runs.length - 1; k++) {
    const r = runs[k];
    if (r.same && r.ops.length <= TINY && !runs[k - 1].same && !runs[k + 1].same) r.same = false;
  }
  // 3. Merge neighbouring changed runs, and turn each run into pieces.
  const out: Piece[] = [];
  let removed: string[] = [];
  let added: string[] = [];
  const flush = () => {
    if (removed.length) out.push({ text: removed.join(" "), kind: "removed" });
    if (added.length) out.push({ text: added.join(" "), kind: "added" });
    removed = [];
    added = [];
  };
  for (const r of runs) {
    if (r.same) {
      flush();
      out.push({ text: r.ops.map((o) => o.word).join(" "), kind: "same" });
    } else {
      for (const o of r.ops) {
        // A folded "same" word belongs to both versions.
        if (o.kind !== "added") removed.push(o.word);
        if (o.kind !== "removed") added.push(o.word);
      }
    }
  }
  flush();
  return out;
}
