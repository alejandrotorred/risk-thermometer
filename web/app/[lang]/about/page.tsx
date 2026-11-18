// The About page: /about (English) and /es/about (Spanish).
// What the site is, what you can do here, what it is NOT (no investment advice), how it
// works in three lines, and who made it. All text lives in `about` in lib/i18n.tsx.
import type { Metadata } from "next";
import Link from "next/link";
import site from "@/site.config.json";
import PageSection from "@/components/PageSection";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).meta.about };
}

// Where each "What you can do here" card leads, in the same order as `about.do`.
const DO_LINKS = ["/topics", "/#companies", "/#events"];

export default async function AboutPage() {
  const lang = await getLang();
  const t = dict(lang).about;

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-16 px-4 pt-14 pb-24 sm:px-6 md:pt-20">
      <header className="flex flex-col gap-6">
        <h1 className="font-condensed max-w-[14ch] text-balance text-[clamp(48px,9vw,112px)] leading-[0.88] tracking-[-0.03em]">
          {t.h1}
        </h1>
        <p className="font-display max-w-[34ch] text-[clamp(20px,2.6vw,28px)] leading-[1.2] font-bold tracking-tight">
          {t.lead(site.name)}
        </p>
      </header>

      <PageSection id="why" title={t.whyTitle}>
        <div className="flex max-w-[62ch] flex-col gap-4 text-ink-soft">
          {t.why.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </PageSection>

      <PageSection id="do" title={t.doTitle}>
        <ul className="grid gap-4 lg:grid-cols-3">
          {t.do.map((item, i) => (
            <li key={item.title}>
              <Link
                href={localePath(lang, DO_LINKS[i])}
                className="group flex h-full flex-col gap-2 rounded-lg border border-line bg-panel p-5 hover:border-ink-soft"
              >
                <b className="font-semibold text-ink">{item.title}</b>
                <span className="text-[15px] text-ink-soft">{item.text}</span>
                <span className="mt-auto pt-2 text-sm font-medium text-ink underline-offset-4 group-hover:underline">
                  {item.cta} →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </PageSection>

      {/* The most important honesty note of the site: a strong frame so nobody misses it. */}
      <PageSection id="not" title={t.notTitle}>
        <div className="rounded-lg border-2 border-ink/80 bg-panel p-5 sm:p-7">
          <p className="mb-5 font-medium text-ink">{t.notLead}</p>
          <ul className="flex flex-col gap-4">
            {t.not.map(([title, text]) => (
              <li key={title} className="flex gap-3">
                <span aria-hidden className="mt-0.5 font-display text-lg leading-none font-extrabold text-ink">
                  ✕
                </span>
                <p className="text-ink-soft">
                  <b className="font-semibold text-ink">{title}</b> {text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </PageSection>

      <PageSection id="how" title={t.howTitle}>
        <ol className="flex max-w-[62ch] flex-col gap-4">
          {t.how.map(([title, text], i) => (
            <li key={title} className="flex gap-4 text-ink-soft">
              <span aria-hidden className="w-6 shrink-0 font-display text-[28px] leading-none font-extrabold text-line">
                {i + 1}
              </span>
              <p>
                <b className="font-semibold text-ink">{title}.</b> {text}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-6 max-w-[62ch] border-l-2 border-line pl-3 text-sm text-ink-soft">
          {t.methodNote}{" "}
          <Link href={localePath(lang, "/methodology")} className="text-ink underline underline-offset-4">
            {t.methodLink} →
          </Link>
        </p>
      </PageSection>

      <PageSection id="who" title={t.whoTitle}>
        {/* TODO(owner): your bio goes in `about.whoPlaceholder` (lib/i18n.tsx). */}
        <div className="max-w-[62ch] rounded-lg border border-dashed border-ink-soft p-5 text-ink-soft">
          <p>{t.whoPlaceholder}</p>
          <Link href={localePath(lang, "/contact")} className="mt-3 inline-block text-ink underline underline-offset-4">
            {t.contact}
          </Link>
        </div>
      </PageSection>
    </main>
  );
}
