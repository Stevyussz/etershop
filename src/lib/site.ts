/**
 * Canonical site identity. Every absolute URL (SEO, emails, payment callbacks, share links) comes from here.
 * Old domains 308-redirect to SITE_URL in src/proxy.ts (API routes excluded so webhooks keep working).
 */
export const SITE_URL = "https://etershop.eterverse.my.id";
export const SITE_HOST = new URL(SITE_URL).host;
export const SITE_NAME = "EterShop";
export const SITE_ALT_NAMES = ["Eter Shop", "EterShop Eterverse", "EterShop Minecraft", "EterShop Top Up"];
export const OLD_HOSTS = ["etershop.yusrilastaghina.my.id", "etershop.vercel.app", "etershop.biz.id", "www.etershop.biz.id"];

/** Base URL for links: NEXT_PUBLIC_APP_URL wins unless it still points at an old domain. */
export function appBaseUrl() {
  const env = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (!env) return SITE_URL;
  try { if (OLD_HOSTS.includes(new URL(env).host)) return SITE_URL; } catch { return SITE_URL; }
  return env;
}

export const absUrl = (path = "/") => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`);
