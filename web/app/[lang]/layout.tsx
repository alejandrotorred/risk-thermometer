import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Newsreader } from "next/font/google";
import "../globals.css";
import site from "@/site.config.json";
import { cn } from "@/lib/utils";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { dict, HTML_LANG, LOCALES } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

// Fonts (redesign brief 2026-11-28, section 7), all free from Google Fonts. next/font downloads
// them at build time and serves them from our own domain (no request to Google from visitors).
// Newsreader: headlines, big numbers, the wordmark and real filing text.
const display = Newsreader({ variable: "--font-display-face", subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"] });
// IBM Plex Sans: body and interface. IBM Plex Mono: small labels, tickers, dates.
const body = IBM_Plex_Sans({ variable: "--font-body-face", subsets: ["latin"], weight: ["400", "500", "600"] });
const mono = IBM_Plex_Mono({ variable: "--font-mono-face", subsets: ["latin"], weight: ["400", "500"] });

// Build every page once per language: /... (English) and /es/... (Spanish).
export async function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    // The full address of the site: turns links like "/es" into "https://.../es".
    metadataBase: new URL(site.url),
    // "%s" = each page's own title, e.g. "Risks | Risk Thermometer".
    title: { default: site.name, template: `%s | ${site.name}` },
    description: dict(lang).meta.description,
    // How the link looks when shared (LinkedIn, WhatsApp, X...). The picture itself is
    // app/[lang]/opengraph-image.tsx, which Next.js adds automatically.
    openGraph: { type: "website", siteName: site.name, title: site.name, description: dict(lang).meta.description, url: lang === "es" ? "/es" : "/" },
    twitter: { card: "summary_large_image", title: site.name, description: dict(lang).meta.description },
    // Tells search engines that the same page exists in the other language.
    // The Atom feed of every alert (lib/feed-data.ts): browsers and feed readers find it here.
    alternates: { languages: { en: "/", "es-419": "/es" }, types: { "application/atom+xml": "/feeds/alerts.xml" } },
    // Proves to Google Search Console that we own the site:
    // <meta name="google-site-verification" ...>. Public on purpose, not a secret.
    verification: { google: site.googleVerification },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const lang = await getLang();
  return (
    <html
      lang={HTML_LANG[lang]}
      className={cn("h-full overflow-x-clip antialiased font-sans", body.variable, display.variable, mono.variable)}
    >
      <body className="min-h-full flex flex-col overflow-x-clip">
        <SiteHeader />
        {children}
        <SiteFooter />
        {/* [EXTERNAL] Vercel Web Analytics: counts visits, free on Hobby, no cookies (no consent banner). */}
        <Analytics />
      </body>
    </html>
  );
}
