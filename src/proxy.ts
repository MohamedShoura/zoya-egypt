import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "./lib/locales";

const tracking = !!(process.env.NEXT_PUBLIC_GA4_ID || process.env.NEXT_PUBLIC_GTM_ID || process.env.NEXT_PUBLIC_META_PIXEL_ID);

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/") {
    const saved = req.cookies.get("zoya_locale")?.value;
    const locale = saved && isLocale(saved) ? saved : /^ar\b/i.test(req.headers.get("accept-language") ?? "") ? "ar" : "en";
    return NextResponse.redirect(new URL(`/${locale}`, req.url));
  }
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${tracking ? " https://www.google-analytics.com https://www.googletagmanager.com https://www.facebook.com" : ""}`,
    "font-src 'self' data:",
    `connect-src 'self'${dev ? " ws:" : ""}${tracking ? " https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com" : ""}`,
    "media-src 'self' https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("content-security-policy", csp);
  if (pathname.startsWith("/admin") || /^\/\w\w\/(quote|plan)\/./.test(pathname)) res.headers.set("x-robots-tag", "noindex, nofollow");
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|media/|fonts/|brand/|favicon|icon|robots.txt|sitemap.xml|manifest).*)"] };
