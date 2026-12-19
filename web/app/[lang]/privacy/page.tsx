// The Privacy page: /privacy (English) and /es/privacy (Spanish).
// Plain and honest: the site has no cookies and no accounts. The only visitor data is the
// hosting company's short-lived technical logs and Vercel Web Analytics' anonymous visit counts.
// All text lives in `privacy` in lib/i18n.tsx. If the site ever adds other analytics,
// cookies or a form, this page (and its date) must change first.
import type { Metadata } from "next";
import Link from "next/link";
import PageSection from "@/components/PageSection";
import site from "@/site.config.json";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { ArrowUpRight } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).privacy.title };
}

export default async function PrivacyPage() {
  const lang = await getLang();
  const t = dict(lang).privacy;

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-16 px-4 pt-14 pb-24 sm:px-6 md:pt-20">
      <header className="flex flex-col gap-6">
        <h1 className="font-condensed max-w-[14ch] text-balance text-[clamp(48px,9vw,112px)] leading-[0.88] tracking-[-0.03em]">
          {t.h1}
        </h1>
        <p className="font-display max-w-[34ch] text-[clamp(20px,2.6vw,28px)] leading-[1.2] font-medium tracking-tight">
          {t.lead}
        </p>
        <p className="text-sm text-ink-soft">{t.updated}</p>
      </header>

      {/* The four promises first: most visitors only need these. */}
      <PageSection id="short" title={t.shortTitle}>
        <ul className="grid gap-4 sm:grid-cols-2">
          {t.short.map(([title, text]) => (
            <li key={title} className="flex gap-3 rounded-lg border border-line bg-panel p-5">
              {/* "Cold" on our heat scale = nothing is collected. */}
              <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full bg-heat-1" />
              <p className="text-ink-soft">
                <b className="font-semibold text-ink">{title}</b> {text}
              </p>
            </li>
          ))}
        </ul>
      </PageSection>

      {/* "If you contact us" only shows once there is a contact link in site.config.json. */}
      {t.sections.filter((s) => site.contact || !s.onlyWithContact).map((s, i) => (
        <PageSection key={s.title} id={`s${i + 1}`} title={s.title}>
          <div className="flex max-w-[62ch] flex-col gap-4 text-ink-soft">
            {s.body.map((p, j) => (
              <p key={j}>{p}</p>
            ))}
            {s.link && (
              <a
                href={s.link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-4 hover:text-heat-4"
              >
                {s.link.label} <ArrowUpRight aria-hidden className="icon-inline" />
              </a>
            )}
          </div>
        </PageSection>
      ))}

      <p className="max-w-[62ch] border-l-2 border-line pl-3 text-sm text-ink-soft">
        <Link href={localePath(lang, "/contact")} className="text-ink underline underline-offset-4 hover:text-heat-4">
          {dict(lang).footer.contact}
        </Link>
      </p>
    </main>
  );
}
