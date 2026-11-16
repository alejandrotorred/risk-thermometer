import type { Metadata } from "next";
import { Bricolage_Grotesque, Public_Sans } from "next/font/google";
import "./globals.css";
import site from "@/site.config.json";
import { cn } from "@/lib/utils";
import SiteHeader from "@/components/SiteHeader";

// Fonts from docs/design.md, section 4. next/font downloads them when the
// site is built and serves them from our own domain (no request to Google
// from the visitor's browser). Each font gets a CSS variable name.
const display = Bricolage_Grotesque({
  variable: "--font-display-face",
  subsets: ["latin"],
  axes: ["wdth", "opsz"], // width axis: lets big headlines be condensed (.font-condensed)
});

const body = Public_Sans({
  variable: "--font-body-face",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: site.name,
  description: site.tagline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // "dark" switches on the dark styles inside shadcn components: the site is always dark.
      className={cn("dark h-full antialiased font-sans", display.variable, body.variable)}
    >
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
