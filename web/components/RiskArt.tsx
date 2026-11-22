// [CODE] One small drawing per risk topic, in the site's "Redline" style: pen lines in the
// text colour, a yellow highlighter swipe behind the key part, and one detail in the blue of new
// text. Drawn by hand as SVG (no image files, no outside service), so they stay sharp at any
// size and follow the colour tokens in globals.css. Decorative: the topic name is always next to it.
import type { ReactNode } from "react";

// Shortcuts used inside the drawings.
const Mark = ({ d }: { d: string }) => <path d={d} className="fill-mark" stroke="none" />;
const Blue = ({ children }: { children: ReactNode }) => <g stroke="var(--insert)">{children}</g>;

const ART: Record<string, ReactNode> = {
  // The economy: a line chart that rises, then falls.
  macroeconomy: (
    <>
      <Mark d="M30 18c6-3 14-2 18 3s1 12-6 13-14-2-15-7 0-7 3-9Z" />
      <path d="M10 52h46M10 52V12" />
      <path d="M14 44l10-10 8 6 10-16 10 22" />
      <Blue><path d="M48 46l4 0 0-4" /></Blue>
    </>
  ),
  // Tariffs and trade: a shipping container with a percentage tag.
  "tariffs-trade": (
    <>
      <Mark d="M8 30c8-3 26-4 36-1s6 15-4 16-27 1-31-3-6-10-1-12Z" />
      <rect x="8" y="26" width="38" height="22" rx="1" />
      <path d="M16 30v14M24 30v14M32 30v14M40 30v14" />
      <Blue>
        <path d="M44 12l12 0 0 12-6 6-12-12Z" />
        <path d="M46 22l6-6" />
        <circle cx="47" cy="16" r="0.8" />
        <circle cx="51" cy="22" r="0.8" />
      </Blue>
    </>
  ),
  // Wars and political tension: a globe split by a jagged border.
  geopolitics: (
    <>
      <Mark d="M14 20c8-6 24-7 32 1s6 22-4 26-24 3-29-5-5-16 1-22Z" />
      <circle cx="32" cy="32" r="20" />
      <path d="M12 32h40M32 12c-8 6-8 34 0 40M32 12c8 6 8 34 0 40" />
      <Blue><path d="M26 10l4 8-4 6 6 6-4 8 6 6-2 10" /></Blue>
    </>
  ),
  // Supply chain: boxes moving along a line, one link broken.
  "supply-chain": (
    <>
      <Mark d="M24 22c5-2 13-2 16 1s2 13-2 15-13 1-15-2-3-12 1-14Z" />
      <rect x="6" y="24" width="12" height="12" />
      <rect x="26" y="24" width="12" height="12" />
      <rect x="46" y="24" width="12" height="12" />
      <path d="M18 30h2M44 30h2" />
      <Blue><path d="M21 27l2 3-2 3M42 27l-2 3 2 3" /></Blue>
      <path d="M6 46h52" strokeDasharray="3 4" />
    </>
  ),
  // Competition: two arrows racing, one just ahead.
  competition: (
    <>
      <Mark d="M30 14c8-2 20 0 22 5s-4 10-12 10-16-2-16-7 1-7 6-8Z" />
      <path d="M8 22h40M42 16l8 6-8 6" />
      <Blue><path d="M8 42h32M34 36l8 6-8 6" /></Blue>
      <path d="M8 14v36" />
    </>
  ),
  // Innovation and new products: a light bulb.
  "innovation-rd": (
    <>
      <Mark d="M20 14c7-5 19-5 24 2s2 18-4 22-15 3-20-2-6-17 0-22Z" />
      <path d="M24 40c-6-4-8-10-6-16 2-7 8-10 14-10s12 3 14 10c2 6 0 12-6 16v6H24Z" />
      <path d="M24 50h16M27 55h10" />
      <Blue><path d="M32 4v4M50 10l-3 3M14 10l3 3M56 26h-4M8 26h4" /></Blue>
    </>
  ),
  // Energy and raw materials: an oil barrel and a lightning bolt.
  "energy-commodities": (
    <>
      <Mark d="M10 22c6-3 18-3 22 0s3 22-1 25-17 3-21-1-5-21 0-24Z" />
      <ellipse cx="20" cy="16" rx="10" ry="4" />
      <path d="M10 16v32c0 2 4 4 10 4s10-2 10-4V16M10 28c0 2 4 4 10 4s10-2 10-4M10 40c0 2 4 4 10 4s10-2 10-4" />
      <Blue><path d="M46 10l-8 20h10l-8 22 16-28H46l6-14Z" /></Blue>
    </>
  ),
  // Cyberattacks and data breaches: a padlock with its shackle cut.
  cybersecurity: (
    <>
      <Mark d="M14 30c8-3 28-4 36 0s3 20-6 22-26 1-30-3-6-16 0-19Z" />
      <rect x="14" y="28" width="36" height="26" rx="3" />
      <path d="M22 28v-8c0-6 4-10 10-10s10 4 10 10" />
      <Blue><path d="M42 20v2M38 23l8-6" /></Blue>
      <path d="M32 38v8" />
      <circle cx="32" cy="38" r="2" />
    </>
  ),
  // Artificial intelligence: a chip with a spark.
  "artificial-intelligence": (
    <>
      <Mark d="M18 20c7-3 21-3 26 1s3 19-3 23-19 3-23-1-6-19 0-23Z" />
      <rect x="18" y="18" width="28" height="28" rx="2" />
      <path d="M24 18v-6M32 18v-6M40 18v-6M24 52v-6M32 52v-6M40 52v-6M18 24h-6M18 32h-6M18 40h-6M52 24h-6M52 32h-6M52 40h-6" />
      <Blue><path d="M32 24l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" /></Blue>
    </>
  ),
  // Laws, lawsuits and investigations: a judge's gavel.
  "regulation-legal": (
    <>
      <Mark d="M24 8c7-2 18 1 21 6s0 13-7 14-16-1-18-6-2-12 4-14Z" />
      <rect x="22" y="14" width="26" height="11" rx="2" transform="rotate(45 35 19.5)" />
      <path d="M30 27L12 45" strokeWidth="4" />
      <Blue><path d="M34 54h22M38 48h14" /></Blue>
    </>
  ),
  // Taxes: a receipt with a percentage sign.
  tax: (
    <>
      <Mark d="M18 24c6-2 22-2 26 1s2 14-3 16-19 1-22-2-6-13-1-15Z" />
      <path d="M16 8h32v48l-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3Z" />
      <path d="M22 16h20M22 22h12" />
      <Blue>
        <path d="M24 40l16-12" />
        <circle cx="26" cy="30" r="2" />
        <circle cx="38" cy="38" r="2" />
      </Blue>
    </>
  ),
  // Climate and natural disasters: a storm cloud with rain and lightning.
  "climate-environment": (
    <>
      <Mark d="M12 18c8-6 30-7 38 0s4 16-6 18-28 2-32-3-6-11 0-15Z" />
      <path d="M18 36a9 9 0 0 1 0-18 12 12 0 0 1 23-3 9 9 0 0 1 5 21Z" />
      <path d="M18 44l-2 6M28 44l-2 6M46 42l-2 6" />
      <Blue><path d="M36 38l-5 10h6l-4 10" /></Blue>
    </>
  ),
  // Workers and talent: two people side by side.
  "talent-labor": (
    <>
      <Mark d="M30 24c6-3 18-2 22 2s2 14-4 16-16 1-19-3-4-13 1-15Z" />
      <circle cx="22" cy="20" r="7" />
      <path d="M8 52c0-9 6-16 14-16s14 7 14 16" />
      <Blue>
        <circle cx="42" cy="24" r="6" />
        <path d="M32 52c0-8 4-14 10-14s12 6 12 14" />
      </Blue>
    </>
  ),
  // Money and markets: a stack of coins next to a banknote.
  financial: (
    <>
      <Mark d="M8 20c8-3 30-4 38 0s3 18-6 20-27 1-31-3-6-14-1-17Z" />
      <rect x="8" y="16" width="36" height="22" rx="2" />
      <circle cx="26" cy="27" r="5" />
      <Blue>
        <ellipse cx="46" cy="44" rx="10" ry="3" />
        <path d="M36 44v4c0 2 4 3 10 3s10-1 10-3v-4M36 48v4c0 2 4 3 10 3s10-1 10-3v-4" />
      </Blue>
    </>
  ),
  // Patents and ideas: a document with an official seal.
  "intellectual-property": (
    <>
      <Mark d="M14 18c6-3 20-3 24 1s2 16-4 18-17 1-20-3-5-14 0-16Z" />
      <path d="M14 8h22l8 8v26M14 8v44h20" />
      <path d="M36 8v8h8M20 20h16M20 26h16M20 32h10" />
      <Blue>
        <circle cx="44" cy="46" r="8" />
        <path d="M40 53l-2 7 6-3 6 3-2-7" />
      </Blue>
    </>
  ),
  // Product defects and safety: a box with a warning sign.
  "product-quality": (
    <>
      <Mark d="M8 30c8-4 26-5 34-1s4 18-5 21-25 1-29-3-6-14 0-17Z" />
      <path d="M8 26l18-8 18 8v22l-18 8-18-8Z" />
      <path d="M8 26l18 8 18-8M26 34v22" />
      <Blue>
        <path d="M46 12l10 18H36Z" />
        <path d="M46 19v5M46 27v0.5" />
      </Blue>
    </>
  ),
  // Pandemics and health crises: a virus particle.
  "health-crises": (
    <>
      <Mark d="M18 18c7-5 21-5 27 1s4 21-3 25-20 3-25-2-5-19 1-24Z" />
      <circle cx="32" cy="32" r="12" />
      <path d="M32 20v-8M32 44v8M20 32h-8M44 32h8M23.5 23.5l-5.5-5.5M40.5 40.5l5.5 5.5M23.5 40.5l-5.5 5.5M40.5 23.5l5.5-5.5" />
      <Blue>
        <circle cx="28" cy="29" r="2" />
        <circle cx="36" cy="35" r="2" />
      </Blue>
    </>
  ),
  // Anything else: three dots on a page.
  other: (
    <>
      <Mark d="M14 26c8-3 28-3 34 0s4 12-4 14-26 1-30-2-6-10 0-12Z" />
      <path d="M14 10h36v44H14Z" />
      <Blue><path d="M24 32h0.5M32 32h0.5M40 32h0.5" strokeWidth="4" /></Blue>
    </>
  ),
};

export const HAS_ART = (slug: string) => slug in ART;

export default function RiskArt({ slug, className = "size-10" }: { slug: string; className?: string }) {
  const art = ART[slug] ?? ART.other;
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className={`shrink-0 text-ink ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {art}
    </svg>
  );
}
