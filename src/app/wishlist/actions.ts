"use server";

import prisma from "@/lib/prisma";

/** Load active products for the wishlist page. Only valid ObjectIds, max 60. */
export async function getWishlistProducts(ids: string[]) {
  const valid = ids.filter((id) => /^[a-f0-9]{24}$/i.test(id)).slice(0, 60);
  if (valid.length === 0) return [];
  try {
    const rows = await prisma.product.findMany({
      where: { id: { in: valid }, isActive: true },
      include: { category: true },
    });
    return rows.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      price: p.price,
      originalPrice: p.originalPrice,
      imageUrl: p.imageUrl,
      isFeatured: p.isFeatured,
      stock: p.stock ?? -1,
      soldCount: p.soldCount ?? 0,
      variantsJson: p.variantsJson,
      category: { name: p.category.name, slug: p.category.slug },
    }));
  } catch {
    return null;
  }
}
