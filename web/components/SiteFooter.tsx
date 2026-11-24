// [CODE] The bar at the bottom of every page: where the data comes from, the
// "not investment advice" reminder, and links to About, Privacy and Contact.
import Link from "next/link";
import site from "@/site.config.json";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function SiteFooter() {
  const lang = await getLang();
  const t = dict(lang).footer;
  const links = [
    // On a phone the header shows only "Risks", so the newest pages are linked here too.
    { href: "/emerging", label: dict(lang).nav.emerging },
    { href: "/trends", label: dict(lang).nav.trends },
    { href: "/alerts", label: dict(lang).nav.alerts },
    { href: "/reports", label: dict(lang).nav.reports },
    { href: "/sectors", label: dict(lang).nav.sectors },
    { href: "/compare", label: dict(lang).nav.compare },
    { href: "/feeds", label: "RSS" },
    { href: "/methodology", label: t.method },
    { href: "/about", label: t.about },
    { href: "/privacy", label: t.privacy },
    { href: "/contact", label: t.contact },
  ];

  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-4 px-4 py-8 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <b className="font-semibold text-ink">{site.name}</b>, {t.note}
        </p>
        <nav aria-label={t.label} className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map((l) => (
            <Link key={l.href} href={localePath(lang, l.href)} className="hover:text-ink">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
