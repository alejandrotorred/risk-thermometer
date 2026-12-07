// [CODE] One section of the cream layout (redesign brief 2026-11-28, section 8): grouped by space
// and a thin rule, never a box. A serif title, at most one plain sentence, and an optional
// "go deeper" text link that ends in an arrow.
import type { ReactNode } from "react";
import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n";
import { ArrowRight } from "lucide-react";

export default function Section({
  id,
  title,
  text,
  more,
  lang,
  rule = true,
  className = "",
  children,
}: {
  id: string;
  title: string;
  text?: ReactNode;
  more?: [string, string]; // [label, page]
  lang: Locale;
  rule?: boolean; // the thin line above the title
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-8 ${className}`}>
      <header className={`mb-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 ${rule ? "border-t border-ink pt-6" : ""}`}>
        <div className="flex max-w-[62ch] flex-col gap-2">
          <h2 id={`${id}-title`} className="text-[clamp(30px,3.6vw,44px)] leading-[1.1]">
            {title}
          </h2>
          {text && <p className="text-ink-2">{text}</p>}
        </div>
        {more && <MoreLink href={more[1]} lang={lang}>{more[0]}</MoreLink>}
      </header>
      {children}
    </section>
  );
}

/** "Go deeper": a text link ending in an arrow, at least 44px tall to tap. */
export function MoreLink({ href, lang, children }: { href: string; lang: Locale; children: ReactNode }) {
  return (
    <Link
      href={localePath(lang, href)}
      className="inline-flex min-h-11 items-center font-medium underline decoration-rule underline-offset-4 hover:decoration-ink"
    >
      {children}&nbsp;<ArrowRight aria-hidden className="icon-inline" />
    </Link>
  );
}
