/**
 * POST /api/shop/orders/[code]/pay: creates (or reuses) a QRIS payment for an order.
 * Body: { t: accessToken, kind: "FULL" | "DP" | "SETTLEMENT" }
 */
import { NextRequest, NextResponse } from "next/server";
import { setupErrorMessage } from "@/lib/midtrans";
import prisma from "@/lib/prisma";
import { createOrderPayment, OrderError } from "@/lib/shopOrders";
import { timingSafeEqual } from "@/lib/session";

export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const { t, kind } = await req.json();
    const order = await prisma.shopOrder.findUnique({ where: { code } });
    if (!order || typeof t !== "string" || !timingSafeEqual(t, order.accessToken)) {
      return NextResponse.json({ error: "Link pesanan tidak valid." }, { status: 404 });
    }
    if (!["FULL", "DP", "SETTLEMENT"].includes(kind)) throw new OrderError("Jenis pembayaran tidak valid.");
    if (kind === "DP" && order.paymentPlan !== "DP" && order.paymentPlan !== "CONSULT") throw new OrderError("Pesanan ini tidak memakai DP.");

    const payment = await createOrderPayment(order.id, kind);
    return NextResponse.json({
      paymentId: payment.midtransOrderId,
      qrString: payment.qrString,
      snapUrl: payment.snapUrl,
      expiredAt: payment.expiredAt?.toISOString(),
      amount: payment.amount,
      kind: payment.kind,
    });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 });
    const raw = e instanceof Error ? e.message : "";
    const msg = (await setupErrorMessage(raw)) ?? (raw.startsWith("Gagal membuat QRIS") ? raw : "Gagal membuat QRIS. Coba lagi.");
    console.error("[ShopPay] create failed:", e);
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
