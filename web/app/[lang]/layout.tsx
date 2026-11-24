import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Condensed, IBM_Plex_Serif } from "next/font/google";
import "../globals.css";
import site from "@/site.config.json";
import { cn } from "@/lib/utils";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { dict, HTML_LANG, LOCALES } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

// Fonts from docs/design.md, section 4. next/font downloads them when the
// site is built and serves them from our own domain (no request to Google
// from the visitor's browser). Each font gets a CSS variable name.
// The IBM Plex family (free, Google Fonts): engineered and plain, close to the world of
// official documents. next/font serves the files from our own domain.
const body = IBM_Plex_Sans({ variable: "--font-body-face", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const display = IBM_Plex_Sans_Condensed({ variable: "--font-display-face", subsets: ["latin"], weight: ["600", "700"] });
// Plex Serif: the filing text itself (real 10-K paragraphs), because it IS a document.
const serif = IBM_Plex_Serif({ variable: "--font-serif-face", subsets: ["latin"], weight: ["400", "500"] });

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
      // "dark" switches on the dark styles inside shadcn components: the site is always dark.
      className={cn("h-full overflow-x-clip antialiased font-sans", body.variable, display.variable, serif.variable)}
    >
      <body className="min-h-full flex flex-col overflow-x-clip">
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
