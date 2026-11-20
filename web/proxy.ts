// [CODE] Runs before every page request (Next.js "Proxy", formerly "Middleware").
// All pages live in app/[lang]/. English keeps the normal addresses:
//   /topics     -> shows app/[lang]/topics with lang = "en" (a "rewrite": the address bar does not change)
//   /es/topics  -> lang = "es" (no change needed)
//   /en/topics  -> sent to /topics (a "redirect"), so each English page has ONE address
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
  // Skip Next.js's own files (_next), API routes (/api/..., they have no language) and any
  // file with a dot, like favicon.ico.
  matcher: ["/((?!_next|api/|.*\\..*).*)"],
};
