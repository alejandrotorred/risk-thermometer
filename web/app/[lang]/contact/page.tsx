// The Contact page: /contact (English) and /es/contact (Spanish).
// One way to reach the owner: a GitHub issue. Public, free, no email address on the
// site for spam bots to collect. The link lives in site.config.json ("contact").
// All text lives in `contact` in lib/i18n.tsx.
import type { Metadata } from "next";
import Link from "next/link";
import site from "@/site.config.json";
import PageSection from "@/components/PageSection";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).contact.title };
}

export default async function ContactPage() {
  const lang = await getLang();
  const t = dict(lang).contact;

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-16 px-4 pt-14 pb-24 sm:px-6 md:pt-20">
      <header className="flex flex-col gap-6">
        <h1 className="font-condensed max-w-[14ch] text-balance text-[clamp(48px,9vw,112px)] leading-[0.88] tracking-[-0.03em]">
          {t.h1}
        </h1>
        <p className="font-display max-w-[34ch] text-[clamp(20px,2.6vw,28px)] leading-[1.2] font-bold tracking-tight">
          {t.lead}
        </p>
      </header>

      <PageSection id="what" title={t.whatTitle}>
        <ul className="grid gap-4 sm:grid-cols-2">
          {t.what.map(([title, text]) => (
            <li key={title} className="flex flex-col gap-2 rounded-lg border border-line bg-panel p-5">
              <b className="font-semibold text-ink">{title}</b>
              <span className="text-[15px] text-ink-soft">{text}</span>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageSection id="how" title={t.howTitle}>
        <div className="flex max-w-[62ch] flex-col items-start gap-5">
          <p className="text-ink-soft">{t.howText}</p>
          <a
            href={site.contact}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-ink px-5 py-3 font-semibold text-paper hover:bg-heat-4"
          >
            {t.cta} ↗
          </a>
          <p className="border-l-2 border-line pl-3 text-sm text-ink-soft">
            {t.publicNote}{" "}
            <Link href={localePath(lang, "/privacy")} className="text-ink underline underline-offset-4 hover:text-heat-4">
              {t.privacyLink}
            </Link>
          </p>
        </div>
      </PageSection>
    </main>
  );
}
