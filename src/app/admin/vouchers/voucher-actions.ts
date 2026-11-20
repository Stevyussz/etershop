/**
 * @file src/app/admin/vouchers/voucher-actions.ts
 * @description Strictly admin-only Server Actions for managing promotional vouchers.
 */

"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { verifyAdmin } from "@/lib/auth";
import { runAdminAction, AdminInputError, type ActionResult } from "@/lib/adminAction";

export interface SerializedVoucher {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minPurchase: number;
  maxDiscount: number | null;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
  expiryDate: string | null;
  scope: string;
  createdAt: string;
  updatedAt: string;
}

export interface VoucherInput {
  id?: string;
  code?: string;
  discountType?: string;
  discountValue?: number;
  minPurchase?: number;
  maxDiscount?: number | null;
  usageLimit?: number;
  isActive?: boolean;
  expiryDate?: string | Date | null;
  scope?: string;
}

export async function getVouchers(): Promise<SerializedVoucher[]> {
  try {
    await verifyAdmin();
    const vouchers = await prisma.voucher.findMany({
      orderBy: { createdAt: "desc" },
    });
    return vouchers.map((v) => ({
      id: v.id,
      code: v.code,
      discountType: v.discountType,
      discountValue: v.discountValue,
      minPurchase: v.minPurchase,
      maxDiscount: v.maxDiscount,
      usageLimit: v.usageLimit,
      usedCount: v.usedCount,
      isActive: v.isActive,
      expiryDate: v.expiryDate ? v.expiryDate.toISOString() : null,
      scope: v.scope ?? "TOPUP",
      createdAt: v.createdAt.toISOString(),
      updatedAt: v.updatedAt.toISOString(),
    }));
  } catch (error) {
    console.error("[VoucherActions] Fetch failed:", error);
    return [];
  }
}

export async function upsertVoucher(input: VoucherInput): Promise<ActionResult> {
  return runAdminAction("VoucherActions", async () => {
    const code = (input.code ?? "").trim().toUpperCase().slice(0, 30);
    if (!code) throw new AdminInputError("Kode voucher wajib diisi.");

    const discountType = input.discountType === "PERCENT" ? "PERCENT" : "FIXED";
    const discountValue = Number(input.discountValue);
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      throw new AdminInputError("Nilai potongan harus lebih dari 0.");
    }
    if (discountType === "PERCENT" && discountValue > 100) {
      throw new AdminInputError("Potongan persentase maksimal 100%.");
    }

    const minPurchase = Math.max(0, Number(input.minPurchase) || 0);
    const rawLimit = Number(input.usageLimit);
    const usageLimit = Number.isFinite(rawLimit) ? Math.trunc(rawLimit) : -1;
    if (usageLimit < -1) throw new AdminInputError("Kuota pakai minimal -1 (tidak terbatas).");

    const maxDiscount =
      discountType === "PERCENT" && input.maxDiscount && Number(input.maxDiscount) > 0
        ? Math.floor(Number(input.maxDiscount))
        : null;

    let expiryDate: Date | null = null;
    if (input.expiryDate) {
      const parsed = new Date(input.expiryDate);
      if (!Number.isFinite(parsed.getTime())) throw new AdminInputError("Tanggal kadaluarsa tidak valid.");
      expiryDate = parsed;
    }

    const scope = ["TOPUP", "SHOP", "ALL"].includes(String(input.scope)) ? String(input.scope) : "TOPUP";
    const isActive = input.isActive !== false;

    const payload = {
      code,
      discountType,
      discountValue,
      minPurchase,
      maxDiscount,
      usageLimit,
      scope,
      isActive,
      expiryDate,
    };

    if (input.id) {
      await prisma.voucher.update({ where: { id: input.id }, data: payload });
    } else {
      const existing = await prisma.voucher.findUnique({ where: { code } });
      if (existing) throw new AdminInputError("Kode voucher sudah digunakan!");
      await prisma.voucher.create({ data: payload });
    }

    revalidatePath("/admin/vouchers");
    revalidatePath("/topup");
    return input.id ? "Voucher diperbarui." : "Voucher baru dibuat.";
  });
}

export async function deleteVoucher(id: string): Promise<ActionResult> {
  return runAdminAction("VoucherActions", async () => {
    await prisma.voucher.delete({ where: { id } });
    revalidatePath("/admin/vouchers");
    return "Voucher dihapus.";
  });
}
