"use client";
// [CODE] The menu button for phones and tablets (hidden on wide screens, where every link fits
// in the header). It opens a full-width list of all pages, with big rows that are easy to tap.
// Closes on a link tap, the Escape key, or when the address changes.
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { stripLocale } from "@/lib/i18n";

type Props = { links: { href: string; path: string; label: string }[]; label: string; close: string };

export default function MobileMenu({ links, label, close }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "/";
  const page = stripLocale(pathname);
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    // A new page: close the menu (adjusting state while rendering, React's recommended pattern).
    setShownFor(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="2xl:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? close : label}
        title={open ? close : label}
        onClick={() => setOpen(!open)}
        className="grid size-9 place-items-center rounded-full border border-line text-ink-soft hover:border-ink/50 hover:text-ink aria-expanded:border-ink aria-expanded:text-ink"
      >
        {open ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
      </button>
      {open && (
        <nav
          id="mobile-menu"
          aria-label={label}
          className="absolute inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-paper shadow-2xl"
        >
          <ul className="mx-auto grid w-full max-w-[1180px] gap-1 px-4 py-3 sm:grid-cols-2 sm:px-6">
            {links.map((l) => {
              // path "" = a link to a part of Home (a link with "#"): never "this page".
              const here = !!l.path && (l.path === page || page.startsWith(`${l.path}/`));
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={here ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className="flex min-h-12 items-center rounded-lg px-3 text-[17px] text-ink-soft hover:bg-off hover:text-ink aria-[current=page]:bg-off aria-[current=page]:font-semibold aria-[current=page]:text-ink"
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
