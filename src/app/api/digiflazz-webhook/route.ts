/**
 * @file src/app/api/digiflazz-webhook/route.ts
 * @description Webhook handler for asynchronous Digiflazz topup status updates.
 */

import { NextRequest, NextResponse, after } from "next/server";
import crypto from "crypto";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { triggerAutoRefund } from "@/lib/midtrans-refund";
import { resolvePendingDigiflazzTopup } from "@/lib/topupFulfillment";

interface DigiflazzCallbackPayload {
  ref_id?: string;
  status?: string;
  sn?: string;
  message?: string;
  buyer_last_saldo?: number;
}

export async function GET() {
  return NextResponse.json(
    {
      status: "Active",
      message: "EterShop Digiflazz Webhook is alive and well. Listening for POST callbacks.",
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  try {
    const rawBodyText = await req.text();
    let rawBody: { data?: DigiflazzCallbackPayload } & DigiflazzCallbackPayload;
    try {
      rawBody = JSON.parse(rawBodyText) as { data?: DigiflazzCallbackPayload } & DigiflazzCallbackPayload;
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const headersList = req.headers;
    const eventType = headersList.get("x-digiflazz-event");
    if (eventType !== "update" && eventType !== "create") {
      return NextResponse.json({ message: "Ignored event" }, { status: 200 });
    }

    const webhookSecret = process.env.DIGIFLAZZ_WEBHOOK_SECRET;
    const headerSignature = headersList.get("x-hub-signature");

    if (webhookSecret && headerSignature) {
      const expectedHmac = crypto.createHmac("sha1", webhookSecret).update(rawBodyText).digest("hex");
      const expectedHeader = `sha1=${expectedHmac}`;

      if (!timingSafeEqual(headerSignature, expectedHeader)) {
        console.warn("[DigiflazzWebhook] ⚠️ INVALID HMAC SIGNATURE for webhook.");
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
      }
    } else {
      console.warn("[DigiflazzWebhook] DIGIFLAZZ_WEBHOOK_SECRET is not set! Using active-verification fallback.");
    }

    const payload = rawBody.data || rawBody;
    if (!payload?.ref_id || !payload?.status) {
      return NextResponse.json({ message: "Ping or Invalid format" }, { status: 200 });
    }

    const orderId = payload.ref_id;
    const transaction = await prisma.topupTransaction.findUnique({
      where: { orderId },
      select: { status: true, sku: true, gameId: true, zoneId: true },
    });

    if (!transaction) {
      console.warn(`[DigiflazzWebhook] Unknown orderId: ${orderId}`);
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    if (transaction.status === "SUCCESS" || transaction.status === "FAILED") {
      return NextResponse.json({ message: "Already resolved" }, { status: 200 });
    }

    let verifiedStatus = payload.status;
    let verifiedSn = payload.sn;
    let verifiedMessage = payload.message;
    let verifiedSaldo = payload.buyer_last_saldo;

    if (!webhookSecret || !headerSignature) {
      try {
        const { checkDigiflazzTransactionStatus } = await import("@/lib/digiflazz");
        const customerNo = transaction.zoneId ? `${transaction.gameId}${transaction.zoneId}` : transaction.gameId;
        const digiRes = await checkDigiflazzTransactionStatus(orderId, transaction.sku, customerNo);

        verifiedStatus = digiRes?.data?.status || "Pending";
        verifiedSn = digiRes?.data?.sn;
        verifiedMessage = digiRes?.data?.message;
        if (typeof digiRes?.data?.buyer_last_saldo === "number") {
          verifiedSaldo = digiRes.data.buyer_last_saldo;
        }

        if (verifiedStatus !== "Sukses" && verifiedStatus !== "Gagal") {
          return NextResponse.json({ error: "Verification mismatch" }, { status: 400 });
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("[DigiflazzWebhook] ❌ Active verification error:", msg);
        return NextResponse.json({ error: "Verification service unavailable" }, { status: 200 });
      }
    }

    const outcome = await resolvePendingDigiflazzTopup(
      orderId,
      { status: verifiedStatus, sn: verifiedSn, message: verifiedMessage, buyer_last_saldo: verifiedSaldo },
      "Callback"
    );

    if (outcome.shouldRefund) {
      console.log(`[DigiflazzWebhook] 💸 Scheduling auto-refund for async-failed order ${orderId}.`);
      after(() =>
        triggerAutoRefund(orderId, outcome.price).catch((err) =>
          console.error(`[DigiflazzWebhook] Auto-refund error for ${orderId}:`, err)
        )
      );
    }

    return NextResponse.json({ message: `Transaction updated to ${outcome.status}` }, { status: 200 });
  } catch (error) {
    console.error("[DigiflazzWebhook] 🔥 CRITICAL ERROR:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 200 });
  }
}
