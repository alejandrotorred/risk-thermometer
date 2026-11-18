// [CODE] /robots.txt: the "house rules" file that search engines (Google, Bing...)
// read before visiting. Here: every robot may read every page, and the list of
// all pages is in the sitemap. Next.js turns this function into the text file.
import type { MetadataRoute } from "next";
import site from "@/site.config.json";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
