/**
 * Admin page for Minecraft shop products (Product model), using the existing
 * server actions in ../actions.ts (createProduct, deleteProduct, updateProductStock, toggleProductActive).
 */
import prisma from "@/lib/prisma";
import ShopProductsClient from "./ShopProductsClient";

export const dynamic = "force-dynamic";

export default async function ShopProductsPage() {
  let categories: { id: string; name: string }[] = [];
  let products: {
    id: string;
    title: string;
    price: number;
    originalPrice: number | null;
    imageUrl: string | null;
    isFeatured: boolean;
    isActive: boolean;
    stock: number;
    category: { name: string };
  }[] = [];
  let failed = false;

  try {
    [categories, products] = await Promise.all([
      prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
      prisma.product.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true, title: true, price: true, originalPrice: true, imageUrl: true,
          isFeatured: true, isActive: true, stock: true, category: { select: { name: true } },
        },
      }),
    ]);
  } catch (e) {
    console.error("[ShopProducts] DB error:", e);
    failed = true;
  }

  return <ShopProductsClient categories={categories} products={products} loadFailed={failed} />;
}
