/**
 * @file src/app/api/midtrans-webhook/route.ts
 * @description Webhook handler for Midtrans payment status notifications (Shop + Top-Up).
 */

import { NextRequest, NextResponse, after } from "next/server";
import crypto from "crypto";
import { midtransServerKey } from "@/lib/midtransConfig";
import { timingSafeEqual } from "@/lib/session";
import prisma from "@/lib/prisma";
import { triggerAutoRefund } from "@/lib/midtrans-refund";
import { fulfillPaidTopup } from "@/lib/topupFulfillment";
import { handleShopNotification } from "@/lib/shopOrders";

export async function GET() {
  return NextResponse.json(
    {
      status: "Active",
      message: "EterShop Midtrans Webhook is alive. Listening for POST payment notifications.",
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  let orderId = "UNKNOWN";

  try {
    const payload = (await req.json()) as {
      order_id?: string;
      status_code?: string;
      gross_amount?: string;
      signature_key?: string;
      transaction_status?: string;
    };

    const { order_id, status_code, gross_amount, signature_key, transaction_status } = payload;
    orderId = order_id ?? "UNKNOWN";

    const serverKey = midtransServerKey();
    const expectedSignature = crypto
      .createHash("sha512")
      .update(`${order_id ?? ""}${status_code ?? ""}${gross_amount ?? ""}${serverKey}`)
      .digest("hex");

    if (typeof signature_key !== "string" || !timingSafeEqual(signature_key, expectedSignature)) {
      console.warn(`[Webhook] ⚠️ INVALID SIGNATURE for order ${orderId} — possible spoofing.`);
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }

    if (typeof order_id !== "string" || !transaction_status) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    // Shop orders (ETR-...) use their own idempotent flow
    if (order_id.startsWith("ETR-")) {
      const result = await handleShopNotification(order_id, transaction_status, parseFloat(gross_amount ?? "0"));
      if (!result.ok && result.reason === "amount_mismatch") {
        return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
      }
      if (!result.ok && result.reason === "not_found") {
        return NextResponse.json({ error: "Payment not found" }, { status: 404 });
      }
      return NextResponse.json({ message: "Shop notification processed", result: result.reason }, { status: 200 });
    }

    const transaction = await prisma.topupTransaction.findUnique({
      where: { orderId: order_id },
      select: { status: true, price: true },
    });

    if (!transaction) {
      console.warn(`[Webhook] Unknown orderId: ${orderId}`);
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    if (transaction.status === "SUCCESS" || transaction.status === "FAILED" || transaction.status === "PAID") {
      console.log(`[Webhook] Order ${orderId} already claimed/resolved (${transaction.status}). Skipping.`);
      return NextResponse.json({ message: "Already processed" }, { status: 200 });
    }

    if (transaction_status === "settlement" || transaction_status === "capture") {
      const paidAmount = parseFloat(gross_amount ?? "0");
      if (paidAmount < transaction.price) {
        console.warn(`[Webhook] 🚨 AMOUNT MISMATCH for order ${orderId}. Paid: ${paidAmount}, Expected: ${transaction.price}.`);
        return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
      }

      const outcome = await fulfillPaidTopup(order_id);
      if (outcome.shouldRefund) {
        console.log(`[Webhook] 💸 Scheduling auto-refund for failed order ${orderId}. Amount: Rp ${outcome.price}`);
        after(() =>
          triggerAutoRefund(orderId, outcome.price).catch((err) =>
            console.error(`[Webhook] Auto-refund error for ${orderId}:`, err)
          )
        );
      }

      console.log(`[Webhook] ✅ Fulfillment handled for ${orderId}. Status: ${outcome.status} (claimed=${outcome.claimed}).`);
      return NextResponse.json({ message: `Topup ${outcome.status}` }, { status: 200 });
    }

    if (["cancel", "expire", "deny"].includes(transaction_status)) {
      await prisma.topupTransaction.updateMany({
        where: { orderId: order_id, status: "PENDING" },
        data: {
          status: "FAILED",
          digiflazzNote: `Pembayaran ${transaction_status} oleh Midtrans`,
        },
      });
      console.log(`[Webhook] 🚫 Order ${orderId} payment ${transaction_status} → FAILED.`);
      return NextResponse.json({ message: "Payment canceled" }, { status: 200 });
    }

    return NextResponse.json({ message: "Acknowledged" }, { status: 200 });
  } catch (error) {
    console.error(`[Webhook] 🔥 CRITICAL ERROR for order ${orderId}:`, error);
    return NextResponse.json({ error: "Internal error" }, { status: 200 });
  }
}
