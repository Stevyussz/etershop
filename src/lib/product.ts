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

/** Main image first, then gallery images, without duplicates or blanks. */
export function galleryOf(p: { imageUrl?: string | null; images?: string[] | null }): string[] {
  const all = [p.imageUrl ?? "", ...(p.images ?? [])].map((s) => s.trim()).filter(Boolean);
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
