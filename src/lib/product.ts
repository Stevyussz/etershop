/**
 * Shared helpers for shop products (Product model): variants, features, gallery, price ranges.
 * Safe to import from both server and client components.
 */

export interface ProductVariant {
  name: string;
  price: number;
  originalPrice?: number | null;
  /** -1 or undefined = unlimited */
  stock?: number | null;
}

export function parseVariants(json: string | null | undefined): ProductVariant[] {
  if (!json) return [];
  try {
    const raw = JSON.parse(json);
    if (!Array.isArray(raw)) return [];
    return raw
      .map((v) => ({
        name: String(v?.name ?? "").trim(),
        price: Number(v?.price),
        originalPrice: v?.originalPrice != null && v.originalPrice !== "" ? Number(v.originalPrice) : null,
        stock: v?.stock != null && v.stock !== "" ? Number(v.stock) : null,
      }))
      .filter((v) => v.name && Number.isFinite(v.price) && v.price >= 0);
  } catch {
    return [];
  }
}

export function parseFeatures(text: string | null | undefined): string[] {
  return (text ?? "")
    .split("\n")
    .map((l) => l.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);
}

/** Returns true when a URL is safe to render in next/image or <img> (relative /path or http/https URL). */
export function isSafeImageUrl(url: string | null | undefined): boolean {
  const u = (url ?? "").trim();
  if (!u) return false;
  if (u.startsWith("/")) return !u.startsWith("//");
  try {
    const parsed = new URL(u);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

/** Main image first, then gallery images, without duplicates or blanks. */
export function galleryOf(p: { imageUrl?: string | null; images?: string[] | null }): string[] {
  const all = [p.imageUrl ?? "", ...(p.images ?? [])].map((s) => s.trim()).filter(isSafeImageUrl);
  return Array.from(new Set(all));
}

/** Lowest and highest price across the base price and variants. */
export function priceRange(p: { price: number; variantsJson?: string | null }) {
  const variants = parseVariants(p.variantsJson);
  const prices = variants.length ? variants.map((v) => v.price) : [p.price];
  return { min: Math.min(...prices), max: Math.max(...prices), hasVariants: variants.length > 0 };
}

export function discountPercent(price: number, original?: number | null) {
  return original && original > price ? Math.round(((original - price) / original) * 100) : 0;
}

/** "1,2rb" / "15rb" style counts like marketplaces use for "terjual". */
export function shortCount(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".", ",").replace(",0", "")}rb`;
  return String(n);
}

/** Real stock left: product stock, or the sum of variant stocks when every variant has a limit. -1 = unlimited. */
export function stockLeft(p: { stock: number; variantsJson?: string | null }) {
  const vs = parseVariants(p.variantsJson)
  if (vs.length) {
    if (vs.some((v) => v.stock == null || v.stock < 0)) return -1
    return vs.reduce((n, v) => n + (v.stock ?? 0), 0)
  }
  return p.stock
}

export const LOW_STOCK = 3
export const HOT_DISCOUNT = 30
export const NEW_DAYS = 7

export function isFlashActive(endsAt: string | Date | null | undefined, now: number) {
  if (!endsAt) return false
  const t = new Date(endsAt).getTime()
  return Number.isFinite(t) && t > now
}

export function isNewProduct(createdAt: string | Date | null | undefined, now: number) {
  if (!createdAt) return false
  return now - new Date(createdAt).getTime() < NEW_DAYS * 86400000
}

/** "02:14:33" or "2h 05:09" for long countdowns. */
export function countdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return d > 0 ? `${d}h ${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(h)}:${pad(m)}:${pad(sec)}`
}
