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
import { applyStock } from "@/lib/shopOrders";

type Result = { ok: true; message?: string } | { ok: false; message: string };
const STATUSES: OrderStatus[] = ["KONSULTASI", "MENUNGGU_BAYAR", "DIPROSES", "MENUNGGU_PELUNASAN", "SELESAI", "DIBATALKAN"];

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
    await prisma.shopOrder.update({
      where: { id },
      data: {
        totalPrice: total,
        adminMessage: message.trim() || order.adminMessage,
        status: order.status === "KONSULTASI" ? "MENUNGGU_BAYAR" : order.status,
      },
    });
    return `Harga ${formatRupiah(total)} disimpan. Kirim link ke pembeli supaya bisa bayar.`;
  });
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Result> {
  return run(async () => {
    if (!STATUSES.includes(status)) throw inputError("Status tidak valid.");
    const order = await prisma.shopOrder.findUnique({ where: { id } });
    if (!order) throw inputError("Pesanan tidak ditemukan.");
    if (status === "SELESAI" && remainingOf(order) > 0) throw inputError("Pesanan belum lunas. Minta pelunasan dulu atau catat pembayaran manual.");
    await prisma.shopOrder.update({ where: { id }, data: { status } });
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
      data: { paidAmount: { increment: value }, status: order.status === "KONSULTASI" || order.status === "MENUNGGU_BAYAR" ? "DIPROSES" : order.status },
    });
    await applyStock(id);
    await notifyAdmin([`📝 Pembayaran manual dicatat ${escapeHtml(order.code)}: ${formatRupiah(value)}`, `Sisa ${formatRupiah(remainingOf(updated))}`]);
    return `Pembayaran ${formatRupiah(value)} dicatat.`;
  });
}
