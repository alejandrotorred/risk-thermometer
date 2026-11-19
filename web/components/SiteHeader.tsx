// [CODE] The bar at the top of every page: the name (from site.config.json), the main
// links and the language switch (English / Español).
import Link from "next/link";
import site from "@/site.config.json";
import LanguageSwitch from "@/components/LanguageSwitch";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function SiteHeader() {
  const lang = await getLang();
  const t = dict(lang).nav;
  const links = [
    { href: "/topics", label: t.risks },
    { href: "/emerging", label: t.emerging },
    { href: "/#companies", label: t.companies },
    { href: "/methodology", label: t.how },
    { href: "/about", label: t.about },
  ];

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href={localePath(lang, "/")} className="flex items-center gap-2.5 font-semibold">
          {/* A tiny thermometer: the heat scale from cold (bottom) to very hot (top). */}
          <span
            aria-hidden
            className="h-[22px] w-2.5 rounded-full bg-linear-to-t from-heat-1 via-heat-3 to-heat-5"
          />
          {site.name}
        </Link>
        <div className="flex items-center gap-5 sm:gap-7">
          <nav aria-label={t.main} className="flex gap-5 text-[15px] text-ink-soft sm:gap-7">
            {links.map((l, i) => (
              <Link
                key={l.href}
                href={localePath(lang, l.href)}
                // On a phone only the first link fits; Home links to the others (sections and About).
                // The last one (About) waits for a wider screen, so the Spanish labels never overflow.
                className={`hover:text-ink ${i === links.length - 1 ? "hidden md:inline" : i > 0 ? "hidden sm:inline" : ""}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <LanguageSwitch label={t.language} current={lang} />
        </div>
      </div>
    </header>
  );
}
