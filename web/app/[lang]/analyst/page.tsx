// AI Risk Analyst: /analyst (decision 010).
// [CODE] The page is pre-built; questions run in the browser (search model) + /api/analyst.
import type { Metadata } from "next";
import Link from "next/link";
import AnalystChat from "@/components/analyst/AnalystChat";
import { ANALYST_COPY } from "@/lib/analyst-copy";
import { localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = ANALYST_COPY[await getLang()];
  return { title: t.title, description: t.intro };
}

export default async function AnalystPage() {
  const lang = await getLang();
  const t = ANALYST_COPY[lang];
  return (
    <main className="mx-auto flex w-full max-w-[880px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[14ch] text-[clamp(52px,10vw,120px)] leading-[0.86] tracking-[-0.03em]">{t.h1}</h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro}</p>
        <ol className="grid gap-3 sm:grid-cols-3">
          {t.how.map(([title, text], i) => (
            <li key={title} className="flex flex-col gap-1 rounded-lg border border-line p-3 text-sm">
              <span className="font-semibold"><span className="mr-2 font-mono text-heat-2">{i + 1}</span>{title}</span>
              <span className="text-ink-soft">{text}</span>
            </li>
          ))}
        </ol>
        <p className="max-w-[75ch] border-l-2 border-heat-2 pl-3 text-sm text-ink-soft">{t.privacy}</p>
      </header>
      <AnalystChat lang={lang} />
      <p className="text-sm text-ink-soft">{t.disclaimer}</p>
      <section aria-labelledby="limits-title" className="flex flex-col gap-4 border-t border-line pt-10">
        <h2 id="limits-title" className="text-[28px] leading-tight tracking-tight">{t.limitsTitle}</h2>
        <ul className="flex max-w-[75ch] flex-col gap-2 text-sm text-ink-soft">
          {t.limitsList.map((l) => (
            <li key={l} className="flex gap-3"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-ink-soft" /><span>{l}</span></li>
          ))}
        </ul>
        <Link href={localePath(lang, "/methodology")} className="w-fit text-sm underline underline-offset-4 hover:text-heat-4">{t.methodLink}</Link>
      </section>
    </main>
  );
}
