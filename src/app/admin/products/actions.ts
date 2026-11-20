/**
 * @file src/app/admin/products/actions.ts
 * @description Server Actions for the Admin Top-Up Products page.
 */

"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getDigiflazzPriceList, type DigiflazzProduct } from "@/lib/digiflazz";
import { calculateDynamicPrice, type MarkupSettings } from "@/lib/pricing";
import { runAdminAction, AdminInputError, type ActionResult } from "@/lib/adminAction";

const DB_UPSERT_CHUNK_SIZE = 200;

function toTitleCase(str: string): string {
  return str.replace(/\w\S*/g, (txt) => {
    if (txt.toUpperCase() === "PC") return "PC";
    if (txt.toUpperCase() === "PUBG") return "PUBG";
    return txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase();
  });
}

function mapDigiflazzProductForDB(p: DigiflazzProduct, settings: MarkupSettings | null) {
  const originalPrice = p.price;
  const sellingPrice = calculateDynamicPrice(originalPrice, settings);
  const aestheticBrand = toTitleCase(p.brand);

  return {
    where: { sku: p.buyer_sku_code },
    update: {
      name: p.product_name,
      brand: aestheticBrand,
      category: p.category,
      type: p.type,
      originalPrice,
      price: sellingPrice,
      isGangguan: !p.seller_product_status || !p.buyer_product_status,
    },
    create: {
      sku: p.buyer_sku_code,
      name: p.product_name,
      brand: aestheticBrand,
      category: p.category,
      type: p.type,
      originalPrice,
      price: sellingPrice,
      isActive: true,
      isGangguan: !p.seller_product_status || !p.buyer_product_status,
    },
  };
}

export async function toggleProductStatus(id: string, currentStatus: boolean): Promise<ActionResult> {
  return runAdminAction("AdminTopupProducts", async () => {
    await prisma.topupProduct.update({
      where: { id },
      data: { isActive: !currentStatus },
    });
    revalidatePath("/admin/products");
    revalidatePath("/topup");
    return !currentStatus ? "Produk diaktifkan." : "Produk dinonaktifkan.";
  });
}

export async function updateFlashSale(
  id: string,
  isFlashSale: boolean,
  flashSalePrice: number | null
): Promise<ActionResult> {
  return runAdminAction("AdminTopupProducts", async () => {
    if (isFlashSale && (flashSalePrice === null || !Number.isFinite(flashSalePrice) || flashSalePrice < 1000)) {
      throw new AdminInputError("Harga Flash Sale minimal Rp 1.000.");
    }
    await prisma.topupProduct.update({
      where: { id },
      data: { isFlashSale, flashSalePrice: isFlashSale ? Math.round(flashSalePrice!) : null },
    });
    revalidatePath("/admin/products");
    revalidatePath("/topup");
    return "Pengaturan Flash Sale berhasil disimpan.";
  });
}

export async function runDigiflazzSync(): Promise<ActionResult> {
  return runAdminAction("AdminSync", async () => {
    const settings = await prisma.siteSettings.findUnique({
      where: { id: "main" },
      select: { globalMarkupType: true, globalMarkupPercent: true, globalMarkupFixed: true },
    });

    let allProducts: DigiflazzProduct[];
    try {
      allProducts = await getDigiflazzPriceList();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal terhubung ke Digiflazz.";
      throw new AdminInputError(msg);
    }

    if (!allProducts || allProducts.length === 0) {
      throw new AdminInputError("Gagal mengambil data dari Digiflazz (Data Kosong).");
    }

    let syncedCount = 0;
    for (let i = 0; i < allProducts.length; i += DB_UPSERT_CHUNK_SIZE) {
      const chunk = allProducts.slice(i, i + DB_UPSERT_CHUNK_SIZE);
      const chunkOps = chunk.map((p) =>
        prisma.topupProduct
          .upsert(mapDigiflazzProductForDB(p, settings))
          .catch((err) => console.warn(`[Admin Sync] Failed to upsert ${p.buyer_sku_code}:`, err.message))
      );
      await Promise.all(chunkOps);
      syncedCount += chunk.length;
    }

    const activeSkus = allProducts.map((p) => p.buyer_sku_code);
    const deactivatedResult = await prisma.topupProduct.updateMany({
      where: {
        sku: { notIn: activeSkus },
        isActive: true,
      },
      data: { isActive: false },
    });

    revalidatePath("/admin/products");
    revalidatePath("/topup");
    revalidatePath("/");

    return `Berhasil! ${syncedCount} produk disinkronisasi. ${deactivatedResult.count} produk lama dinonaktifkan otomatis.`;
  });
}
