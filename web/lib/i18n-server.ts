// [CODE] The language of the current page, for Server Components.
// `lang` comes from the folder app/[lang] ("root parameter", see the Next.js guide
// "Internationalization"). proxy.ts makes sure it is always "en" or "es".
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { isLocale, type Locale } from "@/lib/i18n";

export async function getLang(): Promise<Locale> {
  const value = await lang();
  if (!isLocale(value)) notFound();
  return value;
}
