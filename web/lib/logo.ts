// [CODE] The site logo, "Pill tile" (chosen 2026-11-23, docs/logo-more.html, Mix 1):
// the heat pill (the heat scale, cold teal at the top to hot magenta at the bottom) glowing
// inside a dark ink tile. Replaced concept A, "Change bar", the same day.
// One SVG string, used by the header (Logo.tsx), the tab icon (app/icon.svg is a copy),
// the apple icon and the share image, so every place shows the same mark.

export function logoSvg() {
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="42" height="42" rx="6" fill="#1c1a17"/><rect x="18.5" y="9" width="11" height="30" rx="5.5" fill="#ece5d8"/><rect x="18.5" y="20" width="11" height="19" rx="5.5" fill="#9f6039"/></svg>`;
}

/** The logo as a data URI, for <img> in next/og images (Satori draws SVG best this way). */
export function logoDataUri() {
  return `data:image/svg+xml;base64,${Buffer.from(logoSvg()).toString("base64")}`;
}
