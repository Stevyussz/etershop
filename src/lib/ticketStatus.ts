/**
 * Support ticket statuses, categories, and priority metadata. Safe for both client and server.
 */

export type TicketType = "BANTUAN" | "KELUHAN" | "SARAN";
export type TicketStatus = "TERBUKA" | "DITANGANI" | "MENUNGGU_USER" | "SELESAI" | "DITUTUP";
export type TicketPriority = "RENDAH" | "NORMAL" | "TINGGI" | "URGENT";

export const TICKET_TYPES: TicketType[] = ["BANTUAN", "KELUHAN", "SARAN"];
export const TICKET_STATUSES: TicketStatus[] = ["TERBUKA", "DITANGANI", "MENUNGGU_USER", "SELESAI", "DITUTUP"];
export const TICKET_PRIORITIES: TicketPriority[] = ["RENDAH", "NORMAL", "TINGGI", "URGENT"];

export const TICKET_TYPE_INFO: Record<
  TicketType,
  {
    label: string;
    short: string;
    description: string;
    placeholderSubject: string;
    placeholderBody: string;
    artPath: string;
    tone: string;
    sprite: "ticket" | "bell" | "quill";
  }
> = {
  BANTUAN: {
    label: "Butuh Bantuan",
    short: "Bantuan",
    description: "Kendala top-up belum masuk, panduan pesanan, atau pertanyaan akun.",
    placeholderSubject: "Contoh: Diamond ML sudah dibayar tapi belum masuk",
    placeholderBody: "Jelaskan kendalamu, kronologi singkat, atau sertakan kode pesanan agar admin cepat mengecek...",
    artPath: "/tickets/cat-bantuan.png",
    tone: "bg-[#DDF0F7] text-diamond-d",
    sprite: "ticket",
  },
  KELUHAN: {
    label: "Keluhan & Laporan",
    short: "Keluhan",
    description: "Layanan bermasalah, bug website, salah kirim, atau klaim refund.",
    placeholderSubject: "Contoh: Laporan bug saat scan QRIS / keluhan layanan",
    placeholderBody: "Ceritakan detail masalah yang kamu alami dan lampirkan screenshot jika ada...",
    artPath: "/tickets/cat-keluhan.png",
    tone: "bg-redstone-l text-redstone",
    sprite: "bell",
  },
  SARAN: {
    label: "Saran & Request",
    short: "Saran",
    description: "Request game/produk Minecraft baru, ide fitur, atau masukan perbaikan.",
    placeholderSubject: "Contoh: Request tambah produk top-up atau fitur baru",
    placeholderBody: "Bagikan ide, request produk/game, atau saran agar EterShop makin mantap...",
    artPath: "/tickets/cat-saran.png",
    tone: "bg-gold-l text-gold-d",
    sprite: "quill",
  },
};

export const TICKET_STATUS_INFO: Record<
  TicketStatus,
  { label: string; hint: string; tone: string }
> = {
  TERBUKA: {
    label: "Terbuka",
    hint: "Tiket sudah masuk antrean dan akan segera ditinjau oleh admin.",
    tone: "bg-gold-l text-gold-d",
  },
  DITANGANI: {
    label: "Sedang ditangani",
    hint: "Admin sedang memeriksa dan menindaklanjuti tiketmu.",
    tone: "bg-[#DDF0F7] text-diamond-d",
  },
  MENUNGGU_USER: {
    label: "Menunggu balasanmu",
    hint: "Admin sudah membalas di chat. Cek pesannya dan balas jika masih ada info tambahan.",
    tone: "bg-gold-l text-ink",
  },
  SELESAI: {
    label: "Selesai",
    hint: "Penanganan tiket selesai! Beri rating kepuasan di bawah jika berkenan.",
    tone: "bg-[#E8F5DF] text-grass-d",
  },
  DITUTUP: {
    label: "Ditutup",
    hint: "Tiket sudah ditutup. Buat tiket baru jika kamu butuh bantuan lanjutan.",
    tone: "bg-slot text-ink-2",
  },
};

export const TICKET_PRIORITY_INFO: Record<TicketPriority, { label: string; tone: string }> = {
  RENDAH: { label: "Rendah", tone: "bg-slot text-ink-2" },
  NORMAL: { label: "Normal", tone: "bg-gold-l text-gold-d" },
  TINGGI: { label: "Tinggi", tone: "bg-redstone-l text-redstone" },
  URGENT: { label: "Urgent", tone: "bg-redstone text-white" },
};

export function defaultPriorityFor(type: TicketType, hasOrderCode: boolean): TicketPriority {
  if (type === "KELUHAN") return hasOrderCode ? "TINGGI" : "NORMAL";
  if (type === "SARAN") return "RENDAH";
  return "NORMAL";
}
