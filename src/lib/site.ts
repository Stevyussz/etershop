/**
 * Canonical site identity & contact constants. Every absolute URL (SEO, emails, payment callbacks, share links) comes from here.
 * Old domains 308-redirect to SITE_URL in src/proxy.ts (API routes excluded so webhooks keep working).
 */
export const SITE_URL = "https://etershop.eterverse.my.id";
export const SITE_HOST = new URL(SITE_URL).host;
export const SITE_NAME = "EterShop";
export const SITE_ALT_NAMES = ["Eter Shop", "EterShop Eterverse", "EterShop Minecraft", "EterShop Top Up"];
export const OLD_HOSTS = ["etershop.yusrilastaghina.my.id", "etershop.vercel.app", "etershop.biz.id", "www.etershop.biz.id"];

export const ADMIN_WA = "6285175224481";
export const ADMIN_WA_CHAT = `https://wa.me/${ADMIN_WA}`;
export const ADMIN_WA_CATALOG = `https://wa.me/c/${ADMIN_WA}`;
export const waLink = (text: string) => `${ADMIN_WA_CHAT}?text=${encodeURIComponent(text)}`;

export const DISCORD_URL = "https://dsc.gg/etershop";
export const WA_GROUP_URL = "https://bit.ly/EterShopGrupWa";
export const ETERHOST_URL = "https://eterhost.my.id";
export const ETERHOST_REALM_MABAR_URL = `${ETERHOST_URL}/products/realm-mabar`;
export const ETERHOST_REALM_PRO_URL = `${ETERHOST_URL}/products/realm-pro`;

/** Maps EterShop hosting catalog items directly to their live EterHost product pages. */
export function eterhostProductUrl(product: {
  slug?: string | null;
  title?: string | null;
  category?: { slug?: string | null; name?: string | null } | null;
}): string | null {
  const catSlug = (product.category?.slug ?? "").toLowerCase();
  const slug = (product.slug ?? "").toLowerCase();
  const title = (product.title ?? "").toLowerCase();
  const isHosting = catSlug === "hosting" || slug.startsWith("minecraft-hosting-");
  if (!isHosting) return null;
  if (slug.includes("realm-pro") || title.includes("realm pro")) return ETERHOST_REALM_PRO_URL;
  if (slug.includes("realm-mabar") || title.includes("realm mabar")) return ETERHOST_REALM_MABAR_URL;
  return ETERHOST_URL;
}
export const SUPPORT_EMAIL = "cs.etershop@proton.me";

/** Base URL for links: NEXT_PUBLIC_APP_URL wins unless it still points at an old domain. */
export function appBaseUrl() {
  const env = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (!env) return SITE_URL;
  try { if (OLD_HOSTS.includes(new URL(env).host)) return SITE_URL; } catch { return SITE_URL; }
  return env;
}

export const absUrl = (path = "/") => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`);
