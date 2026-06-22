// Maps <slug>.foliora.in -> /p/<slug> so every published portfolio is reachable
// on its own subdomain (requires wildcard DNS *.foliora.in pointing at the app).
// If NEXT_PUBLIC_SITE_DOMAIN is unset, this is a no-op and portfolios are served
// at /p/<slug> instead — so the app works with or without a domain.
import { NextResponse } from "next/server";

export const config = {
  // run on everything except internals, API, the serve route, admin, and assets
  matcher: ["/((?!_next/|api/|p/|preview/|admin|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)"],
};

export function middleware(req) {
  const domain = process.env.NEXT_PUBLIC_SITE_DOMAIN;
  if (!domain) return NextResponse.next();

  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  if (host === domain || host === `www.${domain}` || !host.endsWith(`.${domain}`)) {
    return NextResponse.next();
  }

  const sub = host.slice(0, host.length - domain.length - 1);
  if (!sub || sub === "www") return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = `/p/${sub}${url.pathname === "/" ? "" : url.pathname}`;
  return NextResponse.rewrite(url);
}
