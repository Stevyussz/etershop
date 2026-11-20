/**
 * @file src/lib/midtrans-refund.ts
 * @description Auto-Refund helper for failed Digiflazz topup transactions.
 *
 * SAFETY DESIGN:
 * - Layer 1 (Atomic DB Lock): `updateMany` checks `refundStatus` is unset/null before setting `PENDING_REFUND`.
 *   If another caller claimed it first (`count === 0`), we bail out immediately.
 * - Layer 2 (Midtrans Idempotency): Always passes `refund_key: "refund-{orderId}"`.
 */

import prisma from "@/lib/prisma";
import { midtransBaseUrl, midtransAuthHeader } from "@/lib/midtrans";
import { appBaseUrl } from "@/lib/site";
import { notifyAdmin, escapeHtml } from "@/lib/telegram";
import { formatRupiah } from "@/lib/utils";

type RefundResult = {
  status: "REFUNDED" | "REFUND_FAILED" | "SKIPPED" | "ALREADY_PROCESSED";
  message: string;
};

interface MidtransRefundResponse {
  status_code?: string;
  transaction_status?: string;
  refund_chargeback_id?: string;
  status_message?: string;
  error_messages?: string[];
}

const UNSET_REFUND_FILTER = {
  OR: [{ refundStatus: null }, { refundStatus: { isSet: false } }],
};

export async function triggerAutoRefund(
  orderId: string,
  amountToRefund: number
): Promise<RefundResult> {
  const logPrefix = `[AutoRefund] Order ${orderId}`;

  try {
    const transaction = await prisma.topupTransaction.findUnique({
      where: { orderId },
      select: {
        refundStatus: true,
        snapToken: true,
        status: true,
      },
    });

    if (!transaction) {
      console.error(`${logPrefix} Transaction not found in DB.`);
      return { status: "REFUND_FAILED", message: "Transaction not found." };
    }

    if (transaction.refundStatus !== null && transaction.refundStatus !== undefined) {
      console.log(`${logPrefix} Already processed (refundStatus: ${transaction.refundStatus}). Skipping.`);
      return { status: "ALREADY_PROCESSED", message: `Already: ${transaction.refundStatus}` };
    }

    // POS/manual orders have no snapToken — never refund via Midtrans
    if (!transaction.snapToken) {
      await prisma.topupTransaction.updateMany({
        where: { orderId, ...UNSET_REFUND_FILTER },
        data: {
          refundStatus: "SKIPPED",
          refundNote: "Order tidak melalui Midtrans (POS/manual), refund dilakukan manual oleh admin.",
        },
      });
      return { status: "SKIPPED", message: "POS order — no Midtrans refund needed." };
    }

    // Layer 1: Atomic DB lock — only the first caller wins the transition from null/unset -> PENDING_REFUND
    const lock = await prisma.topupTransaction.updateMany({
      where: { orderId, ...UNSET_REFUND_FILTER },
      data: {
        refundStatus: "PENDING_REFUND",
        refundNote: "Auto-refund sedang diproses...",
      },
    });

    if (lock.count === 0) {
      console.log(`${logPrefix} Refund lock already claimed by concurrent handler. Skipping.`);
      return { status: "ALREADY_PROCESSED", message: "Refund already claimed." };
    }
    console.log(`${logPrefix} 🔒 DB locked. Proceeding to Midtrans Refund API...`);

    // Layer 2: Midtrans Refund API
    const refundKey = `refund-${orderId}`;
    const refundRes = await fetch(`${midtransBaseUrl()}/${encodeURIComponent(orderId)}/refund`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: midtransAuthHeader(),
      },
      body: JSON.stringify({
        refund_key: refundKey,
        amount: Math.round(amountToRefund),
        reason: `Topup gagal untuk pesanan ${orderId}. Dana dikembalikan otomatis oleh sistem EterShop.`,
      }),
      signal: AbortSignal.timeout(15000),
    });

    const refundData = (await refundRes.json().catch(() => ({}))) as MidtransRefundResponse;
    console.log(`${logPrefix} Midtrans Refund API response:`, JSON.stringify(refundData));

    if (
      refundRes.ok &&
      (refundData.status_code === "200" ||
        refundData.transaction_status === "refund" ||
        refundData.transaction_status === "partial_refund")
    ) {
      await prisma.topupTransaction.update({
        where: { orderId },
        data: {
          refundStatus: "REFUNDED",
          refundedAt: new Date(),
          refundNote: `Refund berhasil. Midtrans Ref: ${refundData.refund_chargeback_id || refundKey}. Jumlah: Rp ${amountToRefund.toLocaleString("id-ID")}.`,
        },
      });
      console.log(`${logPrefix} ✅ Refund BERHASIL! Amount: Rp ${amountToRefund.toLocaleString("id-ID")}`);
      await notifyAdmin(
        [
          `💸 <b>Auto-Refund Berhasil</b> · <code>${escapeHtml(orderId)}</code>`,
          `Nominal dikembalikan: <b>${formatRupiah(amountToRefund)}</b>`,
        ],
        { text: "🌐 Log Top-Up", url: `${appBaseUrl()}/admin/transactions` }
      );
      return { status: "REFUNDED", message: `Refund Rp ${amountToRefund.toLocaleString("id-ID")} berhasil.` };
    }

    const errorCode = refundData.status_code || refundData.error_messages?.[0];
    const isNotEligible = ["412", "406"].includes(String(errorCode));
    const finalStatus = isNotEligible ? "SKIPPED" : "REFUND_FAILED";
    const note = isNotEligible
      ? `Metode pembayaran tidak mendukung auto-refund (VA/Transfer Bank). Proses manual via dashboard Midtrans. Error: ${errorCode}`
      : `Midtrans refund API gagal. Code: ${errorCode} — ${JSON.stringify(refundData.error_messages || refundData.status_message)}. Tindak lanjut manual diperlukan.`;

    await prisma.topupTransaction.update({
      where: { orderId },
      data: { refundStatus: finalStatus, refundNote: note },
    });

    console.warn(`${logPrefix} ⚠️ Refund ${finalStatus}. Reason: ${note}`);
    if (finalStatus === "REFUND_FAILED") {
      await notifyAdmin(
        [
          `⚠️ <b>Auto-Refund Gagal</b> · <code>${escapeHtml(orderId)}</code>`,
          `Nominal: ${formatRupiah(amountToRefund)}`,
          `${escapeHtml(note.slice(0, 300))}`,
          "<i>Perlu proses manual lewat dashboard Midtrans.</i>",
        ],
        { text: "🌐 Log Top-Up", url: `${appBaseUrl()}/admin/transactions` }
      );
    }
    return { status: finalStatus, message: note };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const errorMsg = `Unexpected error during refund: ${message}`;
    console.error(`${logPrefix} ❌ ${errorMsg}`);
    try {
      await prisma.topupTransaction.update({
        where: { orderId },
        data: { refundStatus: "REFUND_FAILED", refundNote: errorMsg },
      });
    } catch (dbErr) {
      console.error(`${logPrefix} Failed to update refundStatus after error:`, dbErr);
    }
    await notifyAdmin(
      [
        `⚠️ <b>Auto-Refund Error</b> · <code>${escapeHtml(orderId)}</code>`,
        `Nominal: ${formatRupiah(amountToRefund)}`,
        escapeHtml(errorMsg.slice(0, 300)),
      ],
      { text: "🌐 Log Top-Up", url: `${appBaseUrl()}/admin/transactions` }
    );
    return { status: "REFUND_FAILED", message: errorMsg };
  }
}
