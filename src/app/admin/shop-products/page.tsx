/**
 * Admin catalog manager for Minecraft shop products (Product model).
 */
import prisma from "@/lib/prisma";
import { backfillProductSlugs } from "@/lib/productLookup";
import ShopProductsClient, { type AdminProduct } from "./ShopProductsClient";

export const dynamic = "force-dynamic";

export default async function ShopProductsPage() {
  let categories: { id: string; name: string }[] = [];
  let products: AdminProduct[] = [];
  let failed = false;

  // One-time migration: products created before readable URLs get a stored slug
  await backfillProductSlugs().catch((e) => console.error("[slug backfill]", e));
  try {
    const [cats, rows] = await Promise.all([
      prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
      prisma.product.findMany({ orderBy: { createdAt: "desc" }, include: { category: { select: { name: true } } } }),
    ]);
    categories = cats;
    products = rows.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      price: p.price,
      originalPrice: p.originalPrice,
      imageUrl: p.imageUrl,
      images: p.images ?? [],
      variantsJson: p.variantsJson,
      features: p.features,
      processTime: p.processTime,
      soldCount: p.soldCount ?? 0,
      paymentMode: p.paymentMode ?? "FULL",
      isFeatured: p.isFeatured,
      isActive: p.isActive,
      stock: p.stock,
      categoryId: p.categoryId,
      categoryName: p.category.name,
      createdAt: p.createdAt.toISOString(),
      flashSaleEndsAt: p.flashSaleEndsAt ? p.flashSaleEndsAt.toISOString() : null,
    }));
  } catch (e) {
    console.error("[ShopProducts] DB error:", e);
    failed = true;
  }

  return <ShopProductsClient categories={categories} products={products} loadFailed={failed} />;
}
