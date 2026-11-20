/**
 * POST /api/shop/voucher { code, items }: checks a shop voucher against the server-priced cart.
 * Read-only (usage is only counted when an order is paid). Light per-IP rate limit against code guessing.
 */
import { NextRequest, NextResponse } from "next/server";
import { priceItems, OrderError, shopVoucherDiscount } from "@/lib/shopOrders";
import { clientIp, createRateLimiter } from "@/lib/rateLimit";

const voucherLimiter = createRateLimiter({ windowMs: 5 * 60 * 1000, max: 15 });

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (!voucherLimiter.consume(ip)) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Tunggu sebentar ya." }, { status: 429 });
  }
  try {
    const body = await req.json().catch(() => null);
    const code = String(body?.code ?? "").trim().slice(0, 30);
    if (!code) return NextResponse.json({ error: "Masukkan kode voucher." }, { status: 400 });
    const items = await priceItems(Array.isArray(body?.items) ? body.items : []);
    const subtotal = items.reduce((n, i) => n + i.unitPrice * i.qty, 0);
    const r = await shopVoucherDiscount(code, subtotal);
    if (!r.ok) return NextResponse.json({ error: r.message }, { status: 400 });
    return NextResponse.json({ code: r.code, discount: r.discount, total: subtotal - r.discount });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[shop voucher]", e);
    return NextResponse.json({ error: "Gagal mengecek voucher. Coba lagi." }, { status: 500 });
  }
}
