// [CODE] Honest about limits (master plan, 2b): the counts are a minimum until every
// paragraph is labelled. Shown under the grid on the Home and Risks pages.
import { dict, NUMBER_LOCALE } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function ProgressNote({ labelled, total }: { labelled: number; total: number }) {
  if (labelled >= total) return null;
  const lang = await getLang();
  // The page keeps its data up to an hour, while labels keep arriving. So we round
  // DOWN to the hundred and say "at least": that sentence stays true while the cache is old.
  const atLeast = Math.floor(labelled / 100) * 100;
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  return (
    <p className="max-w-[70ch] border-l-2 border-heat-3 pl-3 text-sm text-ink-soft">
      {dict(lang).progress(fmt(atLeast), fmt(total))}
    </p>
  );
}
