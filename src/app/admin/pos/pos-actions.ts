"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { executeDigiflazzTopup } from "@/lib/digiflazz";
import { recordDigiflazzBalance } from "@/lib/topupBalanceLock";
import { runAdminActionData, AdminInputError, type ActionResult } from "@/lib/adminAction";

export interface PosTransactionSummary {
  id: string;
  orderId: string;
  gameId: string;
  zoneId: string | null;
  productName: string;
  price: number;
  status: string;
  digiflazzNote: string | null;
  createdAt: string;
}

/**
 * Executes a manual cash order via POS bypassing Midtrans.
 * Records the transaction in DB BEFORE hitting Digiflazz so deposit deductions always leave an audit trail.
 */
export async function manualCreatePosOrder(
  sku: string,
  customerNo: string
): Promise<ActionResult<PosTransactionSummary>> {
  return runAdminActionData("POS", async () => {
    const cleanSku = sku.trim();
    const cleanTarget = customerNo.trim();
    if (!cleanSku || !cleanTarget) {
      throw new AdminInputError("SKU Produk dan ID Tujuan wajib diisi.");
    }

    const [product, settings] = await Promise.all([
      prisma.topupProduct.findUnique({ where: { sku: cleanSku } }),
      prisma.siteSettings.findUnique({ where: { id: "main" } }),
    ]);

    if (!product) throw new AdminInputError("Produk tidak ditemukan di database.");
    if (!product.isActive) throw new AdminInputError("Produk sedang dinonaktifkan.");
    if (product.isGangguan) {
      throw new AdminInputError("Server penyedia sedang gangguan. Harap infokan ke pelanggan.");
    }

    let finalPrice = product.price;
    const now = new Date();
    if (
      product.isFlashSale &&
      product.flashSalePrice &&
      settings?.countdownEnd &&
      new Date(settings.countdownEnd) > now
    ) {
      finalPrice = product.flashSalePrice;
    }

    const randomHex = crypto.randomBytes(4).toString("hex").toUpperCase();
    const orderId = `POS-${Date.now()}-${randomHex}`;

    // 1. Persist audit record before contacting Digiflazz
    const pendingTx = await prisma.topupTransaction.create({
      data: {
        orderId,
        gameId: cleanTarget,
        zoneId: null,
        sku: product.sku,
        productName: product.name,
        price: finalPrice,
        cost: product.originalPrice,
        discount: 0,
        status: "PAID",
        digiflazzNote: "Mengirim ke Digiflazz...",
      },
    });

    // 2. Execute Digiflazz top-up
    let derivedStatus: "SUCCESS" | "FAILED" | "PAID" = "FAILED";
    let digiStatusLabel = "Gagal";
    let note = "Gagal terkoneksi ke server Digiflazz.";
    let finalCost = product.originalPrice;

    try {
      const response = await executeDigiflazzTopup(product.sku, cleanTarget, orderId);
      const digiResult = response.data;
      if (typeof digiResult?.buyer_last_saldo === "number") {
        await recordDigiflazzBalance(digiResult.buyer_last_saldo);
      }
      digiStatusLabel = digiResult.status;
      finalCost = digiResult.price || product.originalPrice;

      if (digiResult.status === "Sukses") derivedStatus = "SUCCESS";
      else if (digiResult.status === "Pending") derivedStatus = "PAID";
      else derivedStatus = "FAILED";

      note = digiResult.sn || digiResult.message || "Manual cash order.";
    } catch (apiErr: unknown) {
      const msg = apiErr instanceof Error ? apiErr.message : "Gagal terkoneksi ke server Digiflazz.";
      note = msg;
      await prisma.topupTransaction.update({
        where: { id: pendingTx.id },
        data: { status: "FAILED", digiflazzNote: note },
      });
      throw new AdminInputError(msg);
    }

    const updated = await prisma.topupTransaction.update({
      where: { id: pendingTx.id },
      data: {
        cost: finalCost,
        status: derivedStatus,
        digiflazzNote: note,
      },
    });

    revalidatePath("/admin/transactions");
    revalidatePath("/admin");

    return {
      message: `Transaksi POS dikirim ke Digiflazz. Status: ${digiStatusLabel}`,
      data: {
        id: updated.id,
        orderId: updated.orderId,
        gameId: updated.gameId,
        zoneId: updated.zoneId,
        productName: updated.productName,
        price: updated.price,
        status: updated.status,
        digiflazzNote: updated.digiflazzNote,
        createdAt: updated.createdAt.toISOString(),
      },
    };
  });
}
