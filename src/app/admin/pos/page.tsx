import prisma from "@/lib/prisma";
import AdminPOSClient, { type PosProduct } from "./AdminPOSClient";

export const dynamic = "force-dynamic";

export default async function AdminPOSPage() {
  let products: PosProduct[] = [];

  try {
    products = await prisma.topupProduct.findMany({
      where: { isActive: true },
      orderBy: [{ brand: "asc" }, { price: "asc" }],
      select: {
        id: true,
        sku: true,
        name: true,
        brand: true,
        category: true,
        price: true,
        originalPrice: true,
        isFlashSale: true,
        flashSalePrice: true,
        isGangguan: true,
      },
    });
  } catch (error) {
    console.error("[AdminPOSPage] Failed to load active products:", error);
  }

  return <AdminPOSClient products={products} />;
}
