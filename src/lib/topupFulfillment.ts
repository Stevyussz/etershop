/**
 * @file src/lib/topupFulfillment.ts
 * @description Single source of truth for atomic, idempotent top-up fulfillment & Digiflazz resolution.
 * Shared across midtrans-webhook, digiflazz-webhook, check-payment-status, and admin rescue.
 */
import prisma from "@/lib/prisma";
import { executeDigiflazzTopup } from "@/lib/digiflazz";
import { recordDigiflazzBalance } from "@/lib/topupBalanceLock";
import { notifyTopupFailureAlert } from "@/lib/telegram";

export interface FulfillmentOutcome {
  claimed: boolean;
  status: string;
  note: string | null;
  shouldRefund: boolean;
  price: number;
}

export interface ResolutionOutcome {
  resolved: boolean;
  status: string;
  note: string | null;
  shouldRefund: boolean;
  price: number;
}

async function incrementVoucherSafe(voucherId: string | null | undefined, orderId: string) {
  if (!voucherId) return;
  try {
    await prisma.voucher.update({
      where: { id: voucherId },
      data: { usedCount: { increment: 1 } },
    });
  } catch (err) {
    console.error(`[TopupFulfillment] Failed to increment voucher ${voucherId} for ${orderId}:`, err);
  }
}

/**
 * Atomically transitions `PENDING -> PAID` and dispatches Digiflazz fulfillment once.
 * Concurrent callers that lose the `PENDING -> PAID` race immediately return without re-calling Digiflazz.
 */
export async function fulfillPaidTopup(orderId: string): Promise<FulfillmentOutcome> {
  const claimed = await prisma.topupTransaction.updateMany({
    where: { orderId, status: "PENDING" },
    data: { status: "PAID" },
  });

  if (claimed.count === 0) {
    const latest = await prisma.topupTransaction.findUnique({
      where: { orderId },
      select: { status: true, digiflazzNote: true, price: true },
    });
    return {
      claimed: false,
      status: latest?.status ?? "UNKNOWN",
      note: latest?.digiflazzNote ?? null,
      shouldRefund: false,
      price: latest?.price ?? 0,
    };
  }

  const tx = await prisma.topupTransaction.findUnique({
    where: { orderId },
    select: {
      orderId: true,
      sku: true,
      productName: true,
      gameId: true,
      zoneId: true,
      price: true,
      voucherId: true,
    },
  });

  if (!tx) {
    return { claimed: false, status: "UNKNOWN", note: null, shouldRefund: false, price: 0 };
  }

  const customerNo = tx.zoneId ? `${tx.gameId}${tx.zoneId}` : tx.gameId;
  let finalStatus: "SUCCESS" | "FAILED" | "PAID" = "FAILED";
  let digiflazzNote = "No response from Digiflazz";

  try {
    const result = await executeDigiflazzTopup(tx.sku, customerNo, tx.orderId);
    const resultData = result?.data;
    const digiStatus = resultData?.status;

    if (typeof resultData?.buyer_last_saldo === "number") {
      await recordDigiflazzBalance(resultData.buyer_last_saldo);
    }

    if (digiStatus === "Sukses") {
      finalStatus = "SUCCESS";
      digiflazzNote = resultData?.sn
        ? `SN: ${resultData.sn}`
        : resultData?.message || "Topup berhasil";
    } else if (digiStatus === "Pending") {
      finalStatus = "PAID";
      digiflazzNote = resultData?.message || "Sedang diproses oleh Digiflazz";
    } else {
      finalStatus = "FAILED";
      digiflazzNote = resultData?.message || `Topup gagal (status: ${digiStatus})`;
    }
  } catch (err: unknown) {
    finalStatus = "FAILED";
    const msg = err instanceof Error ? err.message : String(err);
    digiflazzNote = `Digiflazz unreachable after retries: ${msg}`;
    console.error(`[TopupFulfillment] Order ${orderId} Digiflazz error:`, msg);
  }

  // Conditional update ensures a fast async Digiflazz webhook is never overwritten
  const updated = await prisma.topupTransaction.updateMany({
    where: { orderId, status: "PAID" },
    data: { status: finalStatus, digiflazzNote },
  });

  if (updated.count === 0) {
    const latest = await prisma.topupTransaction.findUnique({
      where: { orderId },
      select: { status: true, digiflazzNote: true },
    });
    return {
      claimed: true,
      status: latest?.status ?? finalStatus,
      note: latest?.digiflazzNote ?? digiflazzNote,
      shouldRefund: false,
      price: tx.price,
    };
  }

  if (finalStatus === "SUCCESS") {
    await incrementVoucherSafe(tx.voucherId, orderId);
  } else if (finalStatus === "FAILED") {
    await notifyTopupFailureAlert({
      orderId: tx.orderId,
      productName: tx.productName,
      gameId: tx.gameId,
      zoneId: tx.zoneId,
      price: tx.price,
      note: digiflazzNote,
      refundInfo: "Auto-refund dijadwalkan",
    }).catch(() => {});
  }

  return {
    claimed: true,
    status: finalStatus,
    note: digiflazzNote,
    shouldRefund: finalStatus === "FAILED",
    price: tx.price,
  };
}

/**
 * Resolves a transaction waiting in `PAID` status based on a Digiflazz callback or status poll.
 */
export async function resolvePendingDigiflazzTopup(
  orderId: string,
  digi: { status?: string; sn?: string; message?: string; buyer_last_saldo?: number },
  sourceLabel?: string
): Promise<ResolutionOutcome> {
  if (typeof digi.buyer_last_saldo === "number") {
    await recordDigiflazzBalance(digi.buyer_last_saldo);
  }

  const tx = await prisma.topupTransaction.findUnique({
    where: { orderId },
    select: {
      status: true,
      voucherId: true,
      price: true,
      digiflazzNote: true,
      productName: true,
      gameId: true,
      zoneId: true,
    },
  });

  if (!tx) {
    return { resolved: false, status: "UNKNOWN", note: null, shouldRefund: false, price: 0 };
  }

  if (tx.status === "SUCCESS" || tx.status === "FAILED") {
    return { resolved: false, status: tx.status, note: tx.digiflazzNote, shouldRefund: false, price: tx.price };
  }

  const suffix = sourceLabel ? ` (${sourceLabel})` : "";

  if (digi.status === "Sukses") {
    const note = digi.sn ? `SN: ${digi.sn}` : digi.message || `Topup berhasil${suffix}`;
    const res = await prisma.topupTransaction.updateMany({
      where: { orderId, status: "PAID" },
      data: { status: "SUCCESS", digiflazzNote: note },
    });
    if (res.count === 1) {
      await incrementVoucherSafe(tx.voucherId, orderId);
    }
    return { resolved: res.count === 1, status: "SUCCESS", note, shouldRefund: false, price: tx.price };
  }

  if (digi.status === "Gagal") {
    const note = digi.message || `Topup gagal${suffix}`;
    const res = await prisma.topupTransaction.updateMany({
      where: { orderId, status: "PAID" },
      data: { status: "FAILED", digiflazzNote: note },
    });
    if (res.count === 1) {
      await notifyTopupFailureAlert({
        orderId,
        productName: tx.productName,
        gameId: tx.gameId,
        zoneId: tx.zoneId,
        price: tx.price,
        note,
        refundInfo: "Auto-refund dijadwalkan",
      }).catch(() => {});
    }
    return { resolved: res.count === 1, status: "FAILED", note, shouldRefund: res.count === 1, price: tx.price };
  }

  // Still Pending at Digiflazz: refresh note & updatedAt so throttle/rescue windows reset cleanly
  const note = digi.message || tx.digiflazzNote || "Masih diproses Digiflazz";
  await prisma.topupTransaction.updateMany({
    where: { orderId, status: "PAID" },
    data: { digiflazzNote: note },
  });
  return { resolved: false, status: "PAID", note, shouldRefund: false, price: tx.price };
}
