"use client";
// [CODE] The language switch in the header: "EN | ES". It keeps you on the SAME page
// (/topics <-> /es/topics), so switching never sends you back to the home page.
// "use client" because it needs the current address (usePathname), which the browser knows.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath, stripLocale, type Locale } from "@/lib/i18n";

const OPTIONS: { lang: Locale; short: string; name: string }[] = [
  { lang: "en", short: "EN", name: "English" },
  { lang: "es", short: "ES", name: "Español" },
];

export default function LanguageSwitch({ label, current }: { label: string; current: Locale }) {
  const page = stripLocale(usePathname() ?? "/");

  return (
    <div
      role="group"
      aria-label={label}
      className="flex rounded-full border border-line p-0.5 text-xs font-semibold tracking-wide"
    >
      {OPTIONS.map((o) => {
        const on = o.lang === current;
        return (
          <Link
            key={o.lang}
            href={localePath(o.lang, page)}
            hrefLang={o.lang === "es" ? "es-419" : "en"}
            lang={o.lang === "es" ? "es-419" : "en"}
            aria-current={on ? "true" : undefined}
            aria-label={o.name}
            title={o.name}
            className={`rounded-full px-2.5 py-1 transition-colors ${
              on ? "bg-ink text-paper" : "text-ink-soft hover:text-ink"
            }`}
          >
            {o.short}
          </Link>
        );
      })}
    </div>
  );
}
