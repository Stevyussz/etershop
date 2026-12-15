/**
 * @file src/lib/shopOrders.ts
 * @description Server-side logic for shop orders: pricing from the database, QRIS payments,
 * idempotent payment application (webhook + polling), stock and sold-count updates.
 */
import crypto from "crypto";
import { appBaseUrl } from "@/lib/site";
import prisma from "@/lib/prisma";
import { parseVariants } from "@/lib/product";
import { createQrisCharge, getMidtransStatus, createSnapLink, isChannelNotActivated } from "@/lib/midtrans";
import { notifyAdmin, escapeHtml } from "@/lib/telegram";
import { emailPaymentReceived } from "@/lib/shopEmails";
import { validateVoucher } from "@/lib/vouchers";
import { formatRupiah } from "@/lib/utils";
import { allowedPlans, dpAmount, remainingOf, type PaymentMode, type PaymentPlan } from "@/lib/shopOrderStatus";

export interface OrderItem {
  productId: string;
  slug?: string | null;
  categorySlug?: string | null;
  categoryName?: string | null;
  title: string;
  variant: string | null;
  variantIndex: number | null;
  unitPrice: number;
  qty: number;
  paymentMode: PaymentMode;
}

export class OrderError extends Error {}

export const appUrl = () => appBaseUrl();
export const orderLink = (code: string, token: string) => `${appUrl()}/pesanan/${code}?t=${token}`;

export function newOrderCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  return "ETR-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
export const newToken = () => crypto.randomBytes(16).toString("hex");

/** Re-prices the cart from the database. Client prices are never trusted. */
export async function priceItems(input: { productId: string; variantIndex?: number | null; qty: number }[]): Promise<OrderItem[]> {
  if (!Array.isArray(input) || input.length === 0) throw new OrderError("Keranjang kosong.");
  if (input.length > 20) throw new OrderError("Terlalu banyak item dalam satu pesanan.");
  const ids = Array.from(new Set(input.map((i) => i.productId))).filter((id) => /^[a-f0-9]{24}$/i.test(id));
  const products = await prisma.product.findMany({
    where: { id: { in: ids }, isActive: true },
    include: { category: { select: { slug: true, name: true } } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  return input.map((line) => {
    const p = byId.get(line.productId);
    if (!p) throw new OrderError("Ada produk yang sudah tidak dijual. Hapus dari keranjang lalu coba lagi.");
    const qty = Math.floor(Number(line.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > 99) throw new OrderError(`Jumlah untuk ${p.title} tidak valid.`);

    const variants = parseVariants(p.variantsJson);
    let unitPrice = p.price;
    let variant: string | null = null;
    let variantIndex: number | null = null;
    if (variants.length) {
      const idx = line.variantIndex ?? 0;
      const v = variants[idx];
      if (!v) throw new OrderError(`Varian untuk ${p.title} tidak ditemukan. Pilih ulang variannya.`);
      if (v.stock === 0) throw new OrderError(`Varian ${v.name} untuk ${p.title} sedang habis.`);
      if (v.stock != null && v.stock > 0 && qty > v.stock) throw new OrderError(`Stok ${p.title} (${v.name}) tinggal ${v.stock}.`);
      unitPrice = v.price;
      variant = v.name;
      variantIndex = idx;
    } else {
      if (p.stock === 0) throw new OrderError(`${p.title} sedang habis.`);
      if (p.stock > 0 && qty > p.stock) throw new OrderError(`Stok ${p.title} tinggal ${p.stock}.`);
    }
    const mode = (["FULL", "DP", "CONSULT"].includes(p.paymentMode) ? p.paymentMode : "FULL") as PaymentMode;
    return {
      productId: p.id,
      slug: p.slug,
      categorySlug: p.category?.slug ?? null,
      categoryName: p.category?.name ?? null,
      title: p.title,
      variant,
      variantIndex,
      unitPrice,
      qty,
      paymentMode: mode,
    };
  });
}

export function parseItems(json: string): OrderItem[] {
  try { return JSON.parse(json) as OrderItem[]; } catch { return []; }
}

export function plansFor(items: OrderItem[]): PaymentPlan[] {
  return allowedPlans(items.map((i) => i.paymentMode));
}

/**
 * Creates (or reuses) a QRIS payment for the order.
 * kind FULL/SETTLEMENT pays the remaining amount; DP pays half of the total.
 */
export async function createOrderPayment(orderId: string, kind: "FULL" | "DP" | "SETTLEMENT") {
  const order = await prisma.shopOrder.findUnique({ where: { id: orderId }, include: { payments: true } });
  if (!order) throw new OrderError("Pesanan tidak ditemukan.");
  if (order.status === "DIBATALKAN" || order.status === "SELESAI") throw new OrderError("Pesanan ini sudah ditutup.");
  if (order.status === "KONSULTASI" || order.status === "PERTANYAAN") throw new OrderError("Tunggu admin menentukan harga dulu.");

  const remaining = remainingOf(order);
  if (remaining <= 0) throw new OrderError("Pesanan ini sudah lunas.");

  let amount = remaining;
  if (kind === "DP") {
    if (order.paidAmount > 0) throw new OrderError("DP sudah dibayar. Lanjutkan dengan pelunasan.");
    amount = Math.min(remaining, dpAmount(order.totalPrice));
  }
  amount = Math.max(1000, Math.round(amount));

  // Reuse a still-valid pending QR for the same amount instead of creating duplicates
  const now = Date.now();
  const reusable = order.payments.find(
    (p) => p.status === "PENDING" && p.kind === kind && p.amount === amount && p.expiredAt && p.expiredAt.getTime() - now > 60_000 && (p.qrString || p.snapUrl)
  );
  if (reusable) return reusable;

  const midtransOrderId = `${order.code}-P${order.payments.length + 1}`;
  const itemName = `${order.code} ${kind === "DP" ? "DP" : kind === "SETTLEMENT" ? "Pelunasan" : "Pembayaran"}`;
  try {
    const charge = await createQrisCharge({ orderId: midtransOrderId, amount, itemName });
    return prisma.shopPayment.create({
      data: { orderId: order.id, midtransOrderId, kind, amount, qrString: charge.qrString, expiredAt: charge.expiredAt },
    });
  } catch (e) {
    // Core API QRIS not enabled for this merchant: use the Midtrans payment page instead
    if (!(e instanceof Error) || !isChannelNotActivated(e.message)) throw e;
    const snap = await createSnapLink({ orderId: midtransOrderId, amount, itemName, finishUrl: `${appUrl()}/pesanan/${order.code}?t=${order.accessToken}` });
    return prisma.shopPayment.create({
      data: { orderId: order.id, midtransOrderId, kind, amount, snapUrl: snap.redirectUrl, expiredAt: snap.expiredAt },
    });
  }
}

/** Decrements stock (base or variant) and increments soldCount, once per order. */
export async function applyStock(orderId: string) {
  const claimed = await prisma.shopOrder.updateMany({ where: { id: orderId, stockApplied: false }, data: { stockApplied: true } });
  if (claimed.count === 0) return;
  const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
  if (!order) return;
  for (const item of parseItems(order.itemsJson)) {
    if (!item.productId) continue; // custom line from a general question
    const p = await prisma.product.findUnique({ where: { id: item.productId } });
    if (!p) continue;
    const data: { soldCount: { increment: number }; stock?: number; variantsJson?: string } = { soldCount: { increment: item.qty } };
    if (item.variantIndex != null) {
      const variants = parseVariants(p.variantsJson);
      const v = variants[item.variantIndex];
      if (v && v.stock != null && v.stock > 0) {
        v.stock = Math.max(0, v.stock - item.qty);
        data.variantsJson = JSON.stringify(variants);
      }
    } else if (p.stock > 0) {
      data.stock = Math.max(0, p.stock - item.qty);
    }
    await prisma.product.update({ where: { id: p.id }, data });
  }
}

/**
 * Marks a payment as paid exactly once (safe to call from both webhook and polling),
 * then updates the order totals and status, stock, and notifies the admin.
 */
export async function applyPaidPayment(midtransOrderId: string, grossAmount: number) {
  const payment = await prisma.shopPayment.findUnique({ where: { midtransOrderId }, include: { order: true } });
  if (!payment) return { ok: false as const, reason: "not_found" };
  if (grossAmount + 0.5 < payment.amount) {
    console.warn(`[ShopPay] Amount mismatch for ${midtransOrderId}: paid ${grossAmount}, expected ${payment.amount}`);
    return { ok: false as const, reason: "amount_mismatch" };
  }

  // Atomic claim: only the first caller moves PENDING/EXPIRED -> PAID
  const claimed = await prisma.shopPayment.updateMany({
    where: { id: payment.id, status: { in: ["PENDING", "EXPIRED"] } },
    data: { status: "PAID", paidAt: new Date() },
  });
  if (claimed.count === 0) return { ok: true as const, reason: "already_paid" };

  const order = await prisma.shopOrder.update({
    where: { id: payment.orderId },
    data: { paidAmount: { increment: payment.amount } },
  });
  const fullyPaid = order.paidAmount + 0.5 >= order.totalPrice;
  const nextStatus = order.status === "SELESAI" || order.status === "DIBATALKAN" ? order.status : "DIPROSES";
  await prisma.shopOrder.update({ where: { id: order.id }, data: { status: nextStatus } });
  await applyStock(order.id);
  await countVoucherOnce(order.id);
  await emailPaymentReceived(order, payment.amount);

  const items = parseItems(order.itemsJson);
  await notifyAdmin(
    [
      `💰 <b>${payment.kind === "DP" ? "DP masuk" : payment.kind === "SETTLEMENT" ? "Pelunasan masuk" : "Pembayaran masuk"}</b> ${escapeHtml(order.code)}`,
      `${formatRupiah(payment.amount)} dari ${escapeHtml(order.customerName)}`,
      items.map((i) => `• ${escapeHtml(i.title)}${i.variant ? ` (${escapeHtml(i.variant)})` : ""} x${i.qty}`).join("\n"),
      fullyPaid ? "✅ Sudah lunas. Kerjakan lalu kirim hasilnya." : `Sisa ${formatRupiah(remainingOf(order))} (dilunasi nanti).`,
      `WA: ${escapeHtml(order.whatsapp)}`,
    ],
    {
      keyboard: [
        [
          { text: "📋 Detail & Aksi", callback_data: `ord:${order.code}` },
          { text: "🌐 Buka di Admin", url: `${appUrl()}/admin/shop-orders?o=${order.code}` },
        ],
      ],
    }
  );
  return { ok: true as const, reason: "applied" };
}

/** Handles a verified Midtrans notification for an ETR- order. Called by the webhook. */
export async function handleShopNotification(midtransOrderId: string, transactionStatus: string, grossAmount: number) {
  if (transactionStatus === "settlement" || transactionStatus === "capture") {
    return applyPaidPayment(midtransOrderId, grossAmount);
  }
  if (["expire", "cancel", "deny", "failure"].includes(transactionStatus)) {
    await prisma.shopPayment.updateMany({
      where: { midtransOrderId, status: "PENDING" },
      data: { status: transactionStatus === "expire" ? "EXPIRED" : "FAILED" },
    });
  }
  return { ok: true as const, reason: transactionStatus };
}

/** Polling fallback: asks Midtrans directly so the page updates even if the webhook is late. */
export async function refreshPaymentFromMidtrans(midtransOrderId: string) {
  const s = await getMidtransStatus(midtransOrderId);
  if (!s) return null;
  await handleShopNotification(midtransOrderId, s.status, s.grossAmount);
  return s.status;
}

/** Shop voucher: discount on the subtotal, keeping at least Rp 1.000 to pay (QRIS minimum). */
export async function shopVoucherDiscount(code: string, subtotal: number) {
  const r = await validateVoucher(code, subtotal, "SHOP");
  if (!r.success) return { ok: false as const, message: r.message || "Voucher tidak bisa dipakai." };
  const discount = Math.max(0, Math.min(Math.floor(r.discount ?? 0), subtotal - 1000));
  if (discount <= 0) return { ok: false as const, message: "Total belanja terlalu kecil untuk voucher ini." };
  return { ok: true as const, discount, code: code.trim().toUpperCase() };
}

/** Counts a voucher use exactly once per order (on the first payment). */
export async function countVoucherOnce(orderId: string) {
  const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
  if (!order?.voucherCode || order.voucherCounted) return;
  const claimed = await prisma.shopOrder.updateMany({ where: { id: orderId, voucherCounted: false }, data: { voucherCounted: true } });
  if (claimed.count === 0) return;
  await prisma.voucher.updateMany({ where: { code: order.voucherCode }, data: { usedCount: { increment: 1 } } });
}
