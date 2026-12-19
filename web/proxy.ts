// [CODE] Runs before every page request (Next.js "Proxy", formerly "Middleware").
// All pages live in app/[lang]/. English keeps the normal addresses:
//   /risks     -> shows app/[lang]/risks with lang = "en" (a "rewrite": the address bar does not change)
//   /es/risks  -> lang = "es" (no change needed)
//   /en/risks  -> sent to /risks (a "redirect"), so each English page has ONE address
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/es" || pathname.startsWith("/es/")) return;

  const url = request.nextUrl.clone();
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url);
  }
  url.pathname = `/en${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip Next.js's own files (_next), Vercel's own paths (_vercel, e.g. Web Analytics), API routes (/api/..., they have no language) and any
  // file with a dot, like icon.svg. apple-icon (the iPhone home-screen icon) has no dot, so it is named.
  matcher: ["/((?!_next|_vercel|api/|apple-icon|.*\\..*).*)"],
};
