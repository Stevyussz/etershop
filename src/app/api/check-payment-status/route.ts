/**
 * @file src/app/api/check-payment-status/route.ts
 * @description Active payment status checker & self-healing fallback for Midtrans + Digiflazz.
 */

import { NextRequest, NextResponse, after } from "next/server";
import prisma from "@/lib/prisma";
import { getMidtransStatus } from "@/lib/midtrans";
import { checkDigiflazzTransactionStatus } from "@/lib/digiflazz";
import { fulfillPaidTopup, resolvePendingDigiflazzTopup } from "@/lib/topupFulfillment";
import { triggerAutoRefund } from "@/lib/midtrans-refund";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const orderId = req.nextUrl.searchParams.get("order_id");

  if (!orderId) {
    return NextResponse.json({ error: "Missing order_id" }, { status: 400 });
  }

  try {
    const transaction = await prisma.topupTransaction.findUnique({
      where: { orderId },
      select: {
        orderId: true,
        status: true,
        sku: true,
        gameId: true,
        zoneId: true,
        price: true,
        digiflazzNote: true,
        updatedAt: true,
      },
    });

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    if (transaction.status === "SUCCESS" || transaction.status === "FAILED") {
      return NextResponse.json({ status: transaction.status, note: transaction.digiflazzNote });
    }

    // Step 2.5: Digiflazz Self-Healing for orders stuck in PAID > 15s
    if (transaction.status === "PAID") {
      const timeSinceUpdate = Date.now() - new Date(transaction.updatedAt).getTime();

      if (timeSinceUpdate > 15000) {
        const throttleWindow = Math.floor(Date.now() / 1000) % 15;
        if (throttleWindow <= 4) {
          try {
            const customerNo = transaction.zoneId
              ? `${transaction.gameId}${transaction.zoneId}`
              : transaction.gameId;
            const digiRes = await checkDigiflazzTransactionStatus(orderId, transaction.sku, customerNo);
            const outcome = await resolvePendingDigiflazzTopup(orderId, digiRes?.data ?? {}, "Self-Heal");

            if (outcome.shouldRefund) {
              after(() =>
                triggerAutoRefund(orderId, outcome.price).catch((err) =>
                  console.error(`[CheckPaymentStatus] Auto-refund error for ${orderId}:`, err)
                )
              );
            }

            if (outcome.status === "SUCCESS" || outcome.status === "FAILED") {
              return NextResponse.json({
                status: outcome.status,
                note: outcome.note,
                digiflazzSelfHealed: outcome.resolved,
              });
            }
          } catch (digiErr: unknown) {
            const msg = digiErr instanceof Error ? digiErr.message : String(digiErr);
            console.warn(`[CheckPaymentStatus] Failed to query Digiflazz status for ${orderId}:`, msg);
          }
        }
      }

      return NextResponse.json({ status: transaction.status, note: transaction.digiflazzNote });
    }

    // Step 3: Still PENDING — query Midtrans directly
    const mt = await getMidtransStatus(orderId);

    // Step 4: Self-healing if Midtrans reports paid while DB is still PENDING
    if (
      mt &&
      (mt.status === "settlement" || mt.status === "capture") &&
      mt.grossAmount >= transaction.price
    ) {
      console.log(`[CheckPaymentStatus] 🔧 Self-healing: Midtrans confirmed ${orderId}. Running fulfillment...`);
      const outcome = await fulfillPaidTopup(orderId);

      if (outcome.shouldRefund) {
        after(() =>
          triggerAutoRefund(orderId, outcome.price).catch((err) =>
            console.error(`[CheckPaymentStatus] Auto-refund error for ${orderId}:`, err)
          )
        );
      }

      return NextResponse.json({
        status: outcome.status,
        note: outcome.note,
        selfHealed: outcome.claimed,
      });
    }

    // Step 5: Return latest DB status
    const refreshed = await prisma.topupTransaction.findUnique({
      where: { orderId },
      select: { status: true, digiflazzNote: true },
    });

    return NextResponse.json({
      status: refreshed?.status ?? transaction.status,
      note: refreshed?.digiflazzNote ?? null,
      midtransStatus: mt?.status ?? "unknown",
    });
  } catch (error) {
    console.error(`[CheckPaymentStatus] Error for order ${orderId}:`, error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
