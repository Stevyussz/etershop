/**
 * @file src/app/admin/actions.ts
 * @description Server Actions for general Admin panel operations (Categories, Shop Products, Settings, Digiflazz balance/rescue).
 */

"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import prisma from "@/lib/prisma";
import { uniqueSlug } from "@/lib/productLookup";
import { runAdminAction, AdminInputError, type ActionResult } from "@/lib/adminAction";
import { triggerAutoRefund } from "@/lib/midtrans-refund";
import { getEffectiveTopupBalanceState } from "@/lib/topupBalanceLock";
import { isSafeImageUrl } from "@/lib/product";
import { formatRupiah } from "@/lib/utils";

function requireField(value: string | null | undefined, fieldName: string): string {
  if (!value || value.trim() === "") {
    throw new AdminInputError(`${fieldName} wajib diisi.`);
  }
  return value.trim();
}

function toSlug(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

// ─────────────────────────────────────────────
// CATEGORY ACTIONS
// ─────────────────────────────────────────────

export async function createCategory(formData: FormData): Promise<ActionResult> {
  return runAdminAction("AdminCategory", async () => {
    const name = requireField(formData.get("name") as string, "Nama kategori");
    const slug = toSlug(((formData.get("slug") as string) || "").trim() || name);
    if (!slug) throw new AdminInputError("Nama atau slug harus berisi huruf atau angka.");

    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) {
      throw new AdminInputError(`Slug "${slug}" sudah dipakai kategori "${existing.name}". Pakai nama atau slug lain.`);
    }

    await prisma.category.create({ data: { name, slug } });
    revalidatePath("/admin/categories");
    revalidatePath("/admin/shop-products");
    revalidatePath("/shop");
    revalidatePath("/");
    return `Kategori "${name}" ditambahkan.`;
  });
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  return runAdminAction("AdminCategory", async () => {
    const productCount = await prisma.product.count({ where: { categoryId: id } });
    if (productCount > 0) {
      throw new AdminInputError(`Kategori masih punya ${productCount} produk. Pindahkan atau hapus produknya dulu.`);
    }
    await prisma.category.delete({ where: { id } });
    revalidatePath("/admin/categories");
    revalidatePath("/admin/shop-products");
    revalidatePath("/shop");
    revalidatePath("/");
    return "Kategori dihapus.";
  });
}

// ─────────────────────────────────────────────
// SHOP PRODUCT ACTIONS
// ─────────────────────────────────────────────

interface RawVariantInput {
  name?: unknown;
  price?: unknown;
  originalPrice?: unknown;
  stock?: unknown;
}

function readProductForm(formData: FormData) {
  const title = requireField(formData.get("title") as string, "Judul Produk");
  const description = requireField(formData.get("description") as string, "Deskripsi");
  const categoryId = requireField(formData.get("categoryId") as string, "Kategori");

  const num = (key: string) => {
    const raw = (formData.get(key) as string | null)?.trim();
    if (!raw) return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) throw new AdminInputError(`Nilai '${key}' tidak valid.`);
    return n;
  };

  let basePrice = num("price");
  let baseOriginal = num("originalPrice");

  const stockRaw = (formData.get("stock") as string | null)?.trim();
  const stock = stockRaw ? parseInt(stockRaw, 10) : -1;
  if (!Number.isInteger(stock) || stock < -1) {
    throw new AdminInputError("Stok tidak valid. Gunakan -1 untuk tidak terbatas.");
  }

  const soldCount = Math.floor(num("soldCount") ?? 0);

  const flashRaw = ((formData.get("flashSaleEndsAt") as string | null) ?? "").trim();
  let flashSaleEndsAt: Date | null = null;
  if (flashRaw) {
    const d = new Date(flashRaw);
    if (!Number.isFinite(d.getTime())) throw new AdminInputError("Waktu flash sale tidak valid.");
    if (d.getTime() > Date.now() + 31 * 86400000) {
      throw new AdminInputError("Flash sale maksimal 31 hari ke depan.");
    }
    flashSaleEndsAt = d;
  }

  const imageUrlRaw = ((formData.get("imageUrl") as string | null) ?? "").trim();
  if (imageUrlRaw && !isSafeImageUrl(imageUrlRaw)) {
    throw new AdminInputError("URL gambar utama tidak valid. Gunakan link langsung https://... atau path /covers/...");
  }

  const images = ((formData.get("images") as string | null) ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8);
  for (const img of images) {
    if (!isSafeImageUrl(img)) {
      throw new AdminInputError(`URL galeri tidak valid: "${img.slice(0, 50)}". Gunakan link https://... atau /...`);
    }
  }

  let variantsJson: string | null = null;
  const rawVariants = (formData.get("variantsJson") as string | null)?.trim();
  if (rawVariants) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawVariants);
    } catch {
      throw new AdminInputError("Data varian rusak. Coba isi ulang.");
    }
    if (!Array.isArray(parsed)) throw new AdminInputError("Data varian tidak valid.");
    const clean = (parsed as RawVariantInput[])
      .map((v) => ({
        name: String(v?.name ?? "").trim().slice(0, 60),
        price: v?.price === "" || v?.price == null ? NaN : Number(v.price),
        originalPrice:
          v?.originalPrice !== "" && v?.originalPrice != null && Number.isFinite(Number(v.originalPrice))
            ? Number(v.originalPrice)
            : null,
        stock: v?.stock !== "" && v?.stock != null ? Math.floor(Number(v.stock)) : null,
      }))
      .filter((v) => v.name);
    for (const v of clean) {
      if (!Number.isFinite(v.price) || v.price < 0) {
        throw new AdminInputError(`Harga varian "${v.name}" tidak valid.`);
      }
    }
    variantsJson = clean.length ? JSON.stringify(clean.slice(0, 20)) : null;
    if (clean.length) {
      const cheapest = clean.slice(0, 20).reduce((x, y) => (y.price < x.price ? y : x));
      basePrice = cheapest.price;
      baseOriginal = cheapest.originalPrice != null && Number.isFinite(cheapest.originalPrice) ? cheapest.originalPrice : null;
    }
  }

  if (basePrice === null) throw new AdminInputError("Harga wajib diisi.");
  const price = basePrice;
  const originalPrice = baseOriginal != null && baseOriginal > price ? baseOriginal : null;

  return {
    title,
    description,
    categoryId,
    price,
    originalPrice,
    imageUrl: imageUrlRaw || null,
    images,
    variantsJson,
    features: ((formData.get("features") as string | null) ?? "").trim() || null,
    processTime: ((formData.get("processTime") as string | null) ?? "").trim() || null,
    soldCount,
    stock,
    isFeatured: formData.get("isFeatured") === "on",
    isActive: formData.get("isActive") !== "off",
    paymentMode: ["FULL", "DP", "CONSULT"].includes(String(formData.get("paymentMode")))
      ? String(formData.get("paymentMode"))
      : "FULL",
    flashSaleEndsAt,
  };
}

function revalidateShop(id?: string) {
  revalidatePath("/admin/shop-products");
  revalidatePath("/shop");
  revalidatePath("/");
  if (id) revalidatePath("/product/[id]", "page");
}

export async function createProduct(formData: FormData): Promise<ActionResult> {
  return runAdminAction("AdminProduct", async () => {
    const data = readProductForm(formData);
    await prisma.product.create({ data: { ...data, slug: await uniqueSlug(data.title) } });
    revalidateShop();
    return "Produk ditambahkan dan langsung tampil di Toko.";
  });
}

export async function updateProduct(id: string, formData: FormData): Promise<ActionResult> {
  return runAdminAction("AdminProduct", async () => {
    const data = readProductForm(formData);
    const current = await prisma.product.findUnique({ where: { id }, select: { slug: true } });
    await prisma.product.update({
      where: { id },
      data: current?.slug ? data : { ...data, slug: await uniqueSlug(data.title, id) },
    });
    revalidateShop(id);
    return "Perubahan produk disimpan.";
  });
}

export async function toggleProductFeatured(id: string, isFeatured: boolean): Promise<ActionResult> {
  return runAdminAction("AdminProduct", async () => {
    await prisma.product.update({ where: { id }, data: { isFeatured } });
    revalidateShop(id);
    return isFeatured ? "Ditandai unggulan." : "Dihapus dari unggulan.";
  });
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  return runAdminAction("AdminProduct", async () => {
    await prisma.product.delete({ where: { id } });
    revalidateShop();
    return "Produk dihapus.";
  });
}

export async function updateProductStock(id: string, stock: number): Promise<ActionResult> {
  return runAdminAction("AdminProduct", async () => {
    if (!Number.isInteger(stock) || stock < -1) {
      throw new AdminInputError("Stok tidak valid. Gunakan -1 untuk tidak terbatas.");
    }
    await prisma.product.update({ where: { id }, data: { stock } });
    revalidateShop(id);
    return "Stok diperbarui.";
  });
}

export async function toggleProductActive(id: string, isActive: boolean): Promise<ActionResult> {
  return runAdminAction("AdminProduct", async () => {
    await prisma.product.update({ where: { id }, data: { isActive } });
    revalidateShop(id);
    return isActive ? "Produk ditampilkan di toko." : "Produk disembunyikan.";
  });
}

// ─────────────────────────────────────────────
// SITE SETTINGS ACTIONS
// ─────────────────────────────────────────────

export async function updateSiteSettings(formData: FormData): Promise<ActionResult> {
  return runAdminAction("AdminSettings", async () => {
    const popupImageUrl = (formData.get("popupImageUrl") as string) || null;
    const popupLink = (formData.get("popupLink") as string) || null;
    const popupActive = formData.get("popupActive") === "on";
    const ramadhanMode = formData.get("ramadhanMode") === "on";
    const winterMode = formData.get("winterMode") === "on";
    const showLiveSales = formData.get("showLiveSales") === "on";

    const countdownEndStr = formData.get("countdownEnd") as string;
    let countdownEnd: Date | null = null;
    if (countdownEndStr) {
      const parsed = new Date(countdownEndStr);
      if (!isNaN(parsed.getTime())) {
        countdownEnd = parsed;
      }
    }

    const bannerItemsJson = (formData.get("bannerItemsJson") as string) || null;
    const promoBarTextsJson = (formData.get("promoBarTextsJson") as string) || null;
    const promoBarTone = ["promo", "info", "warning"].includes(String(formData.get("promoBarTone")))
      ? String(formData.get("promoBarTone"))
      : "promo";
    const promoBarLinkRaw = ((formData.get("promoBarLink") as string) || "").trim();
    if (promoBarLinkRaw && !/^(\/|https?:\/\/)/.test(promoBarLinkRaw)) {
      throw new AdminInputError("Link promo bar harus diawali / atau https://");
    }
    const promoBarLink = promoBarLinkRaw || null;
    const promoBarEndsRaw = ((formData.get("promoBarEndsAt") as string) || "").trim();
    const promoBarEndsAt =
      promoBarEndsRaw && Number.isFinite(new Date(promoBarEndsRaw).getTime()) ? new Date(promoBarEndsRaw) : null;

    const includeBalanceLock = formData.has("topupBalanceSettingsIncluded");
    const topupBalanceLock = formData.get("topupBalanceLock") === "on";
    const rawBuffer = Number(formData.get("topupBalanceBuffer"));
    if (includeBalanceLock && (!Number.isFinite(rawBuffer) || rawBuffer < 0)) {
      throw new AdminInputError("Buffer saldo tidak valid (minimal Rp 0).");
    }

    const updateData = {
      popupImageUrl,
      popupLink,
      popupActive,
      ramadhanMode,
      winterMode,
      countdownEnd,
      showLiveSales,
      bannerItemsJson,
      promoBarTextsJson,
      promoBarTone,
      promoBarLink,
      promoBarEndsAt,
      ...(includeBalanceLock
        ? {
            topupBalanceLock,
            topupBalanceBuffer: Math.round(rawBuffer),
          }
        : {}),
    };

    await prisma.siteSettings.upsert({
      where: { id: "main" },
      update: updateData,
      create: { id: "main", ...updateData },
    });

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/product/[id]", "page");
    revalidatePath("/admin");
    revalidatePath("/admin/settings");
    revalidatePath("/topup");
    return "Pengaturan disimpan.";
  });
}

export async function updateTopupBalanceLock(
  enabled: boolean,
  buffer?: number
): Promise<ActionResult> {
  return runAdminAction("AdminBalanceLock", async () => {
    const cleanEnabled = Boolean(enabled);
    let bufferVal: number | undefined;
    if (buffer !== undefined) {
      const n = Number(buffer);
      if (!Number.isFinite(n) || n < 0) {
        throw new AdminInputError("Buffer saldo tidak boleh negatif.");
      }
      bufferVal = Math.round(n);
    }

    await prisma.siteSettings.upsert({
      where: { id: "main" },
      update: {
        topupBalanceLock: cleanEnabled,
        ...(bufferVal !== undefined ? { topupBalanceBuffer: bufferVal } : {}),
      },
      create: {
        id: "main",
        topupBalanceLock: cleanEnabled,
        topupBalanceBuffer: bufferVal ?? 0,
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/settings");
    revalidatePath("/admin/products");
    revalidatePath("/topup");
    return cleanEnabled
      ? "Smart Balance Lock diaktifkan."
      : "Smart Balance Lock dimatikan sementara.";
  });
}

// ─────────────────────────────────────────────
// EMERGENCY TOPUP ACTIONS
// ─────────────────────────────────────────────

export async function manualProcessOrder(orderId: string): Promise<ActionResult> {
  return runAdminAction("ManualProcess", async () => {
    const transaction = await prisma.topupTransaction.findUnique({
      where: { orderId },
    });

    if (!transaction) throw new AdminInputError("Transaksi tidak ditemukan.");
    if (transaction.status === "SUCCESS") {
      throw new AdminInputError("Transaksi ini sudah berhasil, tidak perlu diproses ulang.");
    }
    if (!["PAID", "PENDING", "FAILED"].includes(transaction.status)) {
      throw new AdminInputError(`Tidak dapat memproses transaksi dengan status ${transaction.status}.`);
    }

    const { executeDigiflazzTopup, checkDigiflazzTransactionStatus } = await import("@/lib/digiflazz");
    const customerNo = transaction.zoneId ? `${transaction.gameId}${transaction.zoneId}` : transaction.gameId;

    let finalStatus: "SUCCESS" | "FAILED" | "PAID" = "FAILED";
    let digiflazzNote = "No response from Digiflazz";

    try {
      const checkResult = await checkDigiflazzTransactionStatus(orderId, transaction.sku, customerNo);
      const statusFromDigi = checkResult?.data?.status;
      const resultData = checkResult?.data;

      if (statusFromDigi === "Sukses") {
        finalStatus = "SUCCESS";
        digiflazzNote = resultData?.sn ? `SN: ${resultData.sn}` : resultData?.message || "Manual sync berhasil";
      } else if (statusFromDigi === "Pending") {
        finalStatus = "PAID";
        digiflazzNote = resultData?.message || "Masih diproses Digiflazz (Pending). Pantau kembali dalam 5 menit.";
      } else {
        const payResult = await executeDigiflazzTopup(transaction.sku, customerNo, transaction.orderId);
        const newResultData = payResult?.data;
        const newStatus = newResultData?.status;

        if (newStatus === "Sukses") {
          finalStatus = "SUCCESS";
          digiflazzNote = newResultData?.sn ? `SN: ${newResultData.sn}` : newResultData?.message || "Manual retry berhasil";
        } else if (newStatus === "Pending") {
          finalStatus = "PAID";
          digiflazzNote = newResultData?.message || "Masih diproses Digiflazz (Pending)";
        } else {
          finalStatus = "FAILED";
          digiflazzNote = newResultData?.message || `Topup gagal (status: ${newStatus})`;
        }
      }
    } catch (digiErr: unknown) {
      finalStatus = "FAILED";
      const msg = digiErr instanceof Error ? digiErr.message : String(digiErr);
      digiflazzNote = `Manual retry Digiflazz error: ${msg}`;
    }

    const updated = await prisma.topupTransaction.updateMany({
      where: { orderId, status: { in: ["PAID", "PENDING", "FAILED"] } },
      data: { status: finalStatus, digiflazzNote },
    });

    if (updated.count === 1 && finalStatus === "SUCCESS" && transaction.voucherId) {
      await prisma.voucher
        .update({
          where: { id: transaction.voucherId },
          data: { usedCount: { increment: 1 } },
        })
        .catch((e) => console.error(`[ManualProcess] Voucher increment failed for ${orderId}:`, e));
    }

    if (updated.count === 1 && finalStatus === "FAILED" && transaction.snapToken) {
      await triggerAutoRefund(orderId, transaction.price).catch((e) =>
        console.error(`[ManualProcess] Auto-refund failed for ${orderId}:`, e)
      );
    }

    revalidatePath("/admin/transactions");
    revalidatePath("/admin");
    return `Status diperbarui menjadi: ${finalStatus}. Note: ${digiflazzNote}`;
  });
}

export async function refreshDigiflazzBalance(): Promise<ActionResult> {
  return runAdminAction("AdminBalance", async () => {
    revalidateTag("digiflazz-balance", "default");
    const state = await getEffectiveTopupBalanceState({ liveRefresh: true });
    revalidatePath("/admin");
    revalidatePath("/admin/settings");
    revalidatePath("/topup");
    return state.rawBalance !== null
      ? `Saldo Digiflazz diperbarui: ${formatRupiah(state.rawBalance)}.`
      : "Gagal mengambil saldo Digiflazz.";
  });
}

export async function failOrder(orderId: string): Promise<ActionResult> {
  return runAdminAction("FailOrder", async () => {
    const res = await prisma.topupTransaction.updateMany({
      where: { orderId, status: { in: ["PENDING", "PAID"] } },
      data: {
        status: "FAILED",
        digiflazzNote: "Dibatalkan oleh Admin.",
      },
    });
    if (res.count === 0) {
      throw new AdminInputError("Transaksi tidak ditemukan atau sudah selesai/gagal.");
    }

    revalidatePath("/admin/transactions");
    revalidatePath("/admin");
    return "Pesanan berhasil dibatalkan/digagalkan.";
  });
}
