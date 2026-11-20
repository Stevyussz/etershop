"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { runAdminAction, AdminInputError, type ActionResult } from "@/lib/adminAction";

const KINDS = ["FLASH", "VOUCHER", "NOTICE", "IMAGE"];
const PAGES = ["all", "home", "shop", "topup"];
const FREQ = ["session", "day", "always"];
const TONES = ["info", "warning", "clock"];

const str = (v: FormDataEntryValue | null, max = 500) => {
  const s = String(v ?? "").trim().slice(0, max);
  return s || null;
};

const date = (v: FormDataEntryValue | null, label: string) => {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const d = new Date(s);
  if (!Number.isFinite(d.getTime())) throw new AdminInputError(`${label} tidak valid.`);
  return d;
};

export async function savePopup(formData: FormData): Promise<ActionResult> {
  return runAdminAction("PopupsAdmin", async () => {
    const id = str(formData.get("id"), 40);
    const kind = String(formData.get("kind"));
    if (!KINDS.includes(kind)) throw new AdminInputError("Pilih jenis popup.");
    const title = str(formData.get("title"), 80);
    if (!title) throw new AdminInputError("Judul wajib diisi.");
    const productId = str(formData.get("productId"), 40);
    if (kind === "FLASH" && !productId) throw new AdminInputError("Pilih produk untuk flash sale.");
    const voucherCode = str(formData.get("voucherCode"), 30)?.toUpperCase() ?? null;
    if (kind === "VOUCHER" && !voucherCode) throw new AdminInputError("Isi kode voucher.");
    const imageUrl = str(formData.get("imageUrl"), 500);
    if (kind === "IMAGE" && !imageUrl) throw new AdminInputError("Isi URL gambar.");
    const ctaLink = str(formData.get("ctaLink"), 300);
    if (ctaLink && !/^(\/|https?:\/\/)/.test(ctaLink)) {
      throw new AdminInputError("Link harus diawali / atau https://");
    }
    const startAt = date(formData.get("startAt"), "Waktu mulai");
    const endAt = date(formData.get("endAt"), "Waktu selesai");
    if (startAt && endAt && endAt <= startAt) {
      throw new AdminInputError("Waktu selesai harus setelah waktu mulai.");
    }
    const data = {
      kind,
      title,
      productId: kind === "FLASH" ? productId : null,
      body: str(formData.get("body"), 600),
      ctaText: str(formData.get("ctaText"), 40),
      ctaLink,
      imageUrl,
      voucherCode: kind === "VOUCHER" ? voucherCode : null,
      tone: TONES.includes(String(formData.get("tone"))) ? String(formData.get("tone")) : "info",
      countdownTo: date(formData.get("countdownTo"), "Hitung mundur"),
      startAt,
      endAt,
      pages: PAGES.includes(String(formData.get("pages"))) ? String(formData.get("pages")) : "all",
      frequency: FREQ.includes(String(formData.get("frequency"))) ? String(formData.get("frequency")) : "session",
      delaySec: Math.max(0, Math.min(30, Math.round(Number(formData.get("delaySec")) || 0))),
      priority: Math.max(0, Math.min(100, Math.round(Number(formData.get("priority")) || 0))),
      isActive: formData.get("isActive") === "on",
    };
    if (id) await prisma.popup.update({ where: { id }, data });
    else await prisma.popup.create({ data });
    revalidatePath("/admin/popups");
    return id ? "Popup diperbarui." : "Popup dibuat.";
  });
}

export async function togglePopup(id: string, isActive: boolean): Promise<ActionResult> {
  return runAdminAction("PopupsAdmin", async () => {
    await prisma.popup.update({ where: { id }, data: { isActive } });
    revalidatePath("/admin/popups");
    return isActive ? "Popup diaktifkan." : "Popup dimatikan.";
  });
}

export async function deletePopup(id: string): Promise<ActionResult> {
  return runAdminAction("PopupsAdmin", async () => {
    await prisma.popup.delete({ where: { id } });
    revalidatePath("/admin/popups");
    return "Popup dihapus.";
  });
}
