/**
 * @file src/lib/auth.ts
 * @description Server-side guard for admin server actions and API routes.
 */

import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session";

/**
 * Verifies that the request carries a valid, signed admin session cookie.
 * Throws if unauthorized; callers' try/catch turns this into a user-facing error.
 */
export async function verifyAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!(await verifySessionToken(token))) {
    console.warn("[Auth] Unauthorized access attempt detected.");
    throw new Error("Unauthorized: Akses ditolak. Silakan login kembali.");
  }

  return true;
}

/** Non-throwing variant for route handlers. */
export async function isAdminRequest(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}
