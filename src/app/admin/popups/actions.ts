"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { verifyAdmin } from "@/lib/auth";

type Result = { ok: true; message: string } | { ok: false; message: string };
class InputError extends Error {}

const KINDS = ["FLASH", "VOUCHER", "NOTICE", "IMAGE"];
const PAGES = ["all", "home", "shop", "topup"];
const FREQ = ["session", "day", "always"];
const TONES = ["info", "warning", "clock"];

async function run(fn: () => Promise<string>): Promise<Result> {
  try {
    await verifyAdmin();
    const message = await fn();
    revalidatePath("/admin/popups");
    return { ok: true, message };
  } catch (e: any) {
    if (e instanceof InputError) return { ok: false, message: e.message };
    if (String(e?.message).startsWith("Unauthorized")) return { ok: false, message: "Sesi admin berakhir. Silakan login ulang." };
    console.error("[popups admin]", e);
    return { ok: false, message: "Gagal menyimpan. Coba lagi." };
  }
}

const str = (v: FormDataEntryValue | null, max = 500) => {
  const s = String(v ?? "").trim().slice(0, max);
  return s || null;
};
const date = (v: FormDataEntryValue | null, label: string) => {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const d = new Date(s);
  if (!Number.isFinite(d.getTime())) throw new InputError(`${label} tidak valid.`);
  return d;
};

export async function savePopup(formData: FormData): Promise<Result> {
  return run(async () => {
    const id = str(formData.get("id"), 40);
    const kind = String(formData.get("kind"));
    if (!KINDS.includes(kind)) throw new InputError("Pilih jenis popup.");
    const title = str(formData.get("title"), 80);
    if (!title) throw new InputError("Judul wajib diisi.");
    const productId = str(formData.get("productId"), 40);
    if (kind === "FLASH" && !productId) throw new InputError("Pilih produk untuk flash sale.");
    const voucherCode = str(formData.get("voucherCode"), 30)?.toUpperCase() ?? null;
    if (kind === "VOUCHER" && !voucherCode) throw new InputError("Isi kode voucher.");
    const imageUrl = str(formData.get("imageUrl"), 500);
    if (kind === "IMAGE" && !imageUrl) throw new InputError("Isi URL gambar.");
    const ctaLink = str(formData.get("ctaLink"), 300);
    if (ctaLink && !/^(\/|https?:\/\/)/.test(ctaLink)) throw new InputError("Link harus diawali / atau https://");
    const startAt = date(formData.get("startAt"), "Waktu mulai");
    const endAt = date(formData.get("endAt"), "Waktu selesai");
    if (startAt && endAt && endAt <= startAt) throw new InputError("Waktu selesai harus setelah waktu mulai.");
    const data = {
      kind, title, productId: kind === "FLASH" ? productId : null,
      body: str(formData.get("body"), 600), ctaText: str(formData.get("ctaText"), 40), ctaLink,
      imageUrl, voucherCode: kind === "VOUCHER" ? voucherCode : null,
      tone: TONES.includes(String(formData.get("tone"))) ? String(formData.get("tone")) : "info",
      countdownTo: date(formData.get("countdownTo"), "Hitung mundur"), startAt, endAt,
      pages: PAGES.includes(String(formData.get("pages"))) ? String(formData.get("pages")) : "all",
      frequency: FREQ.includes(String(formData.get("frequency"))) ? String(formData.get("frequency")) : "session",
      delaySec: Math.max(0, Math.min(30, Math.round(Number(formData.get("delaySec")) || 0))),
      priority: Math.max(0, Math.min(100, Math.round(Number(formData.get("priority")) || 0))),
      isActive: formData.get("isActive") === "on",
    };
    if (id) await prisma.popup.update({ where: { id }, data });
    else await prisma.popup.create({ data });
    return id ? "Popup diperbarui." : "Popup dibuat.";
  });
}

export async function togglePopup(id: string, isActive: boolean): Promise<Result> {
  return run(async () => {
    await prisma.popup.update({ where: { id }, data: { isActive } });
    return isActive ? "Popup diaktifkan." : "Popup dimatikan.";
  });
}

export async function deletePopup(id: string): Promise<Result> {
  return run(async () => {
    await prisma.popup.delete({ where: { id } });
    return "Popup dihapus.";
  });
}
