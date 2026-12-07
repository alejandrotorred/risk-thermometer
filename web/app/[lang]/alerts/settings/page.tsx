// Watchlist and alert preferences: /alerts/settings. Everything is saved in the visitor's
// browser (components/alerts/AlertSettings.tsx); this page only sends the lists to choose from.
import type { Metadata } from "next";
import Link from "next/link";
import AlertSettings from "@/components/alerts/AlertSettings";
import { getCompanies, getTopicNames } from "@/lib/data";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { ArrowLeft } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).alerts.settings.h1 };
}

export default async function AlertSettingsPage() {
  const [companies, names, lang] = await Promise.all([getCompanies(), getTopicNames(), getLang()]);
  const s = dict(lang).alerts.settings;
  const topics = Object.entries(names).filter(([slug]) => slug !== "other").map(([slug, name]) => ({ slug, name }));
  return (
    <main className="mx-auto flex w-full max-w-[820px] flex-col gap-10 px-4 pt-10 pb-24 sm:px-6">
      <Link href={localePath(lang, "/alerts")} className="-mt-3 -mb-7 w-fit py-3 text-sm text-ink-soft hover:text-ink"><ArrowLeft aria-hidden className="icon-inline" /> {s.back}</Link>
      <header className="flex flex-col gap-3">
        <h1 className="font-condensed text-[clamp(40px,7vw,72px)] leading-[0.9] tracking-[-0.02em]">{s.h1}</h1>
        <p className="text-lg text-ink-soft">{s.intro}</p>
      </header>
      <AlertSettings lang={lang} companies={companies} topics={topics} />
    </main>
  );
}
