// [CODE] The 404 page ("page not found"), in the site's own style and language.
// Shown for unknown addresses and when a page calls notFound() (e.g. /company/XXXX).
// Next.js also adds <meta name="robots" content="noindex">, so Google never lists it.
import type { Metadata } from "next";
import Link from "next/link";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).notFound.title };
}

export default async function NotFound() {
  const lang = await getLang();
  const t = dict(lang).notFound;
  return (
    <main className="mx-auto flex w-full max-w-[980px] flex-1 flex-col justify-center gap-6 px-4 py-24 sm:px-6">
      <p aria-hidden className="font-condensed text-[clamp(96px,22vw,220px)] leading-[0.8] tracking-[-0.04em] text-line">
        404
      </p>
      <h1 className="font-display max-w-[20ch] text-balance text-[clamp(32px,5vw,56px)] leading-[0.95] font-extrabold tracking-tight">
        {t.h1}
      </h1>
      <p className="max-w-[46ch] text-lg text-ink-soft">{t.lead}</p>
      <div className="flex flex-wrap gap-x-6 gap-y-3 pt-2 text-[15px]">
        <Link href={localePath(lang, "/")} className="font-semibold text-ink underline underline-offset-4 hover:text-heat-4">
          {t.home}
        </Link>
        <Link href={localePath(lang, "/#companies")} className="text-ink-soft underline underline-offset-4 hover:text-ink">
          {t.companies}
        </Link>
      </div>
    </main>
  );
}
