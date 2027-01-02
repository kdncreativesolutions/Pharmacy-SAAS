/**
 * Cloudflare Worker: Wildcard Subdomain Proxy for DawaUP (*.dawaup.in)
 *
 * Keeps the browser URL as https://<slug>.dawaup.in while transparently
 * fetching from https://dawaup.in/<slug> on Netlify Free (no per-customer
 * CNAME or Netlify alias limits — supports unlimited concurrent pharmacies).
 *
 * Cloudflare Setup:
 * 1. DNS: Add CNAME record -> Name: * | Content: dawaup.in | Proxy status: Proxied (orange cloud)
 * 2. Workers & Pages -> Create Worker -> Paste this entire file -> Deploy
 * 3. Worker -> Settings -> Domains & Routes -> Add Route:
 *      Route: *.dawaup.in/*
 *      Zone:  dawaup.in
 */

const ROOT_DOMAIN = "dawaup.in";
const ORIGIN_HOST = "dawaup.in";

const PASSTHROUGH_PREFIXES = [
  "/_next/",
  "/api/",
  "/portal/",
  "/uploads/",
  "/favicon.ico",
  "/icon.png",
  "/robots.txt",
  "/sitemap.xml",
];

const VALID_SUBDOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    // Never touch root domain, www, or non-dawaup hosts
    if (
      host === ROOT_DOMAIN ||
      host === `www.${ROOT_DOMAIN}` ||
      !host.endsWith(`.${ROOT_DOMAIN}`)
    ) {
      return fetch(request);
    }

    const subdomain = host.slice(0, -(ROOT_DOMAIN.length + 1));

    // Only allow single-level valid pharmacy subdomains (covered by Universal SSL)
    if (!VALID_SUBDOMAIN_RE.test(subdomain)) {
      return new Response("Not Found", { status: 404 });
    }

    const { pathname, search } = url;

    // Keep master admin panel strictly on the root domain
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      return Response.redirect(`https://${ROOT_DOMAIN}${pathname}${search}`, 302);
    }

    // Build origin target URL on Netlify (dawaup.in)
    let targetPath;
    if (PASSTHROUGH_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      targetPath = pathname;
    } else if (pathname === "/") {
      targetPath = `/${subdomain}`;
    } else if (
      pathname === `/${subdomain}` ||
      pathname.startsWith(`/${subdomain}/`)
    ) {
      targetPath = pathname;
    } else {
      targetPath = `/${subdomain}${pathname}`;
    }

    const targetUrl = `https://${ORIGIN_HOST}${targetPath}${search}`;

    // Clone headers without overriding Host (so Netlify matches dawaup.in)
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.delete("x-forwarded-host");
    headers.set("x-dawaup-subdomain", subdomain);

    const init = {
      method: request.method,
      headers,
      redirect: "manual",
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = request.body;
    }

    const originRes = await fetch(targetUrl, init);

    // Clone response headers so we can safely rewrite same-origin redirects
    const resHeaders = new Headers(originRes.headers);
    const location = resHeaders.get("location");
    if (location) {
      const originPrefix = `https://${ORIGIN_HOST}/${subdomain}`;
      if (location === originPrefix) {
        resHeaders.set("location", `https://${host}/`);
      } else if (location.startsWith(`${originPrefix}/`)) {
        resHeaders.set(
          "location",
          `https://${host}${location.slice(originPrefix.length)}`
        );
      } else if (location.startsWith(`https://${ORIGIN_HOST}/portal/`)) {
        resHeaders.set(
          "location",
          `https://${host}${location.slice(`https://${ORIGIN_HOST}`.length)}`
        );
      }
    }

    return new Response(originRes.body, {
      status: originRes.status,
      statusText: originRes.statusText,
      headers: resHeaders,
    });
  },
};
