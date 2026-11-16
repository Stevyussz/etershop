/**
 * @file src/app/admin/categories/page.tsx
 * @description Categories for Minecraft shop products (not used by top-up brands).
 */
import prisma from "@/lib/prisma";
import CategoriesClient from "./CategoriesClient";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  let categories: { id: string; name: string; slug: string; createdAt: string; productCount: number }[] = [];
  let loadFailed = false;
  try {
    const rows = await prisma.category.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { products: true } } },
    });
    categories = rows.map((c) => ({ id: c.id, name: c.name, slug: c.slug, createdAt: c.createdAt.toISOString(), productCount: c._count.products }));
  } catch (e) {
    console.error("[Categories] DB error:", e);
    loadFailed = true;
  }
  return <CategoriesClient categories={categories} loadFailed={loadFailed} />;
}
