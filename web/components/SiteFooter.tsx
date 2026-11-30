// [CODE] The footer index on every page (redesign brief 2026-11-28, section 5.6): four groups
// (Risks, Companies, Right now, About) that list every page of the site, then the site's numbers
// in one line, the "free, no cookies" line (moved here from the home hero, v3 2026-11-30), the
// source line and the byline (site.config.json "author"; no byline while it is empty).
import Link from "next/link";
import site from "@/site.config.json";
import { getTopicGrid } from "@/lib/data";
import { HOME_COPY } from "@/lib/home-copy";
import { dict, localePath, NUMBER_LOCALE } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function SiteFooter() {
  const [lang, grid] = await Promise.all([getLang(), getTopicGrid()]);
  const t = HOME_COPY[lang].footer;
  const h = dict(lang).home;
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  const link = "underline decoration-rule underline-offset-4 hover:decoration-ink";

  return (
    <footer className="mt-auto border-t border-ink pt-12">
      <nav aria-label={dict(lang).footer.label} className="mx-auto grid w-full max-w-[1200px] gap-x-10 gap-y-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {t.groups.map(([head, links]) => (
          <div key={head}>
            <h2 className="label-mono mb-3">{head}</h2>
            <ul className="flex flex-col">
              {links.map(([href, label]) => (
                <li key={href}>
                  <Link href={localePath(lang, href)} className="inline-flex min-h-9 items-center text-[15px] hover:underline hover:underline-offset-4">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-2 px-4 pt-10 pb-12 text-[13px] text-ink-3 sm:px-6">
        <p>{t.stats(fmt(grid.companies.length), fmt(grid.total), fmt(grid.topics.filter((x) => x.slug !== "other").length))}</p>
        <p>
          {h.reassure[0]}. {h.reassure[1]}.{" "}
          <Link href={localePath(lang, "/privacy")} className={link}>
            {h.reassure[2]}
          </Link>
          .{" "}
          <Link href={localePath(lang, "/about")} className={`text-ink-2 ${link}`}>
            {h.aboutLink}
          </Link>
        </p>
        <p>
        {t.source}
        {site.author ? ` ${t.by(site.author)}` : ""}
        </p>
      </div>
    </footer>
  );
}
