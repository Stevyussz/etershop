"use server";

/**
 * Admin actions for shop orders. Every action returns ActionResult and never throws to the client.
 */
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { runAdminAction, runAdminActionData, AdminInputError, type ActionResult } from "@/lib/adminAction";
import { notifyAdmin, escapeHtml } from "@/lib/telegram";
import { formatRupiah } from "@/lib/utils";
import { remainingOf, type OrderStatus } from "@/lib/shopOrderStatus";
import { applyStock, parseItems, countVoucherOnce } from "@/lib/shopOrders";
import { emailPriceSet, emailOrderCompleted, emailPaymentReceived } from "@/lib/shopEmails";
import { listMessages, postAdminMessage, cleanBody, type ChatMessage } from "@/lib/shopChat";

const STATUSES: OrderStatus[] = [
  "PERTANYAAN",
  "KONSULTASI",
  "MENUNGGU_BAYAR",
  "DIPROSES",
  "MENUNGGU_PELUNASAN",
  "SELESAI",
  "DIBATALKAN",
];

export async function setOrderPrice(id: string, totalPrice: number, message: string): Promise<ActionResult> {
  return runAdminAction("ShopOrdersAdmin", async () => {
    const total = Math.round(Number(totalPrice));
    if (!Number.isFinite(total) || total < 1000) throw new AdminInputError("Harga minimal Rp 1.000 (batas QRIS).");
    const order = await prisma.shopOrder.findUnique({ where: { id } });
    if (!order) throw new AdminInputError("Pesanan tidak ditemukan.");
    if (order.paidAmount > total) throw new AdminInputError("Harga baru lebih kecil dari jumlah yang sudah dibayar.");
    const priced = await prisma.shopOrder.update({
      where: { id },
      data: {
        totalPrice: total,
        ...(parseItems(order.itemsJson).length === 0
          ? {
              itemsJson: JSON.stringify([
                { productId: "", title: "Pesanan custom", variant: null, variantIndex: null, unitPrice: total, qty: 1, paymentMode: "DP" },
              ]),
            }
          : {}),
        adminMessage: message.trim() || order.adminMessage,
        status: order.status === "KONSULTASI" || order.status === "PERTANYAAN" ? "MENUNGGU_BAYAR" : order.status,
      },
    });
    await emailPriceSet(priced);
    revalidatePath("/admin/shop-orders");
    revalidatePath("/admin");
    return `Harga ${formatRupiah(total)} disimpan.${priced.email ? " Pembeli juga dapat email." : " Kirim link ke pembeli supaya bisa bayar."}`;
  });
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<ActionResult> {
  return runAdminAction("ShopOrdersAdmin", async () => {
    if (!STATUSES.includes(status)) throw new AdminInputError("Status tidak valid.");
    const order = await prisma.shopOrder.findUnique({ where: { id } });
    if (!order) throw new AdminInputError("Pesanan tidak ditemukan.");
    if (status === "SELESAI" && remainingOf(order) > 0) {
      throw new AdminInputError("Pesanan belum lunas. Minta pelunasan dulu atau catat pembayaran manual.");
    }
    const changed = await prisma.shopOrder.update({ where: { id }, data: { status } });
    if (status === "SELESAI" && order.status !== "SELESAI") await emailOrderCompleted(changed);
    revalidatePath("/admin/shop-orders");
    revalidatePath("/admin");
    return "Status pesanan diperbarui.";
  });
}

export async function saveOrderNotes(id: string, adminMessage: string, deliveryNote: string): Promise<ActionResult> {
  return runAdminAction("ShopOrdersAdmin", async () => {
    await prisma.shopOrder.update({
      where: { id },
      data: {
        adminMessage: adminMessage.trim().slice(0, 2000) || null,
        deliveryNote: deliveryNote.trim().slice(0, 2000) || null,
      },
    });
    revalidatePath("/admin/shop-orders");
    return "Pesan dan hasil disimpan. Pembeli melihatnya di halaman pesanan.";
  });
}

export async function recordManualPayment(id: string, amount: number): Promise<ActionResult> {
  return runAdminAction("ShopOrdersAdmin", async () => {
    const value = Math.round(Number(amount));
    if (!Number.isFinite(value) || value <= 0) throw new AdminInputError("Nominal tidak valid.");
    const order = await prisma.shopOrder.findUnique({ where: { id }, include: { payments: true } });
    if (!order) throw new AdminInputError("Pesanan tidak ditemukan.");
    if (value > remainingOf(order)) {
      throw new AdminInputError(`Nominal melebihi sisa tagihan (${formatRupiah(remainingOf(order))}).`);
    }
    await prisma.shopPayment.create({
      data: {
        orderId: id,
        midtransOrderId: `${order.code}-M${order.payments.length + 1}`,
        kind: "MANUAL",
        amount: value,
        status: "PAID",
        paidAt: new Date(),
      },
    });
    const updated = await prisma.shopOrder.update({
      where: { id },
      data: {
        paidAmount: { increment: value },
        status: ["PERTANYAAN", "KONSULTASI", "MENUNGGU_BAYAR"].includes(order.status) ? "DIPROSES" : order.status,
      },
    });
    await applyStock(id);
    await countVoucherOnce(id);
    await emailPaymentReceived(updated, value);
    await notifyAdmin([
      `📝 Pembayaran manual dicatat ${escapeHtml(order.code)}: ${formatRupiah(value)}`,
      `Sisa ${formatRupiah(remainingOf(updated))}`,
    ]);
    revalidatePath("/admin/shop-orders");
    revalidatePath("/admin");
    return `Pembayaran ${formatRupiah(value)} dicatat.`;
  });
}

export async function getOrderMessages(orderId: string): Promise<ActionResult<ChatMessage[]>> {
  return runAdminActionData("ShopChatAdmin", async () => ({
    data: await listMessages(orderId, "ADMIN"),
  }));
}

export async function sendAdminMessage(orderId: string, body: string): Promise<ActionResult<ChatMessage>> {
  return runAdminActionData("ShopChatAdmin", async () => {
    const text = cleanBody(body);
    if (!text) throw new AdminInputError("Pesan masih kosong.");
    const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
    if (!order) throw new AdminInputError("Pesanan tidak ditemukan.");
    return { data: await postAdminMessage(orderId, text) };
  });
}

export async function sendTelegramTest(): Promise<ActionResult> {
  return runAdminAction("ShopOrdersAdmin", async () => {
    if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
      throw new AdminInputError("TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID belum diset di Vercel.");
    }
    await notifyAdmin(["✅ <b>Tes notifikasi EterShop</b>", "Kalau pesan ini masuk, notifikasi pesanan sudah aktif."]);
    return "Pesan tes dikirim. Cek Telegram-mu.";
  });
}

export async function connectTelegramReplies(): Promise<ActionResult> {
  return runAdminAction("ShopOrdersAdmin", async () => {
    const { telegramWebhookSecret } = await import("@/lib/shopChat");
    const { appUrl } = await import("@/lib/shopOrders");
    const { registerTelegramCommands } = await import("@/lib/telegram");
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const secret = telegramWebhookSecret();
    if (!token || !secret || !process.env.TELEGRAM_CHAT_ID) {
      throw new AdminInputError("TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID belum diset di Vercel.");
    }
    const url = `${appUrl()}/api/telegram/webhook`;
    const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        secret_token: secret,
        allowed_updates: ["message", "callback_query"],
        drop_pending_updates: true,
      }),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string };
    if (!data?.ok) throw new AdminInputError(`Telegram menolak: ${data?.description ?? "tidak diketahui"}`);
    await registerTelegramCommands().catch(() => {});
    return "Telegram Command Center aktif! Kirim /menu di bot atau klik tombol aksi pada notifikasi.";
  });
}
