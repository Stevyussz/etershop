import { isValidEmail } from "@/lib/email";
import { emailOrderCreated } from "@/lib/shopEmails";
import { shopVoucherDiscount } from "@/lib/shopOrders";
/**
 * POST /api/shop/orders: creates a shop order from a cart.
 * Prices come from the database; the response returns the order code and the secret link token.
 */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { priceItems, plansFor, newOrderCode, newToken, orderLink, OrderError, appUrl } from "@/lib/shopOrders";
import { notifyAdmin, escapeHtml } from "@/lib/telegram";
import { formatRupiah } from "@/lib/utils";
import { PLAN_INFO, type PaymentPlan } from "@/lib/shopOrderStatus";

const recent = new Map<string, number[]>();

function normalizeWa(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  if (d.startsWith("8")) d = "62" + d;
  return d;
}

export async function POST(req: NextRequest) {
  try {
    // Light per-instance rate limit: 6 orders per 10 minutes per IP
    const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
    const now = Date.now();
    const hits = (recent.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
    if (hits.length >= 6) return NextResponse.json({ error: "Terlalu banyak pesanan dalam waktu singkat. Coba lagi nanti." }, { status: 429 });

    const body = await req.json();
    const customerName = String(body.customerName ?? "").trim().slice(0, 60);
    const whatsapp = normalizeWa(String(body.whatsapp ?? ""));
    const discord = String(body.discord ?? "").trim().slice(0, 40) || null;
    const note = String(body.note ?? "").trim().slice(0, 2000) || null;
    const email = String(body.email ?? "").trim().toLowerCase().slice(0, 120) || null;
    if (email && !isValidEmail(email)) throw new OrderError("Format email tidak valid.");
    const plan = String(body.plan ?? "") as PaymentPlan;

    if (customerName.length < 2) throw new OrderError("Isi nama kamu (minimal 2 huruf).");
    if (!/^62\d{8,13}$/.test(whatsapp)) throw new OrderError("Nomor WhatsApp tidak valid. Contoh: 081234567890.");

    const items = await priceItems(body.items);
    const plans = plansFor(items);
    if (!plans.includes(plan)) throw new OrderError("Pilihan pembayaran tidak tersedia untuk produk ini.");
    if (plan === "CONSULT" && (!note || note.length < 10)) throw new OrderError("Ceritakan detail pesananmu (minimal 10 huruf) supaya admin bisa menentukan harga.");

    const subtotal = items.reduce((n, i) => n + i.unitPrice * i.qty, 0);
    // Voucher is re-validated here: the client's discount is never trusted
    let voucherCode: string | null = null;
    let discount = 0;
    const rawVoucher = String(body.voucherCode ?? "").trim();
    if (rawVoucher) {
      if (plan === "CONSULT") throw new OrderError("Voucher bisa dipakai untuk pesanan yang harganya sudah pasti (bayar penuh atau DP).");
      const v = await shopVoucherDiscount(rawVoucher, subtotal);
      if (!v.ok) throw new OrderError(`Voucher: ${v.message}`);
      voucherCode = v.code;
      discount = v.discount;
    }
    const code = newOrderCode();
    const token = newToken();
    const order = await prisma.shopOrder.create({
      data: {
        code, accessToken: token, customerName, whatsapp, discord, email, note,
        itemsJson: JSON.stringify(items),
        subtotal, totalPrice: subtotal - discount, voucherCode, discount, paymentPlan: plan,
        status: plan === "CONSULT" ? "KONSULTASI" : "MENUNGGU_BAYAR",
      },
    });
    hits.push(now);
    recent.set(ip, hits);

    await notifyAdmin(
      [
        `${plan === "CONSULT" ? "💬 <b>Permintaan konsultasi</b>" : "🛒 <b>Pesanan baru</b>"} ${escapeHtml(order.code)}`,
        `${escapeHtml(customerName)} · WA ${escapeHtml(whatsapp)}${discord ? ` · Discord ${escapeHtml(discord)}` : ""}`,
        items.map((i) => `• ${escapeHtml(i.title)}${i.variant ? ` (${escapeHtml(i.variant)})` : ""} x${i.qty} = ${formatRupiah(i.unitPrice * i.qty)}`).join("\n"),
        `Total ${formatRupiah(subtotal - discount)} · ${PLAN_INFO[plan].short}${voucherCode ? ` · 🎟️ ${escapeHtml(voucherCode)} (-${formatRupiah(discount)})` : ""}`,
        note ? `Catatan: ${escapeHtml(note.slice(0, 500))}` : null,
        plan === "CONSULT" ? "Tentukan harga di admin supaya pembeli bisa bayar." : "Menunggu pembayaran QRIS.",
      ],
      { text: "Buka di admin", url: `${appUrl()}/admin/shop-orders?o=${order.code}` }
    );

    await emailOrderCreated(order, plan === "CONSULT");
    return NextResponse.json({ code: order.code, token, url: orderLink(order.code, token) });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[ShopOrders] create failed:", e);
    return NextResponse.json({ error: "Gagal membuat pesanan. Coba lagi." }, { status: 500 });
  }
}
