/**
 * @file src/lib/vouchers.ts
 * @description Pure server-side voucher validation for both Top-Up and Shop checkouts.
 */
import prisma from "@/lib/prisma";

export type VoucherScope = "TOPUP" | "SHOP";

export type VoucherValidationResult =
  | { success: true; discount: number; voucherId: string }
  | { success: false; message: string };

/** Validates a promo voucher against scope, expiry, quota, and minimum purchase. */
export async function validateVoucher(
  code: string,
  amount: number,
  scope: VoucherScope = "TOPUP"
): Promise<VoucherValidationResult> {
  try {
    if (!code || !code.trim()) return { success: false, message: "Kode kosong." };

    const cleanCode = code.trim().toUpperCase();
    const voucher = await prisma.voucher.findFirst({
      where: { code: cleanCode, isActive: true },
    });

    if (!voucher) {
      return { success: false, message: "Kode voucher tidak valid atau sudah nonaktif." };
    }

    const vScope = voucher.scope || "TOPUP";
    if (vScope !== "ALL" && vScope !== scope) {
      return {
        success: false,
        message: scope === "SHOP" ? "Voucher ini khusus untuk Top Up." : "Voucher ini khusus untuk Toko Minecraft.",
      };
    }

    if (voucher.expiryDate && new Date(voucher.expiryDate).getTime() < Date.now()) {
      return { success: false, message: "Kode voucher sudah kadaluarsa." };
    }

    if (voucher.usageLimit !== -1 && voucher.usedCount >= voucher.usageLimit) {
      return { success: false, message: "Kuota voucher sudah habis." };
    }

    if (amount < voucher.minPurchase) {
      return {
        success: false,
        message: `Minimal pembelian Rp ${voucher.minPurchase.toLocaleString("id-ID")} untuk voucher ini.`,
      };
    }

    let discount = 0;
    if (voucher.discountType === "PERCENT") {
      discount = (amount * voucher.discountValue) / 100;
      if (voucher.maxDiscount && voucher.maxDiscount > 0) {
        discount = Math.min(discount, voucher.maxDiscount);
      }
    } else {
      discount = voucher.discountValue;
    }

    discount = Math.max(0, Math.floor(Math.min(discount, amount)));
    return { success: true, discount, voucherId: voucher.id };
  } catch (error) {
    console.error("[Voucher] Validate error:", error);
    return { success: false, message: "Terjadi kesalahan sistem saat validasi." };
  }
}
