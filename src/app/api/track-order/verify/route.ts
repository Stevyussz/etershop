/**
 * @file src/app/api/track-order/verify/route.ts
 * @description Verifies buyer ownership (WhatsApp, or WhatsApp + Email recovery) to unlock private `/pesanan/[code]?t=...` links.
 */

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { clientIp, createRateLimiter } from "@/lib/rateLimit";
import { normalizeWa } from "@/lib/utils";
import { parseItems } from "@/lib/shopOrders";
import { emailOrderRecovery } from "@/lib/shopEmails";
import { emailTicketRecovery } from "@/lib/ticketEmails";
import { emailEnabled, isValidEmail } from "@/lib/email";

const verifyLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 10 });
const SHOP_CODE_RE = /^ETR-[A-Z0-9]{6}$/;
const TICKET_CODE_RE = /^TKT-[A-Z0-9]{6}$/;

function buildLabel(itemsJson: string): string {
  const items = parseItems(itemsJson);
  if (items.length === 0) return "Pertanyaan / Konsultasi";
  if (items.length === 1) return items[0].title;
  return `${items[0].title} (+${items.length - 1} lainnya)`;
}

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (verifyLimiter.isLimited(ip)) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan verifikasi. Tunggu beberapa menit lalu coba lagi." },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      mode?: unknown;
      code?: unknown;
      whatsapp?: unknown;
      email?: unknown;
    };

    const mode = body.mode === "recover" ? "recover" : "code";
    const cleanWa = normalizeWa(String(body.whatsapp ?? ""));
    if (cleanWa.length < 9) {
      return NextResponse.json({ error: "Nomor WhatsApp tidak valid." }, { status: 400 });
    }

    if (mode === "code") {
      const code = String(body.code ?? "").trim().toUpperCase();
      if (TICKET_CODE_RE.test(code)) {
        const ticket = await prisma.supportTicket.findUnique({
          where: { code },
          select: {
            code: true,
            accessToken: true,
            whatsapp: true,
            subject: true,
            type: true,
            status: true,
          },
        });

        if (!ticket || normalizeWa(ticket.whatsapp) !== cleanWa) {
          verifyLimiter.record(ip);
          return NextResponse.json(
            { error: "Kode tiket atau nomor WhatsApp tidak cocok." },
            { status: 404 }
          );
        }

        verifyLimiter.reset(ip);
        return NextResponse.json({
          ok: true,
          kind: "TICKET",
          ticket: {
            code: ticket.code,
            token: ticket.accessToken,
            subject: ticket.subject,
            type: ticket.type,
            status: ticket.status,
            url: `/tiket/${ticket.code}?t=${ticket.accessToken}`,
          },
        });
      }

      if (!SHOP_CODE_RE.test(code)) {
        return NextResponse.json(
          { error: "Kode harus berformat ETR-XXXXXX atau TKT-XXXXXX." },
          { status: 400 }
        );
      }

      const order = await prisma.shopOrder.findUnique({
        where: { code },
        select: {
          code: true,
          accessToken: true,
          whatsapp: true,
          status: true,
          itemsJson: true,
        },
      });

      if (!order || normalizeWa(order.whatsapp) !== cleanWa) {
        verifyLimiter.record(ip);
        return NextResponse.json(
          { error: "Kode pesanan atau nomor WhatsApp tidak cocok." },
          { status: 404 }
        );
      }

      verifyLimiter.reset(ip);
      return NextResponse.json({
        ok: true,
        kind: "SHOP",
        order: {
          code: order.code,
          token: order.accessToken,
          label: buildLabel(order.itemsJson),
          status: order.status,
          url: `/pesanan/${order.code}?t=${order.accessToken}`,
        },
      });
    }

    // Mode: "recover" (requires matching WhatsApp + Email)
    const cleanEmail = String(body.email ?? "").trim();
    if (!isValidEmail(cleanEmail)) {
      return NextResponse.json({ error: "Alamat email tidak valid." }, { status: 400 });
    }

    const [orderCandidates, ticketCandidates] = await Promise.all([
      prisma.shopOrder.findMany({
        where: {
          email: { equals: cleanEmail, mode: "insensitive" },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          code: true,
          accessToken: true,
          customerName: true,
          whatsapp: true,
          email: true,
          status: true,
          totalPrice: true,
          paidAmount: true,
          itemsJson: true,
          createdAt: true,
        },
      }),
      prisma.supportTicket.findMany({
        where: {
          email: { equals: cleanEmail, mode: "insensitive" },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          code: true,
          accessToken: true,
          reporterName: true,
          whatsapp: true,
          email: true,
          type: true,
          status: true,
          subject: true,
          orderCode: true,
          createdAt: true,
        },
      }),
    ]);

    const matchedOrders = orderCandidates
      .filter((o) => normalizeWa(o.whatsapp) === cleanWa)
      .slice(0, 8);
    const matchedTickets = ticketCandidates
      .filter((t) => normalizeWa(t.whatsapp) === cleanWa)
      .slice(0, 8);

    if (matchedOrders.length === 0 && matchedTickets.length === 0) {
      verifyLimiter.record(ip);
      return NextResponse.json(
        { error: "Tidak ditemukan pesanan maupun tiket dengan kombinasi WhatsApp dan email tersebut." },
        { status: 404 }
      );
    }

    verifyLimiter.reset(ip);

    const emailActive = emailEnabled();
    if (emailActive) {
      if (matchedOrders.length > 0) {
        await emailOrderRecovery(cleanEmail, matchedOrders.slice(0, 5)).catch(() => {});
      }
      if (matchedTickets.length > 0) {
        await emailTicketRecovery(cleanEmail, matchedTickets.slice(0, 5)).catch(() => {});
      }
    }

    return NextResponse.json({
      ok: true,
      emailSent: emailActive,
      orders: matchedOrders.map((o) => ({
        code: o.code,
        token: o.accessToken,
        label: buildLabel(o.itemsJson),
        status: o.status,
        totalPrice: o.totalPrice,
        paidAmount: o.paidAmount,
        createdAt: o.createdAt.toISOString(),
        url: `/pesanan/${o.code}?t=${o.accessToken}`,
      })),
      tickets: matchedTickets.map((t) => ({
        code: t.code,
        token: t.accessToken,
        subject: t.subject,
        type: t.type,
        status: t.status,
        createdAt: t.createdAt.toISOString(),
        url: `/tiket/${t.code}?t=${t.accessToken}`,
      })),
    });
  } catch (error) {
    console.error("[TrackOrderVerify] Unexpected error:", error);
    return NextResponse.json({ error: "Gagal memverifikasi pesanan." }, { status: 500 });
  }
}
