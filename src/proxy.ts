/**
 * @file src/middleware.ts
 * @description Proxy that protects admin pages.
 *
 * Security model:
 * - The session cookie holds a token signed with HMAC-SHA256 (see lib/session.ts),
 *   so it cannot be forged by setting a cookie by hand.
 * - Pages under /admin redirect to /admin/login without a valid token.
 * - API routes under /api/admin guard themselves (verifyAdmin / isAdminRequest / admin secret),
 *   because some are called by cron with a secret header instead of a browser session.
 * - Server actions call verifyAdmin() on every request as a second layer.
 * - Requests on old domains (OLD_HOSTS) are 308-redirected to SITE_URL, except /api/.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { OLD_HOSTS, SITE_URL } from "@/lib/site";

export default async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Old domains move permanently to the canonical one (keeps Google ranking and shared links).
  // API routes are left alone so payment/Telegram webhooks registered on old domains keep working.
  const host = (request.headers.get("host") ?? "").toLowerCase().split(":")[0];
  if (OLD_HOSTS.includes(host) && !pathname.startsWith("/api/")) {
    return NextResponse.redirect(`${SITE_URL}${pathname}${search}`, 308);
  }

  // Note: do NOT exempt requests by the "next-action" header. Any client can send it, and admin pages
  // rely on this check, so an exemption would expose them. Expired sessions surface in the UI as a
  // "reload / login again" message instead.
  if (pathname.startsWith("/admin/login") || pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    const valid = await verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value);
    if (!valid) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      const res = NextResponse.redirect(loginUrl);
      // Drop stale or forged cookies (for example the old plain "active" value)
      if (request.cookies.has(SESSION_COOKIE_NAME)) res.cookies.delete(SESSION_COOKIE_NAME);
      return res;
    }
  }

  return NextResponse.next();
}

export const config = {
  // Every request (for the old-domain redirect) except Next.js build assets
  matcher: ["/((?!_next/static|_next/image).*)"],
};
