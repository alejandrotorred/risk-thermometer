// [CODE] Honest about limits (master plan, 2b): the counts are a minimum until every
// paragraph is labelled. Shown under the grid on the Home and Risks pages.
export default function ProgressNote({ labelled, total }: { labelled: number; total: number }) {
  if (labelled >= total) return null;
  // The page keeps its data up to an hour, while labels keep arriving. So we round
  // DOWN to the hundred and say "at least": that sentence stays true while the cache is old.
  const atLeast = Math.floor(labelled / 100) * 100;
  return (
    <p className="max-w-[70ch] border-l-2 border-heat-3 pl-3 text-sm text-ink-soft">
      <b className="font-semibold text-ink">Work in progress.</b> Our AI has read at least{" "}
      <span className="tabular-nums">
        {atLeast.toLocaleString("en")} of {total.toLocaleString("en")}
      </span>{" "}
      risk paragraphs so far, starting with the new and rewritten ones. So each count is a minimum:
      it can only go up as the rest are read.
    </p>
  );
}
