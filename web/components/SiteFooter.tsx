// [CODE] The footer index on every page (redesign brief 2026-11-28, section 5.6): four groups
// (Risks, Companies, Right now, About) that list every page of the site, then the source line
// and the byline (site.config.json "author"; no byline while it is empty).
import Link from "next/link";
import site from "@/site.config.json";
import { HOME_COPY } from "@/lib/home-copy";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function SiteFooter() {
  const lang = await getLang();
  const t = HOME_COPY[lang].footer;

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
      <p className="mx-auto w-full max-w-[1200px] px-4 pt-10 pb-12 text-[13px] text-ink-3 sm:px-6">
        {t.source}
        {site.author ? ` ${t.by(site.author)}` : ""}
      </p>
    </footer>
  );
}
