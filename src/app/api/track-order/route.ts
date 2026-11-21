/**
 * @file src/app/api/track-order/route.ts
 * @description Public API endpoint for customers to track Top-Up (`TRX-`/`POS-`) and Shop (`ETR-`) orders safely.
 * Returns only non-sensitive public status fields; never exposes `accessToken`, `snapToken`, `cost`, or buyer PII.
 */

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { clientIp, createRateLimiter } from "@/lib/rateLimit";
import { parseItems } from "@/lib/shopOrders";

const trackLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });
const SHOP_CODE_RE = /^ETR-[A-Z0-9]{6}$/;
const TICKET_CODE_RE = /^TKT-[A-Z0-9]{6}$/;

export async function GET(req: NextRequest) {
  const ip = clientIp(req);
  if (!trackLimiter.consume(ip)) {
    return NextResponse.json(
      { error: "Terlalu banyak pencarian. Tunggu sebentar lalu coba lagi." },
      { status: 429 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const raw = (searchParams.get("code") || searchParams.get("orderId") || "").trim().toUpperCase();

    if (!raw) {
      return NextResponse.json(
        { error: "Masukkan nomor pesanan (contoh: TRX-..., POS-..., atau ETR-...)." },
        { status: 400 }
      );
    }

    if (raw.startsWith("TRX-") || raw.startsWith("POS-")) {
      const transaction = await prisma.topupTransaction.findUnique({
        where: { orderId: raw },
        select: {
          orderId: true,
          gameId: true,
          zoneId: true,
          productName: true,
          price: true,
          status: true,
          digiflazzNote: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!transaction) {
        return NextResponse.json(
          { error: "Pesanan tidak ditemukan. Periksa kembali nomor pesanan kamu." },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, kind: "TOPUP", data: transaction });
    }

    if (SHOP_CODE_RE.test(raw)) {
      const order = await prisma.shopOrder.findUnique({
        where: { code: raw },
        select: {
          code: true,
          status: true,
          paymentPlan: true,
          totalPrice: true,
          paidAmount: true,
          itemsJson: true,
          email: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!order) {
        return NextResponse.json(
          { error: "Pesanan toko tidak ditemukan. Periksa kembali kode ETR- kamu." },
          { status: 404 }
        );
      }

      const items = parseItems(order.itemsJson).map((i) => ({
        title: i.title,
        variant: i.variant,
        qty: i.qty,
      }));

      return NextResponse.json({
        success: true,
        kind: "SHOP",
        data: {
          code: order.code,
          status: order.status,
          paymentPlan: order.paymentPlan,
          totalPrice: order.totalPrice,
          paidAmount: order.paidAmount,
          items,
          hasEmail: Boolean(order.email),
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
        },
      });
    }

    if (TICKET_CODE_RE.test(raw)) {
      const ticket = await prisma.supportTicket.findUnique({
        where: { code: raw },
        select: {
          code: true,
          type: true,
          priority: true,
          status: true,
          subject: true,
          orderCode: true,
          email: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!ticket) {
        return NextResponse.json(
          { error: "Tiket bantuan tidak ditemukan. Periksa kembali kode TKT- kamu." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        kind: "TICKET",
        data: {
          code: ticket.code,
          type: ticket.type,
          priority: ticket.priority,
          status: ticket.status,
          subject: ticket.subject,
          orderCode: ticket.orderCode,
          hasEmail: Boolean(ticket.email),
          createdAt: ticket.createdAt,
          updatedAt: ticket.updatedAt,
        },
      });
    }

    return NextResponse.json(
      { error: "Format kode tidak dikenali. Gunakan TRX-..., POS-..., ETR-..., atau TKT-..." },
      { status: 400 }
    );
  } catch (error) {
    console.error("[TrackOrder] Unexpected error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan sistem saat melacak pesanan." },
      { status: 500 }
    );
  }
}
