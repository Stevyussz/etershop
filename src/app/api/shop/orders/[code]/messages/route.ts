/**
 * Buyer chat for an order.
 * GET  ?t=token          -> messages (marks admin messages as read)
 * POST { t, body }       -> sends a buyer message, notifies admin on Telegram
 */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { listMessages, postBuyerMessage, cleanBody } from "@/lib/shopChat";

export const dynamic = "force-dynamic";

// Per-order flood guard (per server instance): 12 messages per 5 minutes
const recent = new Map<string, number[]>();

async function findOrder(code: string, t: string) {
  const order = await prisma.shopOrder.findUnique({ where: { code } });
  if (!order || !t || !timingSafeEqual(t, order.accessToken)) return null;
  return order;
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const order = await findOrder(code, req.nextUrl.searchParams.get("t") || "");
  if (!order) return NextResponse.json({ error: "Link pesanan tidak valid." }, { status: 404 });
  const messages = await listMessages(order.id, "BUYER");
  return NextResponse.json({ messages }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const { t, body } = await req.json();
    const order = await findOrder(code, String(t || ""));
    if (!order) return NextResponse.json({ error: "Link pesanan tidak valid." }, { status: 404 });
    if (order.status === "DIBATALKAN") return NextResponse.json({ error: "Pesanan ini sudah dibatalkan." }, { status: 400 });

    const text = cleanBody(body);
    if (!text) return NextResponse.json({ error: "Pesan masih kosong." }, { status: 400 });

    const now = Date.now();
    const hits = (recent.get(order.id) ?? []).filter((x) => now - x < 5 * 60 * 1000);
    if (hits.length >= 12) return NextResponse.json({ error: "Terlalu banyak pesan. Tunggu sebentar ya." }, { status: 429 });
    hits.push(now);
    recent.set(order.id, hits);

    const message = await postBuyerMessage(order, text);
    return NextResponse.json({ message });
  } catch (e) {
    console.error("[ShopChat] send failed:", e);
    return NextResponse.json({ error: "Pesan gagal terkirim. Coba lagi." }, { status: 500 });
  }
}
