/**
 * @file src/lib/midtrans.ts
 * @description Minimal Midtrans Core API helpers for shop orders (QRIS charge + status check).
 * The top-up flow keeps its own code in /api/create-transaction; this file is used by the shop only.
 */
import { appBaseUrl } from "@/lib/site";
import { midtransServerKey, midtransIsProduction, midtransKeyHint } from "@/lib/midtransConfig";

function baseUrl() {
  return midtransIsProduction() ? "https://api.midtrans.com/v2" : "https://api.sandbox.midtrans.com/v2";
}

function authHeader() {
  return `Basic ${Buffer.from(`${midtransServerKey()}:`).toString("base64")}`;
}

export interface QrisCharge {
  qrString: string;
  qrImageUrl: string;
  expiredAt: Date;
}

/** Creates a QRIS charge that expires after `expiryMinutes`. Throws with a readable message on failure. */
export async function createQrisCharge(opts: {
  orderId: string;
  amount: number;
  itemName: string;
  expiryMinutes?: number;
}): Promise<QrisCharge> {
  const expiry = opts.expiryMinutes ?? 15;
  const appUrl = appBaseUrl();
  const amount = Math.round(opts.amount);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${baseUrl()}/charge`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: authHeader() },
      body: JSON.stringify({
        payment_type: "qris",
        transaction_details: { order_id: opts.orderId, gross_amount: amount },
        item_details: [{ id: opts.orderId, price: amount, quantity: 1, name: opts.itemName.substring(0, 50) }],
        custom_expiry: { expiry_duration: expiry, unit: "minute" },
        notification_url: `${appUrl}/api/midtrans-webhook`,
      }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || (data.status_code !== "201" && data.status_code !== "200")) {
      const msg = data?.error_messages?.join(", ") || data?.status_message || data?.error || `HTTP ${res.status}`;
      console.error("[Midtrans/shop] Charge failed:", JSON.stringify(data));
      throw new Error(`Gagal membuat QRIS: ${msg}`);
    }
    const action = (data.actions as any[] | undefined)?.find((a) => a.name === "generate-qr-code");
    return { qrString: data.qr_string || "", qrImageUrl: action?.url || "", expiredAt: new Date(Date.now() + expiry * 60 * 1000) };
  } catch (e: any) {
    if (e?.name === "AbortError") throw new Error("Server pembayaran tidak merespons. Coba lagi.");
    throw e;
  } finally {
    clearTimeout(timeout);
  }
}

/** Returns Midtrans' transaction_status ("settlement", "pending", "expire", ...) or null if unknown. */
export async function getMidtransStatus(orderId: string): Promise<{ status: string; grossAmount: number } | null> {
  try {
    const res = await fetch(`${baseUrl()}/${encodeURIComponent(orderId)}/status`, {
      headers: { Accept: "application/json", Authorization: authHeader() },
      cache: "no-store",
    });
    const data = await res.json();
    if (!data?.transaction_status) return null;
    return { status: data.transaction_status, grossAmount: parseFloat(data.gross_amount || "0") };
  } catch {
    return null;
  }
}

let lastChannelAlert = 0;

/**
 * Turns a Midtrans setup error (channel not activated, wrong key) into a buyer-friendly message
 * and pings the admin on Telegram (at most every 30 minutes per server instance).
 * Returns null for ordinary errors.
 */
export async function setupErrorMessage(raw: string): Promise<string | null> {
  const setup = /not activated|not enabled|unauthori[sz]ed|access denied|merchant/i.test(raw);
  if (!setup) return null;
  if (Date.now() - lastChannelAlert > 30 * 60 * 1000) {
    lastChannelAlert = Date.now();
    const { notifyAdmin, escapeHtml } = await import("@/lib/telegram");
    await notifyAdmin([
      "⚠️ <b>QRIS gagal dibuat: setting Midtrans</b>",
      `Pesan Midtrans: <code>${escapeHtml(raw.slice(0, 200))}</code>`,
      /unauthori/i.test(raw)
        ? `Server Key ditolak Midtrans. ${escapeHtml(midtransKeyHint())} Salin ulang Server Key Production dari Midtrans (Settings → Access Keys) ke Vercel env MIDTRANS_SERVER_KEY tanpa tanda kutip, lalu Redeploy.`
        : "Channel pembayaran belum aktif. Buka Midtrans dashboard (Production) → Settings → Payment, aktifkan QRIS.",
    ]).catch(() => {});
  }
  return "Pembayaran QRIS sedang tidak tersedia sementara. Admin sudah diberi tahu otomatis; coba lagi nanti atau tanya admin lewat chat.";
}

/** Midtrans answers 402 "Payment channel is not activated" when Core API QRIS is off for the merchant. */
export const isChannelNotActivated = (msg: string) => /not activated|not enabled/i.test(msg);

/**
 * Fallback when Core API QRIS is not enabled for the merchant (but Snap is):
 * creates a Snap payment page limited to QRIS / e-wallets and returns its URL.
 * Same order_id, so the existing webhook and status checks keep working.
 */
export async function createSnapLink(opts: { orderId: string; amount: number; itemName: string; finishUrl: string; expiryMinutes?: number }) {
  const expiry = opts.expiryMinutes ?? 15;
  const amount = Math.round(opts.amount);
  const base = midtransIsProduction() ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";
  const res = await fetch(`${base}/snap/v1/transactions`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: authHeader() },
    body: JSON.stringify({
      transaction_details: { order_id: opts.orderId, gross_amount: amount },
      item_details: [{ id: opts.orderId, price: amount, quantity: 1, name: opts.itemName.substring(0, 50) }],
      enabled_payments: ["other_qris", "gopay", "shopeepay"],
      expiry: { unit: "minute", duration: expiry },
      callbacks: { finish: opts.finishUrl },
    }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.redirect_url) {
    const msg = data?.error_messages?.join(", ") || data?.status_message || data?.error || `HTTP ${res.status}`;
    console.error("[Midtrans/snap] create failed:", JSON.stringify(data));
    throw new Error(`Gagal membuat QRIS: ${msg}`);
  }
  return { redirectUrl: String(data.redirect_url), token: String(data.token ?? ""), expiredAt: new Date(Date.now() + expiry * 60 * 1000) };
}
