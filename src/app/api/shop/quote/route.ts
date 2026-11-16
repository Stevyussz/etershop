/**
 * POST /api/shop/quote: prices a cart from the database and lists the payment plans it may use.
 */
import { NextRequest, NextResponse } from "next/server";
import { priceItems, plansFor, OrderError } from "@/lib/shopOrders";

export async function POST(req: NextRequest) {
  try {
    const { items } = await req.json();
    const priced = await priceItems(items);
    const subtotal = priced.reduce((n, i) => n + i.unitPrice * i.qty, 0);
    return NextResponse.json({ items: priced, subtotal, plans: plansFor(priced) });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[ShopQuote]", e);
    return NextResponse.json({ error: "Gagal menghitung harga. Coba lagi." }, { status: 500 });
  }
}
