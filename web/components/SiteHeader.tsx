// [CODE] The bar at the top of every page: the name (from site.config.json), the main
// links, the alerts bell and the language switch (English / Español).
import { BotMessageSquare, BriefcaseBusiness, Search } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import AlertBell from "@/components/alerts/AlertBell";
import { getAlerts } from "@/lib/data";
import site from "@/site.config.json";
import LanguageSwitch from "@/components/LanguageSwitch";
import MobileMenu from "@/components/MobileMenu";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import type { Locale } from "@/lib/i18n";

/** The bell gets a light copy of the alerts: only what the unread count needs (no quotes). */
async function HeaderBell({ lang }: { lang: Locale }) {
  const alerts = (await getAlerts()).map((a) => ({
    ...a,
    facts: { companies: a.facts.companies, sectors: a.facts.sectors },
  }));
  return <AlertBell lang={lang} alerts={alerts} />;
}

const SHOW_FROM = ["hidden sm:inline", "hidden sm:inline", "hidden md:inline", "hidden lg:inline", "hidden lg:inline", "hidden 2xl:inline", "hidden xl:inline", "hidden 2xl:inline", "hidden 2xl:inline"];

export default async function SiteHeader() {
  const lang = await getLang();
  const t = dict(lang).nav;
  const links = [
    { href: "/topics", label: t.risks },
    { href: "/emerging", label: t.emerging },
    { href: "/compare", label: t.compare },
    { href: "/trends", label: t.trends },
    { href: "/sectors", label: t.sectors },
    { href: "/countries", label: t.countries },
    { href: "/#companies", label: t.companies },
    { href: "/methodology", label: t.how },
    { href: "/about", label: t.about },
  ];

  return (
    <header className="relative border-b border-line">
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href={localePath(lang, "/")} className="flex shrink-0 items-center gap-2.5 font-semibold whitespace-nowrap">
          {/* A tiny thermometer: the heat scale from cold (bottom) to very hot (top). */}
          <span
            aria-hidden
            className="h-[22px] w-2.5 rounded-full bg-linear-to-t from-heat-1 via-heat-3 to-heat-5"
          />
          {site.name}
        </Link>
        <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 2xl:gap-5">
          <nav aria-label={t.main} className="flex gap-4 text-[15px] whitespace-nowrap text-ink-soft lg:gap-5">
            {links.map((l, i) => (
              <Link
                key={l.href}
                href={localePath(lang, l.href)}
                // More links appear as the screen grows, so nothing wraps or overflows (also in Spanish):
                // phone = only the menu; sm = + Risks, Emerging; md = + Compare; lg = + Trends, Sectors; xl = + Companies; 2xl = + Countries, How it works, About.
                // Checked in English and Spanish at 375, 640, 768, 1024, 1280 and 1536 px (2026-11-20).
                className={`hover:text-ink ${SHOW_FROM[i] ?? ""}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          {/* Search, AI analyst and My portfolio: icons next to the bell (from sm up; on phones they are in the menu). */}
          <Link
            href={localePath(lang, "/search")}
            aria-label={t.search}
            title={t.search}
            className="hidden size-9 place-items-center rounded-full border border-line text-ink-soft hover:border-ink/50 hover:text-ink sm:grid"
          >
            <Search className="size-4" aria-hidden />
          </Link>
          <Link
            href={localePath(lang, "/analyst")}
            aria-label={t.analyst}
            title={t.analyst}
            // Only from 2xl: below that the bar has no room left, and the menu lists it.
            className="hidden size-9 place-items-center rounded-full border border-line text-ink-soft hover:border-ink/50 hover:text-ink 2xl:grid"
          >
            <BotMessageSquare className="size-4" aria-hidden />
          </Link>
          <Link
            href={localePath(lang, "/portfolio")}
            aria-label={t.portfolio}
            title={t.portfolio}
            className="hidden size-9 place-items-center rounded-full border border-line text-ink-soft hover:border-ink/50 hover:text-ink sm:grid"
          >
            <BriefcaseBusiness className="size-4" aria-hidden />
          </Link>
          <Suspense fallback={<AlertBell lang={lang} alerts={[]} />}>
            <HeaderBell lang={lang} />
          </Suspense>
          <LanguageSwitch label={t.language} current={lang} />
          {/* Below 2xl some links are hidden in the bar: the menu lists every page (also Alerts, My portfolio, Search). */}
          <MobileMenu
            label={t.menu}
            close={t.closeMenu}
            links={[...links, { href: "/alerts", label: t.alerts }, { href: "/portfolio", label: t.portfolio }, { href: "/search", label: t.search }, { href: "/analyst", label: t.analyst }, { href: "/reports", label: t.reports }].map((l) => ({
              href: localePath(lang, l.href),
              path: l.href.includes("#") ? "" : l.href, // "/#companies" is a part of Home, never "this page"
              label: l.label,
            }))}
          />
        </div>
      </div>
    </header>
  );
}
