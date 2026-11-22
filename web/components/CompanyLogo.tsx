// [CODE] A company's brand logo (from lib/logos.ts, generated from Simple Icons), drawn in the
// current text colour so it fits every tile and heat colour. Companies without a logo in Simple
// Icons render nothing (the ticker next to it already names them). Decorative: aria-hidden.
import { LOGOS } from "@/lib/logos";

export default function CompanyLogo({ ticker, className = "size-5" }: { ticker: string; className?: string }) {
  const logo = LOGOS[ticker];
  if (!logo) return null;
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 fill-current ${className}`}>
      <path d={logo.path} />
    </svg>
  );
}
