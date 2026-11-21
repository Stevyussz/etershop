/**
 * User chat endpoints for a support ticket (`GET ?t=` & `POST { t, body }`).
 */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { createRateLimiter } from "@/lib/rateLimit";
import { cleanTicketBody, listTicketMessages, postUserTicketMessage } from "@/lib/tickets";

export const dynamic = "force-dynamic";
const msgLimiter = createRateLimiter({ windowMs: 60_000, max: 25 });

async function findAuthorizedTicket(code: string, token: string) {
  const cleanCode = code.trim().toUpperCase();
  const ticket = await prisma.supportTicket.findUnique({ where: { code: cleanCode } });
  if (!ticket || !token || !timingSafeEqual(token, ticket.accessToken)) return null;
  return ticket;
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const ticket = await findAuthorizedTicket(code, req.nextUrl.searchParams.get("t") || "");
  if (!ticket) return NextResponse.json({ error: "Link tiket tidak valid." }, { status: 404 });

  const messages = await listTicketMessages(ticket.id, "USER");
  return NextResponse.json(
    { messages, status: ticket.status, priority: ticket.priority },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const { t, body } = (await req.json()) as { t?: unknown; body?: unknown };
    const ticket = await findAuthorizedTicket(code, String(t ?? ""));
    if (!ticket) return NextResponse.json({ error: "Link tiket tidak valid." }, { status: 404 });
    if (ticket.status === "DITUTUP") {
      return NextResponse.json(
        { error: "Tiket ini sudah ditutup. Buat tiket baru jika ada kendala lain." },
        { status: 400 }
      );
    }

    const text = cleanTicketBody(body, 1000);
    if (!text) return NextResponse.json({ error: "Pesan masih kosong." }, { status: 400 });

    if (!msgLimiter.consume(ticket.id)) {
      return NextResponse.json({ error: "Terlalu banyak pesan. Tunggu sebentar ya." }, { status: 429 });
    }

    const message = await postUserTicketMessage(ticket, text);
    return NextResponse.json({ message });
  } catch (e) {
    console.error("[TicketMessagesPOST]", e);
    return NextResponse.json({ error: "Pesan gagal terkirim. Coba lagi." }, { status: 500 });
  }
}
