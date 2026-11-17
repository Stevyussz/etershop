/**
 * POST /api/shop/inquiries: "Tanya dulu sebelum beli".
 * Creates a lightweight order thread (status PERTANYAAN) with the first buyer message,
 * so the existing chat, Telegram replies and admin tools all apply.
 * Body: { productId?, variantIndex?, name, whatsapp, question, website (honeypot) }
 */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { priceItems, newOrderCode, newToken, OrderError, type OrderItem } from "@/lib/shopOrders";
import { postBuyerMessage, cleanBody } from "@/lib/shopChat";
import { isValidEmail } from "@/lib/email";
import { emailQuestionReceived } from "@/lib/shopEmails";

const recent = new Map<string, number[]>();

function normalizeWa(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  if (d.startsWith("8")) d = "62" + d;
  return d;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    // Honeypot: real people never fill this hidden field
    if (body.website) return NextResponse.json({ error: "Gagal mengirim." }, { status: 400 });

    const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
    const now = Date.now();
    const hits = (recent.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
    if (hits.length >= 3) return NextResponse.json({ error: "Kamu sudah mengirim beberapa pertanyaan. Tunggu balasan admin dulu ya." }, { status: 429 });

    const name = String(body.name ?? "").trim().slice(0, 60);
    const whatsapp = normalizeWa(String(body.whatsapp ?? ""));
    const question = cleanBody(body.question);
    const email = String(body.email ?? "").trim().toLowerCase().slice(0, 120) || null;
    if (email && !isValidEmail(email)) throw new OrderError("Format email tidak valid.");
    if (name.length < 2) throw new OrderError("Isi nama kamu (minimal 2 huruf).");
    if (!/^62\d{8,13}$/.test(whatsapp)) throw new OrderError("Nomor WhatsApp tidak valid. Contoh: 081234567890.");
    if (question.length < 5) throw new OrderError("Tulis pertanyaanmu dulu.");

    let items: OrderItem[] = [];
    let productTitle: string | null = null;
    const pid = String(body.productId ?? "");
    if (pid) {
      try {
        items = await priceItems([{ productId: pid, variantIndex: body.variantIndex ?? null, qty: 1 }]);
      } catch {
        // Sold out or inactive: still allow the question (e.g. asking about pre-order), without a price line
        if (/^[a-f0-9]{24}$/i.test(pid)) {
          const p = await prisma.product.findUnique({ where: { id: pid }, select: { title: true } });
          productTitle = p?.title ?? null;
        }
      }
    }
    const subtotal = items.reduce((n, i) => n + i.unitPrice * i.qty, 0);

    const code = newOrderCode();
    const token = newToken();
    const order = await prisma.shopOrder.create({
      data: {
        code, accessToken: token, customerName: name, whatsapp, email, note: productTitle ? `Bertanya soal: ${productTitle} (stok habis/tidak aktif)` : null,
        itemsJson: JSON.stringify(items), subtotal, totalPrice: subtotal,
        paymentPlan: "CONSULT", status: "PERTANYAAN",
      },
    });
    hits.push(now);
    recent.set(ip, hits);

    const subject = items[0] ? `${items[0].title}${items[0].variant ? ` (${items[0].variant})` : ""}` : productTitle ?? "Pertanyaan umum";
    await postBuyerMessage(order, `[${subject}]\n${question}`);
    await emailQuestionReceived(order);

    return NextResponse.json({ code, token });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[ShopInquiry]", e);
    return NextResponse.json({ error: "Gagal mengirim pertanyaan. Coba lagi." }, { status: 500 });
  }
}
