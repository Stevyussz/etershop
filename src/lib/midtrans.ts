/**
 * @file src/lib/midtrans.ts
 * @description Minimal Midtrans Core API helpers for shop orders (QRIS charge + status check).
 * The top-up flow keeps its own code in /api/create-transaction; this file is used by the shop only.
 */

function baseUrl() {
  return process.env.MIDTRANS_IS_PRODUCTION === "true" ? "https://api.midtrans.com/v2" : "https://api.sandbox.midtrans.com/v2";
}

function authHeader() {
  return `Basic ${Buffer.from(`${process.env.MIDTRANS_SERVER_KEY || ""}:`).toString("base64")}`;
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
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://etershop.yusrilastaghina.my.id";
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
    const data = await res.json();
    if (!res.ok || (data.status_code !== "201" && data.status_code !== "200")) {
      const msg = data?.error_messages?.join(", ") || data?.status_message || "Unknown error";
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
