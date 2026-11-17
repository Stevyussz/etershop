/**
 * Reviews from a finished order (the only way to review: verified buyers).
 * GET  ?t=token                         -> this order's reviews
 * POST { t, productId, rating, comment } -> create or update the review for one item
 */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { parseItems, appUrl } from "@/lib/shopOrders";
import { notifyAdmin, escapeHtml } from "@/lib/telegram";

export const dynamic = "force-dynamic";

async function load(code: string, t: string) {
  const order = await prisma.shopOrder.findUnique({ where: { code } });
  if (!order || !t || !timingSafeEqual(t, order.accessToken)) return null;
  return order;
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const order = await load(code, req.nextUrl.searchParams.get("t") || "");
  if (!order) return NextResponse.json({ error: "Link pesanan tidak valid." }, { status: 404 });
  const reviews = await prisma.review.findMany({ where: { orderId: order.id } });
  return NextResponse.json({ reviews: reviews.map((r) => ({ productId: r.productId, rating: r.rating, comment: r.comment })) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const body = await req.json().catch(() => null);
    const order = await load(code, String(body?.t ?? ""));
    if (!order) return NextResponse.json({ error: "Link pesanan tidak valid." }, { status: 404 });
    if (order.status !== "SELESAI") return NextResponse.json({ error: "Ulasan bisa diberikan setelah pesanan selesai." }, { status: 400 });
    const productId = String(body?.productId ?? "");
    const item = parseItems(order.itemsJson).find((i) => (i.productId || "") === productId);
    if (!item) return NextResponse.json({ error: "Produk ini tidak ada di pesananmu." }, { status: 400 });
    const rating = Math.round(Number(body?.rating));
    if (!(rating >= 1 && rating <= 5)) return NextResponse.json({ error: "Pilih bintang 1 sampai 5." }, { status: 400 });
    const comment = String(body?.comment ?? "").replace(/\s+\n/g, "\n").trim().slice(0, 500) || null;

    const existing = await prisma.review.findUnique({ where: { orderId_productId: { orderId: order.id, productId } } });
    await prisma.review.upsert({
      where: { orderId_productId: { orderId: order.id, productId } },
      create: { orderId: order.id, productId, productTitle: item.title, variant: item.variant, name: order.customerName, rating, comment },
      update: { rating, comment },
    });
    if (!existing) {
      await notifyAdmin([`⭐ <b>Ulasan baru ${"★".repeat(rating)}${"☆".repeat(5 - rating)}</b>`, `${escapeHtml(item.title)} · ${escapeHtml(order.customerName)}`, comment ? `"${escapeHtml(comment.slice(0, 300))}"` : null], { text: "Kelola ulasan", url: `${appUrl()}/admin/reviews` });
    }
    return NextResponse.json({ ok: true, updated: !!existing });
  } catch (e) {
    console.error("[review]", e);
    return NextResponse.json({ error: "Gagal menyimpan ulasan. Coba lagi." }, { status: 500 });
  }
}
