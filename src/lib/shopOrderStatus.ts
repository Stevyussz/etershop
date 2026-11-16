/**
 * Shop order statuses, payment plans and price helpers. Safe for client and server.
 */

export type OrderStatus = "PERTANYAAN" | "KONSULTASI" | "MENUNGGU_BAYAR" | "DIPROSES" | "MENUNGGU_PELUNASAN" | "SELESAI" | "DIBATALKAN";
export type PaymentPlan = "FULL" | "DP" | "CONSULT";
export type PaymentMode = "FULL" | "DP" | "CONSULT";

export const STATUS_INFO: Record<OrderStatus, { label: string; hint: string; tone: string }> = {
  PERTANYAAN: { label: "Pertanyaan", hint: "Admin akan membalas di chat ini. Simpan link halaman ini supaya bisa kembali kapan saja.", tone: "bg-[#DDF0F7] text-diamond-d" },
  KONSULTASI: { label: "Konsultasi", hint: "Admin sedang meninjau permintaanmu dan akan menentukan harga.", tone: "bg-[#DDF0F7] text-diamond-d" },
  MENUNGGU_BAYAR: { label: "Menunggu pembayaran", hint: "Bayar lewat QRIS supaya pesanan mulai dikerjakan.", tone: "bg-gold-l text-gold-d" },
  DIPROSES: { label: "Sedang dikerjakan", hint: "Pembayaran diterima. Admin sedang menyiapkan pesananmu.", tone: "bg-[#E8F5DF] text-grass-d" },
  MENUNGGU_PELUNASAN: { label: "Menunggu pelunasan", hint: "Pesanan hampir/sudah jadi. Lunasi sisa pembayaran untuk menerima hasil akhir.", tone: "bg-gold-l text-gold-d" },
  SELESAI: { label: "Selesai", hint: "Pesanan sudah dikirim. Terima kasih sudah belanja!", tone: "bg-[#E8F5DF] text-grass-d" },
  DIBATALKAN: { label: "Dibatalkan", hint: "Pesanan ini dibatalkan. Hubungi admin kalau ada pertanyaan.", tone: "bg-redstone-l text-redstone" },
};

export const PLAN_INFO: Record<PaymentPlan, { label: string; short: string }> = {
  FULL: { label: "Bayar penuh sekarang", short: "Bayar penuh" },
  DP: { label: "DP 50% sekarang, lunasi nanti", short: "DP 50%" },
  CONSULT: { label: "Konsultasi dulu, bayar setelah harga disepakati", short: "Konsultasi dulu" },
};

export const PAYMENT_MODE_INFO: Record<PaymentMode, { label: string; hint: string }> = {
  FULL: { label: "Bayar penuh", hint: "Produk siap: pembeli bayar 100% lewat QRIS." },
  DP: { label: "Boleh DP 50%", hint: "Jasa: pembeli pilih bayar penuh, DP 50%, atau konsultasi dulu." },
  CONSULT: { label: "Wajib konsultasi", hint: "Harga ditentukan admin setelah pembeli kirim detail." },
};

/** Which plans a cart may use, given each item's payment mode. */
export function allowedPlans(modes: PaymentMode[]): PaymentPlan[] {
  if (modes.length === 0) return [];
  if (modes.includes("CONSULT")) return ["CONSULT"];
  if (modes.every((m) => m === "DP")) return ["FULL", "DP", "CONSULT"];
  if (modes.includes("DP")) return ["FULL", "CONSULT"];
  return ["FULL"];
}

/** DP amount: half of the total, rounded up to the nearest Rp 100, at least Rp 1.000 (QRIS minimum). */
export function dpAmount(total: number) {
  return Math.max(1000, Math.ceil(total / 2 / 100) * 100);
}

export const remainingOf = (o: { totalPrice: number; paidAmount: number }) => Math.max(0, Math.round(o.totalPrice - o.paidAmount));
