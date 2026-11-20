/**
 * GET /api/shop/payments/[pid]?t=token: payment status for the order page QR modal.
 * While pending, it also asks Midtrans directly, so the page updates even if the webhook is slow.
 */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { refreshPaymentFromMidtrans } from "@/lib/shopOrders";
import { timingSafeEqual } from "@/lib/session";
import { createThrottleMap } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const pollThrottle = createThrottleMap(5000);

export async function GET(req: NextRequest, ctx: { params: Promise<{ pid: string }> }) {
  const { pid } = await ctx.params;
  const t = req.nextUrl.searchParams.get("t") || "";
  let payment = await prisma.shopPayment.findUnique({ where: { midtransOrderId: pid }, include: { order: true } });
  if (!payment || !timingSafeEqual(t, payment.order.accessToken)) {
    return NextResponse.json({ error: "Tidak ditemukan" }, { status: 404 });
  }

  if (payment.status === "PENDING" && pollThrottle.shouldRun(pid)) {
    await refreshPaymentFromMidtrans(pid);
    payment = await prisma.shopPayment.findUnique({ where: { midtransOrderId: pid }, include: { order: true } });
  }

  return NextResponse.json(
    { status: payment!.status, orderStatus: payment!.order.status, paidAmount: payment!.order.paidAmount },
    { headers: { "Cache-Control": "no-store" } }
  );
}
