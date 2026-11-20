// The Portfolio Risk Monitor: /portfolio (Feature 3, decision 007).
// [CODE] The page is pre-built and the same for every visitor: it carries the risk data of every
// covered company. The visitor's holdings are typed and kept in THEIR browser and analysed there,
// so they never reach our server and no other visitor can see them.
import type { Metadata } from "next";
import PortfolioMonitor from "@/components/portfolio/PortfolioMonitor";
import { getPortfolioUniverse } from "@/lib/data";
import { getLang } from "@/lib/i18n-server";
import { PORTFOLIO_COPY } from "@/lib/portfolio-copy";

export async function generateMetadata(): Promise<Metadata> {
  const t = PORTFOLIO_COPY[await getLang()];
  return { title: t.title, description: t.intro };
}

export default async function PortfolioPage() {
  const [universe, lang] = await Promise.all([getPortfolioUniverse(), getLang()]);
  const t = PORTFOLIO_COPY[lang];
  // "Today" before the browser's clock is known: the newest filing date in the data.
  const today = universe.companies.flatMap((c) => c.filings.map((f) => f.filed ?? "")).toSorted().at(-1) || "2026-01-01";

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[14ch] text-[clamp(52px,10vw,120px)] leading-[0.86] tracking-[-0.03em]">
          {t.h1}
        </h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro}</p>
        <p className="max-w-[70ch] border-l-2 border-heat-4 pl-3 text-sm text-ink-soft">{t.caution}</p>
        <p className="max-w-[70ch] border-l-2 border-heat-2 pl-3 text-sm text-ink-soft">{t.privacy}</p>
      </header>
      <PortfolioMonitor lang={lang} universe={universe} today={today} />
    </main>
  );
}
