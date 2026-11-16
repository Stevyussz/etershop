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
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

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
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
