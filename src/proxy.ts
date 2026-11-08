import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_INTERNAL_PREFIX, SESSION_COOKIE } from "@/lib/auth/constants";

/**
 * Runs before every page request:
 *  1. Generates a per-request CSP nonce (Next.js applies it to its own scripts).
 *  2. Maps the secret ADMIN_PATH onto the internal admin routes.
 *  3. Makes the internal admin routes — and every admin sub-page without a
 *     session cookie — indistinguishable from a normal 404.
 */

const isDev = process.env.NODE_ENV !== "production";

function adminBase(): string | null {
  const p = process.env.ADMIN_PATH ?? (isDev ? "dev-console-local" : "");
  return /^[a-z0-9][a-z0-9-]{7,63}$/.test(p) ? `/${p}` : null;
}

function buildCsp(nonce: string): string {
  const directives = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://checkout.razorpay.com https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https:`,
    `font-src 'self' data:`,
    `media-src 'self' data: blob:`,
    `connect-src 'self' https://*.razorpay.com https://challenges.cloudflare.com${isDev ? " ws: wss:" : ""}`,
    `frame-src https://*.razorpay.com https://challenges.cloudflare.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    // Dev allows same-origin framing so the site can be previewed at phone widths in an iframe.
    `frame-ancestors ${isDev ? "'self'" : "'none'"}`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];
  return directives.join("; ");
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);

  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);

  const notFound = () => {
    const url = req.nextUrl.clone();
    url.pathname = "/__not-found";
    return NextResponse.rewrite(url, { request: { headers } });
  };

  let res: NextResponse;
  const base = adminBase();

  if (pathname === ADMIN_INTERNAL_PREFIX || pathname.startsWith(`${ADMIN_INTERNAL_PREFIX}/`)) {
    res = notFound();
  } else if (base && (pathname === base || pathname.startsWith(`${base}/`))) {
    const sub = pathname.slice(base.length) || "/";
    if (sub !== "/" && !req.cookies.has(SESSION_COOKIE)) {
      res = notFound();
    } else {
      const url = req.nextUrl.clone();
      url.pathname = sub === "/" ? ADMIN_INTERNAL_PREFIX : `${ADMIN_INTERNAL_PREFIX}${sub}`;
      res = NextResponse.rewrite(url, { request: { headers } });
      res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      res.headers.set("Cache-Control", "no-store, max-age=0");
      res.headers.set("Referrer-Policy", "no-referrer");
    }
  } else {
    res = NextResponse.next({ request: { headers } });
  }

  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|webp|avif|gif|svg|ico|woff2?|mp3|ogg)$).*)",
  ],
};
