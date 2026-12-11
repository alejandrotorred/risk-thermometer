// [CODE] The site logo, "Pill tile" with five heat steps (chosen 2026-11-30, option F3 in
// docs/design/previews/logo-heat-preview-3.html): a pill on a dark ink tile, split into the five heat colours
// of the site (--heat-1..5 in app/globals.css), very hot red at the top and cold blue at the
// bottom, with thin ink gaps like the marks on a thermometer. Replaced the brown fill
// (#9f6039, chosen 2026-11-23, docs/design/previews/logo-more.html).
// One SVG string, used by the header (Logo.tsx), the tab icon (app/icon.svg is a copy),
// the apple icon and the share image, so every place shows the same mark.
// Plain rects and paths only (no clipPath): next/og (Satori) draws those reliably.

export function logoSvg() {
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="42" height="42" rx="6" fill="#1c1a17"/><path d="M18.5 14.5A5.5 5.5 0 0 1 29.5 14.5Z" fill="#86120f"/><rect x="18.5" y="15.3" width="11" height="5.27" fill="#b7461c"/><rect x="18.5" y="21.37" width="11" height="5.26" fill="#ca6a2b"/><rect x="18.5" y="27.43" width="11" height="5.27" fill="#d9b676"/><path d="M29.5 33.5A5.5 5.5 0 0 1 18.5 33.5Z" fill="#ced8de"/></svg>`;
}

/** The logo as a data URI, for <img> in next/og images (Satori draws SVG best this way). */
export function logoDataUri() {
  return `data:image/svg+xml;base64,${Buffer.from(logoSvg()).toString("base64")}`;
}
