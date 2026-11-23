// [CODE] The site logo as an inline SVG (source: lib/logo.ts). Decorative: the site name
// next to it is the accessible text.
import { logoSvg } from "@/lib/logo";

export function Logo({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 [&>svg]:h-full [&>svg]:w-full ${className}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: logoSvg() }}
    />
  );
}
