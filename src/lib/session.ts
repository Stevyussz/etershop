/**
 * @file src/lib/session.ts
 * @description Signed admin session tokens (HMAC-SHA256 via Web Crypto).
 *
 * Works in both the proxy (middleware) runtime and Node server code.
 * Token format: `${expiresAtMs}.${nonce}.${signatureHex}`
 * The signature covers `${expiresAtMs}.${nonce}`, so a forged or edited cookie fails verification.
 *
 * Secret: ADMIN_SESSION_SECRET if set, otherwise derived from ADMIN_PASSWORD
 * (changing the password then logs out every existing session).
 */

export const SESSION_COOKIE_NAME = "admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const encoder = new TextEncoder();

function getSecret(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET;
  if (explicit && explicit.length >= 16) return explicit;
  const password = process.env.ADMIN_PASSWORD;
  if (password) return `etershop-admin-session:${password}`;
  return null;
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compares two strings without leaking where they differ. */
export function timingSafeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(data)));
}

/** Creates a new signed session token. Returns null when no secret is configured. */
export async function createSessionToken(): Promise<string | null> {
  const secret = getSecret();
  if (!secret) return null;
  const expires = Date.now() + SESSION_TTL_SECONDS * 1000;
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const nonce = toHex(nonceBytes.buffer);
  const payload = `${expires}.${nonce}`;
  return `${payload}.${await hmac(secret, payload)}`;
}

/** True only for an unexpired token signed with the current secret. */
export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const secret = getSecret();
  if (!secret) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expires, nonce, signature] = parts;
  const exp = Number(expires);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  if (!/^[0-9a-f]{32}$/.test(nonce) || !/^[0-9a-f]{64}$/.test(signature)) return false;
  const expected = await hmac(secret, `${expires}.${nonce}`);
  return timingSafeEqual(expected, signature);
}

/** Whether the server has an admin password configured at all. */
export function isAdminConfigured(): boolean {
  return !!process.env.ADMIN_PASSWORD;
}
