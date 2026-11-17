/** Review helpers: masking, per-product summaries and batch ratings for product cards. */
import prisma from "@/lib/prisma";

export type PublicReview = { id: string; name: string; rating: number; comment: string | null; variant: string | null; createdAt: string };
export type RatingSummary = { avg: number; count: number; dist: [number, number, number, number, number] };

/** "Raka Pratama" -> "R**a P." (enough to feel real, not enough to identify). */
export function maskName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Pembeli";
  const first = parts[0];
  const masked = first.length <= 2 ? first[0] + "*" : first[0] + "*".repeat(Math.min(3, first.length - 2)) + first[first.length - 1];
  return parts[1] ? `${masked} ${parts[1][0].toUpperCase()}.` : masked;
}

export async function reviewsForProduct(productId: string, take = 20) {
  const [rows, all] = await Promise.all([
    prisma.review.findMany({ where: { productId, isHidden: false }, orderBy: { createdAt: "desc" }, take }),
    prisma.review.findMany({ where: { productId, isHidden: false }, select: { rating: true } }),
  ]);
  const dist: RatingSummary["dist"] = [0, 0, 0, 0, 0];
  all.forEach((r) => { if (r.rating >= 1 && r.rating <= 5) dist[r.rating - 1]++; });
  const count = all.length;
  const avg = count ? all.reduce((n, r) => n + r.rating, 0) / count : 0;
  const reviews: PublicReview[] = rows.map((r) => ({ id: r.id, name: maskName(r.name), rating: r.rating, comment: r.comment, variant: r.variant, createdAt: r.createdAt.toISOString() }));
  return { reviews, summary: { avg, count, dist } as RatingSummary };
}

/** { productId: { avg, count } } for a list of products (product cards). */
export async function ratingsFor(productIds: string[]) {
  const map: Record<string, { avg: number; count: number }> = {};
  if (!productIds.length) return map;
  try {
    const rows = await prisma.review.groupBy({ by: ["productId"], where: { productId: { in: productIds }, isHidden: false }, _avg: { rating: true }, _count: { _all: true } });
    rows.forEach((r) => { map[r.productId] = { avg: r._avg.rating ?? 0, count: r._count._all }; });
  } catch (e) {
    console.error("[ratingsFor]", e);
  }
  return map;
}
