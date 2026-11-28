"use client";
// [CODE] The language switch in the header: "EN / ES" as text. It keeps you on the SAME page
// (/risks <-> /es/risks), so switching never sends you back to the home page.
// "use client" because it needs the current address (usePathname), which the browser knows.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath, stripLocale, type Locale } from "@/lib/i18n";

const OPTIONS: { lang: Locale; short: string; name: string }[] = [
  { lang: "en", short: "EN", name: "English" },
  { lang: "es", short: "ES", name: "Español" },
];

export default function LanguageSwitch({
  label,
  current,
}: {
  label: string;
  current: Locale;
}) {
  const page = stripLocale(usePathname() ?? "/");

  return (
    <div
      role="group"
      aria-label={label}
      className="flex items-center font-mono text-[13px]"
    >
      {OPTIONS.map((o, i) => {
        const on = o.lang === current;
        return (
          <span key={o.lang} className="flex items-center">
            {i > 0 && (
              <span aria-hidden className="text-ink-3">
                /
              </span>
            )}
            <Link
              href={localePath(o.lang, page)}
              hrefLang={o.lang === "es" ? "es-419" : "en"}
              lang={o.lang === "es" ? "es-419" : "en"}
              aria-current={on ? "true" : undefined}
              aria-label={o.name}
              title={o.name}
              className={`flex min-h-11 items-center px-1.5 ${on ? "font-medium text-ink" : "text-ink-2 hover:text-ink hover:underline"}`}
            >
              {o.short}
            </Link>
          </span>
        );
      })}
    </div>
  );
}
