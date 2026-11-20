import prisma from "@/lib/prisma";
import ProductDashboardClient, { type AdminTopupProduct } from "./ProductDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  let products: AdminTopupProduct[] = [];
  let loadFailed = false;

  try {
    const rows = await prisma.topupProduct.findMany({
      orderBy: [{ brand: "asc" }, { price: "asc" }],
      select: {
        id: true,
        sku: true,
        name: true,
        brand: true,
        category: true,
        type: true,
        originalPrice: true,
        price: true,
        isActive: true,
        isGangguan: true,
        isFlashSale: true,
        flashSalePrice: true,
      },
    });
    products = rows;
  } catch (error) {
    console.error("[AdminProductsPage] Failed to load top-up products:", error);
    loadFailed = true;
  }

  return <ProductDashboardClient initialProducts={products} loadFailed={loadFailed} />;
}
