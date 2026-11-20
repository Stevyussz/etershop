/**
 * @file src/app/admin/games/actions.ts
 * @description Server Actions for managing Game Branding (GameConfig model).
 */

"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { verifyAdmin } from "@/lib/auth";
import { runAdminAction, AdminInputError, type ActionResult } from "@/lib/adminAction";

export interface BrandConfigItem {
  id: string;
  brand: string;
  title: string | null;
  imageUrl: string | null;
  category: string | null;
  isPopular: boolean;
}

export interface BrandWithConfig {
  brand: string;
  config: BrandConfigItem | null;
}

export async function getGameBrandsWithConfigs(): Promise<BrandWithConfig[]> {
  try {
    await verifyAdmin();
    const [brands, configs] = await Promise.all([
      prisma.topupProduct.findMany({
        select: { brand: true },
        distinct: ["brand"],
        orderBy: { brand: "asc" },
      }),
      prisma.gameConfig.findMany({
        select: { id: true, brand: true, title: true, imageUrl: true, category: true, isPopular: true },
      }),
    ]);

    return brands.map((b) => ({
      brand: b.brand,
      config: configs.find((c) => c.brand === b.brand) ?? null,
    }));
  } catch (error) {
    console.error("[AdminGames] Failed to fetch brands:", error);
    return [];
  }
}

export async function upsertGameConfig(data: {
  brand: string;
  title?: string;
  imageUrl?: string;
  category?: string;
  isPopular?: boolean;
}): Promise<ActionResult> {
  return runAdminAction("AdminGames", async () => {
    const brand = data.brand.trim();
    if (!brand) throw new AdminInputError("Brand wajib diisi.");

    const imageUrl = (data.imageUrl ?? "").trim();
    if (imageUrl && !/^(\/|https?:\/\/)/.test(imageUrl)) {
      throw new AdminInputError("URL gambar harus diawali / atau https://");
    }

    const payload = {
      title: (data.title ?? "").trim() || null,
      imageUrl: imageUrl || null,
      category: (data.category ?? "").trim() || "Games",
      isPopular: Boolean(data.isPopular),
    };

    await prisma.gameConfig.upsert({
      where: { brand },
      update: payload,
      create: { brand, ...payload },
    });

    revalidatePath("/admin/games");
    revalidatePath("/topup");
    revalidatePath("/");
    return `Branding ${brand} berhasil diperbarui.`;
  });
}
