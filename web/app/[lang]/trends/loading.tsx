// Shown while the Trends page waits for its data (first visit after a cache refresh).
import { dict } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function Loading() {
  const t = dict(await getLang()).trends;
  return (
    <main aria-busy className="mx-auto flex w-full max-w-[1180px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <h1 className="font-condensed text-[clamp(56px,10vw,132px)] leading-[0.86] tracking-[-0.03em]">{t.h1}</h1>
      <p role="status" className="text-ink-soft">{t.loading}</p>
      <div className="h-28 animate-pulse rounded-xl bg-panel" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-56 animate-pulse rounded-xl bg-panel" />)}
      </div>
      <div className="flex flex-col gap-2">
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-9 animate-pulse rounded-md bg-panel" />)}
      </div>
    </main>
  );
}
