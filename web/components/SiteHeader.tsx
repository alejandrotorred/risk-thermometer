// [CODE] The bar at the top of every page (redesign brief 2026-11-28, section 5.1): the wordmark
// in the serif with the logo (lib/logo.ts) before it, four links (Risks, Companies, Right now, How it works), a search button and
// EN / ES. Nothing else: every other page is listed in the footer index (SiteFooter.tsx).
// On a phone the four links wrap onto a second line, so there is no hidden menu.
import { Search } from "lucide-react";
import Link from "next/link";
import site from "@/site.config.json";
import LanguageSwitch from "@/components/LanguageSwitch";
import { Logo } from "@/components/Logo";
import { HOME_COPY } from "@/lib/home-copy";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function SiteHeader() {
  const lang = await getLang();
  const t = dict(lang).nav;
  const links = [
    { href: "/risks", label: t.risks },
    { href: "/companies", label: t.companies },
    { href: "/now", label: HOME_COPY[lang].now },
    { href: "/method", label: t.how },
  ];

  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-x-4 gap-y-1 px-4 sm:gap-x-10 py-3 sm:px-6">
        <Link href={localePath(lang, "/")} className="font-display order-1 flex min-h-11 items-center gap-2 sm:gap-2.5 text-[22px] font-medium tracking-[-0.01em] whitespace-nowrap">
          <Logo size={28} className="max-sm:!size-[22px]" />
          {site.name}
        </Link>
        <nav aria-label={t.main} className="order-3 -mx-1.5 flex w-[calc(100%+12px)] justify-between text-[14px] sm:justify-start sm:gap-x-4 sm:text-[15px] lg:order-2 lg:mx-0 lg:w-auto lg:flex-1">
          {links.map((l) => (
            <Link key={l.href} href={localePath(lang, l.href)} className="flex min-h-11 items-center px-1.5 whitespace-nowrap hover:underline hover:underline-offset-4 sm:px-2">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="order-2 ml-auto flex items-center gap-2 lg:order-3 lg:ml-0">
          <Link href={localePath(lang, "/search")} aria-label={t.search} title={t.search} className="grid size-11 place-items-center hover:bg-band">
            <Search className="size-5" strokeWidth={1.75} aria-hidden />
          </Link>
          <LanguageSwitch label={t.language} current={lang} />
        </div>
      </div>
    </header>
  );
}
