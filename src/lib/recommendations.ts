/**
 * @file src/lib/recommendations.ts
 * @description Cross-category complementary shop product recommendations (no automatic discounts).
 */

import prisma from "@/lib/prisma";
import type { CardProduct } from "@/components/product/ProductCard";
import { galleryOf, parseVariants } from "@/lib/product";
import { productPath } from "@/lib/productSlug";
import { ratingsFor } from "@/lib/reviews";

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

export interface CompactRecommendation {
  id: string;
  href: string;
  title: string;
  categoryName: string;
  price: number;
  originalPrice: number | null;
  imageUrl: string | null;
  hasVariants: boolean;
  stock: number;
}

export async function getCrossSellProducts({
  excludeIds = [],
  excludeCategoryIds = [],
  take = 4,
}: {
  excludeIds?: string[];
  excludeCategoryIds?: string[];
  take?: number;
}): Promise<CardProduct[]> {
  const cleanExclude = Array.from(new Set(excludeIds.filter((id) => OBJECT_ID_RE.test(id))));
  const cleanCatExclude = Array.from(new Set(excludeCategoryIds.filter((id) => OBJECT_ID_RE.test(id))));

  try {
    const primary = await prisma.product.findMany({
      where: {
        isActive: true,
        stock: { not: 0 },
        ...(cleanExclude.length > 0 ? { id: { notIn: cleanExclude } } : {}),
        ...(cleanCatExclude.length > 0 ? { categoryId: { notIn: cleanCatExclude } } : {}),
      },
      include: { category: true },
      orderBy: [{ isFeatured: "desc" }, { soldCount: "desc" }, { createdAt: "desc" }],
      take,
    });

    let combined = primary;
    if (combined.length < take && cleanCatExclude.length > 0) {
      const seen = [...cleanExclude, ...combined.map((p) => p.id)];
      const backfill = await prisma.product.findMany({
        where: {
          isActive: true,
          stock: { not: 0 },
          ...(seen.length > 0 ? { id: { notIn: seen } } : {}),
        },
        include: { category: true },
        orderBy: [{ isFeatured: "desc" }, { soldCount: "desc" }, { createdAt: "desc" }],
        take: take - combined.length,
      });
      combined = [...combined, ...backfill];
    }

    const ratings = await ratingsFor(combined.map((x) => x.id));
    return combined.map((x) => ({
      ...x,
      stock: x.stock ?? -1,
      rating: ratings[x.id],
    }));
  } catch (e) {
    console.error("[Recommendations] Failed:", e);
    return [];
  }
}

export async function getCompactRecommendations(
  excludeIds: string[],
  limit = 3
): Promise<CompactRecommendation[]> {
  const cleanExclude = Array.from(new Set(excludeIds.filter((id) => OBJECT_ID_RE.test(id)))).slice(0, 20);
  const safeLimit = Math.max(1, Math.min(6, Math.trunc(limit) || 3));

  let excludeCategoryIds: string[] = [];
  if (cleanExclude.length > 0) {
    try {
      const inCart = await prisma.product.findMany({
        where: { id: { in: cleanExclude } },
        select: { categoryId: true },
      });
      excludeCategoryIds = Array.from(new Set(inCart.map((p) => p.categoryId)));
    } catch {
      excludeCategoryIds = [];
    }
  }

  const rows = await getCrossSellProducts({
    excludeIds: cleanExclude,
    excludeCategoryIds,
    take: safeLimit,
  });

  return rows.map((p) => {
    const variants = parseVariants(p.variantsJson);
    const images = galleryOf({ imageUrl: p.imageUrl ?? null, images: (p as { images?: string[] }).images ?? [] });
    return {
      id: p.id,
      href: productPath(p),
      title: p.title,
      categoryName: p.category.name,
      price: variants.length > 0 ? Math.min(...variants.map((v) => v.price)) : p.price,
      originalPrice: p.originalPrice ?? null,
      imageUrl: images[0] ?? p.imageUrl ?? null,
      hasVariants: variants.length > 0,
      stock: p.stock,
    };
  });
}
