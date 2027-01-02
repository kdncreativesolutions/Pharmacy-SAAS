import { NextRequest, NextResponse } from "next/server";

const RESERVED_PREFIXES = [
  "/admin",
  "/api",
  "/portal",
  "/_next",
  "/uploads",
  "/favicon.ico",
  "/dawaup-favicon.png",
  "/icon.png",
  "/apple-icon.png",
  "/robots.txt",
  "/sitemap.xml",
];

/**
 * Supports BOTH:
 * 1) Sub-path routing: yourbrand.in/sharma-medical  (works out of the box)
 * 2) Wildcard subdomain routing: sharma-medical.yourbrand.in -> rewrites to /sharma-medical
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (RESERVED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "dawaup.in").toLowerCase();

  if (
    host &&
    host !== "localhost" &&
    host !== "127.0.0.1" &&
    host !== rootDomain &&
    host !== `www.${rootDomain}` &&
    !host.endsWith(".vercel.app") &&
    !host.endsWith(".netlify.app") &&
    !host.endsWith(".netlify.live") &&
    host.endsWith(`.${rootDomain}`)
  ) {
    const subdomain = host.slice(0, -1 * (rootDomain.length + 1));
    if (subdomain && !subdomain.includes(".") && subdomain !== "www") {
      // Prevent double-slug URLs like neerpharma.dawaup.in/neerpharma -> 404
      if (pathname === `/${subdomain}`) {
        const cleanUrl = req.nextUrl.clone();
        cleanUrl.pathname = "/";
        return NextResponse.redirect(cleanUrl, 302);
      }
      if (pathname.startsWith(`/${subdomain}/`)) {
        const cleanUrl = req.nextUrl.clone();
        cleanUrl.pathname = pathname.slice(subdomain.length + 1) || "/";
        return NextResponse.redirect(cleanUrl, 302);
      }
      const url = req.nextUrl.clone();
      url.pathname = pathname === "/" ? `/${subdomain}` : `/${subdomain}${pathname}`;
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  // Never run Edge Middleware on /admin, /api, /portal, /uploads, or static assets
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|dawaup-favicon\\.png|icon\\.png|apple-icon\\.png|robots\\.txt|sitemap\\.xml|admin|api|portal|uploads).*)",
  ],
};
