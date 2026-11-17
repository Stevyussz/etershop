"use server";

/**
 * Admin actions for shop orders. Every action returns { ok, message } and never throws to the client.
 */
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { verifyAdmin } from "@/lib/auth";
import { notifyAdmin, escapeHtml } from "@/lib/telegram";
import { formatRupiah } from "@/lib/utils";
import { remainingOf, type OrderStatus } from "@/lib/shopOrderStatus";
import { applyStock, appUrl, parseItems, countVoucherOnce } from "@/lib/shopOrders";
import { emailPriceSet, emailOrderCompleted, emailPaymentReceived } from "@/lib/shopEmails";
import { listMessages, postAdminMessage, cleanBody, telegramWebhookSecret, type ChatMessage } from "@/lib/shopChat";

type Result = { ok: true; message?: string } | { ok: false; message: string };
const STATUSES: OrderStatus[] = ["PERTANYAAN", "KONSULTASI", "MENUNGGU_BAYAR", "DIPROSES", "MENUNGGU_PELUNASAN", "SELESAI", "DIBATALKAN"];

async function run(fn: () => Promise<string>): Promise<Result> {
  try {
    await verifyAdmin();
    const message = await fn();
    revalidatePath("/admin/shop-orders");
    return { ok: true, message };
  } catch (e: any) {
    const msg = typeof e?.message === "string" ? e.message : "";
    if (msg.startsWith("Unauthorized")) return { ok: false, message: "Sesi admin berakhir. Silakan login ulang." };
    if (e?.name === "OrderInputError") return { ok: false, message: msg };
    console.error("[ShopOrdersAdmin]", e);
    return { ok: false, message: "Terjadi kesalahan server. Coba lagi." };
  }
}

function inputError(message: string) {
  const e = new Error(message);
  e.name = "OrderInputError";
  return e;
}

/** Sets the final price (after consultation) and opens the order for payment. */
export async function setOrderPrice(id: string, totalPrice: number, message: string): Promise<Result> {
  return run(async () => {
    const total = Math.round(Number(totalPrice));
    if (!Number.isFinite(total) || total < 1000) throw inputError("Harga minimal Rp 1.000 (batas QRIS).");
    const order = await prisma.shopOrder.findUnique({ where: { id } });
    if (!order) throw inputError("Pesanan tidak ditemukan.");
    if (order.paidAmount > total) throw inputError("Harga baru lebih kecil dari jumlah yang sudah dibayar.");
    const priced = await prisma.shopOrder.update({
      where: { id },
      data: {
        totalPrice: total,
        // A general question has no product line yet: add one so the order page and receipt show what is being paid for
        ...(parseItems(order.itemsJson).length === 0
          ? { itemsJson: JSON.stringify([{ productId: "", title: "Pesanan custom", variant: null, variantIndex: null, unitPrice: total, qty: 1, paymentMode: "DP" }]) }
          : {}),
        adminMessage: message.trim() || order.adminMessage,
        status: order.status === "KONSULTASI" || order.status === "PERTANYAAN" ? "MENUNGGU_BAYAR" : order.status,
      },
    });
    await emailPriceSet(priced);
    return `Harga ${formatRupiah(total)} disimpan.${priced.email ? " Pembeli juga dapat email." : " Kirim link ke pembeli supaya bisa bayar."}`;
  });
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Result> {
  return run(async () => {
    if (!STATUSES.includes(status)) throw inputError("Status tidak valid.");
    const order = await prisma.shopOrder.findUnique({ where: { id } });
    if (!order) throw inputError("Pesanan tidak ditemukan.");
    if (status === "SELESAI" && remainingOf(order) > 0) throw inputError("Pesanan belum lunas. Minta pelunasan dulu atau catat pembayaran manual.");
    const changed = await prisma.shopOrder.update({ where: { id }, data: { status } });
    if (status === "SELESAI" && order.status !== "SELESAI") await emailOrderCompleted(changed);
    return "Status pesanan diperbarui.";
  });
}

export async function saveOrderNotes(id: string, adminMessage: string, deliveryNote: string): Promise<Result> {
  return run(async () => {
    await prisma.shopOrder.update({
      where: { id },
      data: { adminMessage: adminMessage.trim().slice(0, 2000) || null, deliveryNote: deliveryNote.trim().slice(0, 2000) || null },
    });
    return "Pesan dan hasil disimpan. Pembeli melihatnya di halaman pesanan.";
  });
}

/** Records money received outside QRIS (cash, bank transfer). */
export async function recordManualPayment(id: string, amount: number): Promise<Result> {
  return run(async () => {
    const value = Math.round(Number(amount));
    if (!Number.isFinite(value) || value <= 0) throw inputError("Nominal tidak valid.");
    const order = await prisma.shopOrder.findUnique({ where: { id }, include: { payments: true } });
    if (!order) throw inputError("Pesanan tidak ditemukan.");
    if (value > remainingOf(order)) throw inputError(`Nominal melebihi sisa tagihan (${formatRupiah(remainingOf(order))}).`);
    await prisma.shopPayment.create({
      data: { orderId: id, midtransOrderId: `${order.code}-M${order.payments.length + 1}`, kind: "MANUAL", amount: value, status: "PAID", paidAt: new Date() },
    });
    const updated = await prisma.shopOrder.update({
      where: { id },
      data: { paidAmount: { increment: value }, status: ["PERTANYAAN", "KONSULTASI", "MENUNGGU_BAYAR"].includes(order.status) ? "DIPROSES" : order.status },
    });
    await applyStock(id);
    await countVoucherOnce(id);
    await emailPaymentReceived(updated, value);
    await notifyAdmin([`📝 Pembayaran manual dicatat ${escapeHtml(order.code)}: ${formatRupiah(value)}`, `Sisa ${formatRupiah(remainingOf(updated))}`]);
    return `Pembayaran ${formatRupiah(value)} dicatat.`;
  });
}

// ─────────────────────────────────────────────
// CHAT
// ─────────────────────────────────────────────

export async function getOrderMessages(orderId: string): Promise<{ ok: true; messages: ChatMessage[] } | { ok: false; message: string }> {
  try {
    await verifyAdmin();
    return { ok: true, messages: await listMessages(orderId, "ADMIN") };
  } catch (e: any) {
    if (String(e?.message).startsWith("Unauthorized")) return { ok: false, message: "Sesi admin berakhir. Silakan login ulang." };
    console.error("[ShopChat admin] list", e);
    return { ok: false, message: "Gagal memuat chat." };
  }
}

export async function sendAdminMessage(orderId: string, body: string): Promise<{ ok: true; message: ChatMessage } | { ok: false; message: string }> {
  try {
    await verifyAdmin();
    const text = cleanBody(body);
    if (!text) return { ok: false, message: "Pesan masih kosong." };
    const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
    if (!order) return { ok: false, message: "Pesanan tidak ditemukan." };
    return { ok: true, message: await postAdminMessage(orderId, text) };
  } catch (e: any) {
    if (String(e?.message).startsWith("Unauthorized")) return { ok: false, message: "Sesi admin berakhir. Silakan login ulang." };
    console.error("[ShopChat admin] send", e);
    return { ok: false, message: "Pesan gagal terkirim." };
  }
}

// ─────────────────────────────────────────────
// TELEGRAM SETUP
// ─────────────────────────────────────────────

export async function sendTelegramTest(): Promise<Result> {
  return run(async () => {
    if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
      throw inputError("TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID belum diset di Vercel.");
    }
    await notifyAdmin(["✅ <b>Tes notifikasi EterShop</b>", "Kalau pesan ini masuk, notifikasi pesanan sudah aktif."]);
    return "Pesan tes dikirim. Cek Telegram-mu.";
  });
}

/** Registers this site's webhook with the bot so admin replies in Telegram reach buyers. */
export async function connectTelegramReplies(): Promise<Result> {
  return run(async () => {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const secret = telegramWebhookSecret();
    if (!token || !secret || !process.env.TELEGRAM_CHAT_ID) throw inputError("TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID belum diset di Vercel.");
    const url = `${appUrl()}/api/telegram/webhook`;
    const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, secret_token: secret, allowed_updates: ["message"], drop_pending_updates: true }),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => ({}));
    if (!data?.ok) throw inputError(`Telegram menolak: ${data?.description ?? "tidak diketahui"}`);
    return "Balas dari Telegram aktif. Reply notifikasi pesan pembeli untuk membalas.";
  });
}
