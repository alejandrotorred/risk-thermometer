// [CODE] The bar at the top of every page: the name (from site.config.json) and the main links.
import Link from "next/link";
import site from "@/site.config.json";

const LINKS = [
  { href: "/topics", label: "Risks" },
  { href: "/#companies", label: "Companies" },
  { href: "/#how", label: "How it works" },
];

export default function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold">
          {/* A tiny thermometer: the heat scale from cold (bottom) to very hot (top). */}
          <span
            aria-hidden
            className="h-[22px] w-2.5 rounded-full bg-linear-to-t from-heat-1 via-heat-3 to-heat-5"
          />
          {site.name}
        </Link>
        <nav aria-label="Main" className="flex gap-5 text-[15px] text-ink-soft sm:gap-7">
          {LINKS.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              // On a phone only the first link fits; the others are on the home page anyway.
              className={`hover:text-ink ${i > 0 ? "hidden sm:inline" : ""}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
