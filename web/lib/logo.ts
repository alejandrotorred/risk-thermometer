// [CODE] The site logo, "Change bar" (chosen 2026-11-23, docs/logo-ideas.html, concept A).
// Lawyers draw a bar in the margin next to a changed paragraph; here that bar IS the
// thermometer (heat scale, cold teal at the top to hot magenta in the bulb). One line of the
// "paragraph" is new: blue on the yellow highlighter, like the hero's redline.
// One SVG string, used by the header (Logo.tsx), the tab icon (app/icon.svg is a copy),
// the apple icon and the share image, so every place shows the same mark.

const INK = "#0d1424";

export function logoSvg({ ink = INK, bg }: { ink?: string; bg?: string } = {}) {
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">${
    bg ? `<rect width="48" height="48" rx="10" fill="${bg}"/>` : ""
  }<defs><linearGradient id="rt-heat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f7187"/><stop offset=".5" stop-color="#4b3fd6"/><stop offset="1" stop-color="#a3168f"/></linearGradient></defs><rect x="21" y="18" width="21" height="9" rx="2" fill="#fff0a3"/><rect x="22" y="10" width="19" height="3.6" rx="1.8" fill="${ink}"/><rect x="22" y="20.7" width="16" height="3.6" rx="1.8" fill="#1640d6"/><rect x="22" y="31" width="18" height="3.6" rx="1.8" fill="${ink}"/><rect x="8.5" y="6" width="7" height="30" rx="3.5" fill="none" stroke="${ink}" stroke-width="2"/><rect x="10.5" y="16" width="3" height="22" rx="1.5" fill="url(#rt-heat)"/><circle cx="12" cy="38.5" r="5.5" fill="#a3168f" stroke="${ink}" stroke-width="2"/></svg>`;
}

/** The logo as a data URI, for <img> in next/og images (Satori draws SVG best this way). */
export function logoDataUri(opts?: { ink?: string; bg?: string }) {
  return `data:image/svg+xml;base64,${Buffer.from(logoSvg(opts)).toString("base64")}`;
}
