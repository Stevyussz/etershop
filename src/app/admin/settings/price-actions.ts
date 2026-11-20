/**
 * @file src/app/admin/settings/price-actions.ts
 * @description Server Actions for managing global pricing calculations & validator settings.
 */

"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { verifyAdmin } from "@/lib/auth";
import { calculateDynamicPrice } from "@/lib/pricing";
import { runAdminAction, AdminInputError, type ActionResult } from "@/lib/adminAction";

export interface PriceSettingsData {
  globalMarkupType: string;
  globalMarkupPercent: number;
  globalMarkupFixed: number;
  gameValidatorUrl: string;
}

export async function getPriceSettings(): Promise<PriceSettingsData | null> {
  try {
    await verifyAdmin();
    const s = await prisma.siteSettings.findUnique({
      where: { id: "main" },
      select: {
        globalMarkupType: true,
        globalMarkupPercent: true,
        globalMarkupFixed: true,
        gameValidatorUrl: true,
      },
    });
    if (!s) return null;
    return {
      globalMarkupType: s.globalMarkupType ?? "TIERED",
      globalMarkupPercent: s.globalMarkupPercent ?? 5,
      globalMarkupFixed: s.globalMarkupFixed ?? 2000,
      gameValidatorUrl: s.gameValidatorUrl ?? "https://api.vany.my.id/api/game/",
    };
  } catch (error) {
    console.error("[PriceActions] Fetch failed:", error);
    return null;
  }
}

export async function updatePriceSettings(data: PriceSettingsData): Promise<ActionResult> {
  return runAdminAction("PriceActions", async () => {
    const markupType = ["TIERED", "PERCENT", "FIXED"].includes(data.globalMarkupType)
      ? data.globalMarkupType
      : "TIERED";
    const percent = Number(data.globalMarkupPercent ?? 5);
    const fixed = Number(data.globalMarkupFixed ?? 2000);

    if (!Number.isFinite(percent) || percent < 0 || percent > 500) {
      throw new AdminInputError("Persentase margin tidak valid (0–500%).");
    }
    if (!Number.isFinite(fixed) || fixed < 0) {
      throw new AdminInputError("Margin tetap tidak boleh negatif.");
    }

    const payload = {
      globalMarkupType: markupType,
      globalMarkupPercent: percent,
      globalMarkupFixed: Math.round(fixed),
      gameValidatorUrl: String(data.gameValidatorUrl ?? "").trim(),
    };

    await prisma.siteSettings.upsert({
      where: { id: "main" },
      update: payload,
      create: { id: "main", ...payload },
    });

    revalidatePath("/admin/settings");
    revalidatePath("/admin/settings/prices");
    revalidatePath("/admin/products");
    revalidatePath("/topup");
    revalidatePath("/");
    return "Pengaturan harga berhasil disimpan.";
  });
}

export async function applyPricingTarget(
  mode: "all" | "brand" | "sku",
  target?: string
): Promise<ActionResult> {
  return runAdminAction("PriceActions", async () => {
    const settings = await prisma.siteSettings.findUnique({
      where: { id: "main" },
      select: { globalMarkupType: true, globalMarkupPercent: true, globalMarkupFixed: true },
    });

    if (!settings) {
      throw new AdminInputError("Pengaturan harga belum dikonfigurasi. Simpan dulu sebelum menerapkan.");
    }

    const whereClause =
      mode === "brand" && target
        ? { brand: target }
        : mode === "sku" && target
          ? { sku: target }
          : {};

    const products = await prisma.topupProduct.findMany({
      where: whereClause,
      select: { id: true, originalPrice: true },
    });

    if (products.length === 0) {
      throw new AdminInputError("Tidak ada produk ditemukan untuk target ini.");
    }

    const CHUNK = 200;
    let updated = 0;
    for (let i = 0; i < products.length; i += CHUNK) {
      const chunk = products.slice(i, i + CHUNK);
      const updates = chunk.map((p) =>
        prisma.topupProduct
          .update({
            where: { id: p.id },
            data: { price: calculateDynamicPrice(p.originalPrice, settings) },
          })
          .catch((e) => console.warn(`Failed to update price for product ${p.id}:`, e.message))
      );
      await Promise.all(updates);
      updated += chunk.length;
    }

    revalidatePath("/admin/products");
    revalidatePath("/topup");
    revalidatePath("/");

    const label =
      mode === "brand" ? `game "${target}"` : mode === "sku" ? `SKU "${target}"` : "semua produk";

    return `Berhasil terapkan harga ke ${updated} produk (${label}).`;
  });
}

export async function searchProducts(
  query: string
): Promise<{ sku: string; name: string; brand: string; price: number; originalPrice: number }[]> {
  if (!query || query.trim().length < 2) return [];
  const q = query.trim();
  try {
    await verifyAdmin();
    return await prisma.topupProduct.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { sku: { contains: q, mode: "insensitive" } },
          { brand: { contains: q, mode: "insensitive" } },
        ],
        isActive: true,
      },
      select: { sku: true, name: true, brand: true, price: true, originalPrice: true },
      take: 10,
    });
  } catch (err) {
    console.error("[PriceActions] searchProducts error:", err);
    return [];
  }
}
