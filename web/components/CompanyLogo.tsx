// [CODE] A company's logo, next to its name anywhere on the site. Two sources, both stored in
// our own project (visitors never contact another site):
//  - "icon" (default): the company's full-colour website icon, public/logos/<TICKER>.png|jpg
//    (scripts/fetch-favicons.mjs, 96 of 100 companies). Best for small sizes.
//  - "mark": the one-colour vector logo from Simple Icons (lib/logos.ts, 35 companies), drawn in
//    the text colour. Sharp at any size, so used for big titles; falls back to the icon.
// No logo at all -> nothing (the name or ticker next to it already says who it is).
// Decorative (empty alt / aria-hidden): the company name is always written next to it.
import Image from "next/image";
import { FAVICONS } from "@/lib/favicons";
import { LOGOS } from "@/lib/logos";

export default function CompanyLogo({
  ticker,
  className = "size-5",
  variant = "icon",
}: {
  ticker: string;
  className?: string;
  variant?: "icon" | "mark";
}) {
  const mark = LOGOS[ticker];
  const icon = FAVICONS[ticker];
  if (mark && (variant === "mark" || !icon)) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 fill-current ${className}`}>
        <path d={mark.path} />
      </svg>
    );
  }
  if (!icon) return null;
  return (
    <Image
      src={`/logos/${icon}`}
      alt=""
      width={128}
      height={128}
      unoptimized // already tiny files; no need for Vercel's image service
      // Load at once (not "lazy"): about 3 KB each, so ~100 on a page is still small, and logos
      // never pop in late while scrolling (lazy loading also failed in some embedded browsers).
      loading="eager"
      className={`shrink-0 rounded-[3px] object-contain ${className}`}
    />
  );
}
