/**
 * @file src/app/admin/actions.ts
 * @description Server Actions for general Admin panel operations.
 *
 * These actions handle CRUD for Categories, Products (non-topup), and Site Settings.
 * All public-facing actions include input validation to prevent bad data from
 * being persisted to the database.
 */

"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import prisma from "@/lib/prisma";
import { uniqueSlug } from "@/lib/productLookup";
import { verifyAdmin } from "@/lib/auth";

// ─────────────────────────────────────────────
// HELPER: VALIDATION
// ─────────────────────────────────────────────

/**
 * Validates that a required string field is present and non-empty.
 * Throws a descriptive error if validation fails.
 * @param value - The value to validate.
 * @param fieldName - The name of the field (for the error message).
 */
function requireField(value: string | null | undefined, fieldName: string): string {
  if (!value || value.trim() === "") {
    throw new UserError(`${fieldName} wajib diisi.`);
  }
  return value.trim();
}

/**
 * Result returned by every mutating admin action. Actions never throw to the client:
 * in production Next.js hides thrown messages (and a form action that throws crashes the page),
 * so failures come back as { ok: false, message } instead.
 */
export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };

async function safeAction(fn: () => Promise<string | void>): Promise<ActionResult> {
  try {
    const message = await fn();
    return { ok: true, message: message || undefined };
  } catch (err: any) {
    if (err?.code === "P2002") return { ok: false, message: "Data dengan nilai yang sama sudah ada (misalnya slug kategori). Gunakan nilai lain." };
    if (err?.code === "P2025") return { ok: false, message: "Data tidak ditemukan. Mungkin sudah dihapus. Muat ulang halaman." };
    if (err?.code === "P2023") return { ok: false, message: "ID data tidak valid." };
    const msg = typeof err?.message === "string" ? err.message : "";
    if (msg.startsWith("Unauthorized")) return { ok: false, message: "Sesi admin berakhir. Silakan login ulang." };
    // Messages we wrote ourselves are safe to show; anything else gets a generic text
    if (err instanceof UserError) return { ok: false, message: msg };
    console.error("[AdminAction] Unexpected error:", err);
    return { ok: false, message: "Terjadi kesalahan server. Coba lagi sebentar." };
  }
}

/** Validation error whose message is meant for the admin. */
class UserError extends Error {}

/** Turns "Server Hosting!" into "server-hosting". */
function toSlug(text: string) {
  return text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

// ─────────────────────────────────────────────
// CATEGORY ACTIONS
// ─────────────────────────────────────────────

/**
 * Creates a new product category.
 *
 * @param formData - Must contain: `name` (string), `slug` (string, URL-safe).
 * @throws If name or slug is missing, or if the slug is already in use.
 */
export async function createCategory(formData: FormData): Promise<ActionResult> {
  return safeAction(async () => {
    await verifyAdmin();
    const name = requireField(formData.get("name") as string, "Nama kategori");
    // Slug is optional: derived from the name, and always normalised to a URL-safe form
    const slug = toSlug(((formData.get("slug") as string) || "").trim() || name);
    if (!slug) throw new UserError("Nama atau slug harus berisi huruf atau angka.");

    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) throw new UserError(`Slug "${slug}" sudah dipakai kategori "${existing.name}". Pakai nama atau slug lain.`);

    await prisma.category.create({ data: { name, slug } });
    revalidatePath("/admin/categories");
    revalidatePath("/admin/shop-products");
    revalidatePath("/shop");
    revalidatePath("/");
    return `Kategori "${name}" ditambahkan.`;
  });
}

/**
 * Deletes a category by its ID.
 * Prevents deletion if the category still has associated products.
 *
 * @param id - The MongoDB ObjectId of the category to delete.
 * @throws If the category has active products.
 */
export async function deleteCategory(id: string): Promise<ActionResult> {
  return safeAction(async () => {
    await verifyAdmin();
    const productCount = await prisma.product.count({ where: { categoryId: id } });
    if (productCount > 0) {
      throw new UserError(`Kategori masih punya ${productCount} produk. Pindahkan atau hapus produknya dulu.`);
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
// PRODUCT ACTIONS (General e-commerce products)
// ─────────────────────────────────────────────

/**
 * Reads and validates the shop product form shared by create and update.
 * Required: title, description, price, categoryId.
 * Optional: originalPrice, imageUrl, images (one URL per line), variantsJson,
 * features (one per line), processTime, soldCount, stock, isFeatured, isActive.
 */
function readProductForm(formData: FormData) {
  const title = requireField(formData.get("title") as string, "Judul Produk");
  const description = requireField(formData.get("description") as string, "Deskripsi");
  const categoryId = requireField(formData.get("categoryId") as string, "Kategori");

  const num = (key: string) => {
    const raw = (formData.get(key) as string | null)?.trim();
    if (!raw) return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) throw new UserError(`Nilai '${key}' tidak valid.`);
    return n;
  };

  let basePrice = num("price");
  let baseOriginal = num("originalPrice");

  const stockRaw = (formData.get("stock") as string | null)?.trim();
  const stock = stockRaw ? parseInt(stockRaw, 10) : -1;
  if (!Number.isInteger(stock) || stock < -1) throw new UserError("Stok tidak valid. Gunakan -1 untuk tidak terbatas.");

  const soldCount = Math.floor(num("soldCount") ?? 0);

  // Flash sale end time arrives as an ISO string (converted from the admin's local time in the browser)
  const flashRaw = ((formData.get("flashSaleEndsAt") as string | null) ?? "").trim();
  let flashSaleEndsAt: Date | null = null;
  if (flashRaw) {
    const d = new Date(flashRaw);
    if (!Number.isFinite(d.getTime())) throw new UserError("Waktu flash sale tidak valid.");
    if (d.getTime() > Date.now() + 31 * 86400000) throw new UserError("Flash sale maksimal 31 hari ke depan.");
    flashSaleEndsAt = d;
  }

  const images = ((formData.get("images") as string | null) ?? "")
    .split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 8);

  // Variants arrive as JSON from the editor; re-validate on the server
  let variantsJson: string | null = null;
  const rawVariants = (formData.get("variantsJson") as string | null)?.trim();
  if (rawVariants) {
    let parsed: unknown;
    try { parsed = JSON.parse(rawVariants); } catch { throw new UserError("Data varian rusak. Coba isi ulang."); }
    if (!Array.isArray(parsed)) throw new UserError("Data varian tidak valid.");
    const clean = parsed
      .map((v: any) => ({
        name: String(v?.name ?? "").trim().slice(0, 60),
        price: v?.price === "" || v?.price == null ? NaN : Number(v.price),
        originalPrice: v?.originalPrice !== "" && v?.originalPrice != null && Number.isFinite(Number(v.originalPrice)) ? Number(v.originalPrice) : null,
        stock: v?.stock !== "" && v?.stock != null ? Math.floor(Number(v.stock)) : null,
      }))
      .filter((v) => v.name);
    for (const v of clean) {
      if (!Number.isFinite(v.price) || v.price < 0) throw new UserError(`Harga varian "${v.name}" tidak valid.`);
    }
    variantsJson = clean.length ? JSON.stringify(clean.slice(0, 20)) : null;
    // With variants the base price is always the cheapest variant (used for sorting and "mulai dari")
    if (clean.length) {
      const cheapest = clean.slice(0, 20).reduce((x, y) => (y.price < x.price ? y : x));
      basePrice = cheapest.price;
      baseOriginal = cheapest.originalPrice != null && Number.isFinite(cheapest.originalPrice) ? cheapest.originalPrice : null;
    }
  }

  if (basePrice === null) throw new UserError("Harga wajib diisi.");
  const price = basePrice;
  const originalPrice = baseOriginal != null && baseOriginal > price ? baseOriginal : null;

  return {
    title,
    description,
    categoryId,
    price,
    originalPrice,
    imageUrl: ((formData.get("imageUrl") as string | null) ?? "").trim() || null,
    images,
    variantsJson,
    features: ((formData.get("features") as string | null) ?? "").trim() || null,
    processTime: ((formData.get("processTime") as string | null) ?? "").trim() || null,
    soldCount,
    stock,
    isFeatured: formData.get("isFeatured") === "on",
    isActive: formData.get("isActive") !== "off",
    paymentMode: ["FULL", "DP", "CONSULT"].includes(String(formData.get("paymentMode"))) ? String(formData.get("paymentMode")) : "FULL",
    flashSaleEndsAt,
  };
}

function revalidateShop(id?: string) {
  revalidatePath("/admin/shop-products");
  revalidatePath("/shop");
  revalidatePath("/");
  if (id) revalidatePath("/product/[id]", "page");
}

/** Creates a new shop product (non-topup). */
export async function createProduct(formData: FormData): Promise<ActionResult> {
  return safeAction(async () => {
    await verifyAdmin();
    const data = readProductForm(formData);
    await prisma.product.create({ data: { ...data, slug: await uniqueSlug(data.title) } });
    revalidateShop();
    return "Produk ditambahkan dan langsung tampil di Toko.";
  });
}

/** Updates every field of an existing shop product. */
export async function updateProduct(id: string, formData: FormData): Promise<ActionResult> {
  return safeAction(async () => {
    await verifyAdmin();
    const data = readProductForm(formData);
    // The URL stays stable after the first save so shared links and Google results keep working
    const current = await prisma.product.findUnique({ where: { id }, select: { slug: true } });
    await prisma.product.update({ where: { id }, data: current?.slug ? data : { ...data, slug: await uniqueSlug(data.title, id) } });
    revalidateShop(id);
    return "Perubahan produk disimpan.";
  });
}

/** Marks or unmarks a product as featured (shown first on the home page). */
export async function toggleProductFeatured(id: string, isFeatured: boolean): Promise<ActionResult> {
  return safeAction(async () => {
    await verifyAdmin();
    await prisma.product.update({ where: { id }, data: { isFeatured } });
    revalidateShop(id);
    return isFeatured ? "Ditandai unggulan." : "Dihapus dari unggulan.";
  });
}

/**
 * Deletes a product by ID.
 *
 * @param id - The MongoDB ObjectId of the product to delete.
 */
export async function deleteProduct(id: string): Promise<ActionResult> {
  return safeAction(async () => {
    await verifyAdmin();
    await prisma.product.delete({ where: { id } });
    revalidateShop();
    return "Produk dihapus.";
  });
}

/**
 * Updates the stock quantity of a product.
 * Use -1 to indicate unlimited stock.
 *
 * @param id - The MongoDB ObjectId of the product.
 * @param stock - The new stock count. Use -1 for unlimited.
 */
export async function updateProductStock(id: string, stock: number): Promise<ActionResult> {
  return safeAction(async () => {
    await verifyAdmin();
    if (!Number.isInteger(stock) || stock < -1) throw new UserError("Stok tidak valid. Gunakan -1 untuk tidak terbatas.");
    await prisma.product.update({ where: { id }, data: { stock } });
    revalidateShop(id);
    return "Stok diperbarui.";
  });
}

/**
 * Toggles a product's active status (visible/hidden in the storefront).
 *
 * @param id - The MongoDB ObjectId of the product.
 * @param isActive - The new active state.
 */
export async function toggleProductActive(id: string, isActive: boolean): Promise<ActionResult> {
  return safeAction(async () => {
    await verifyAdmin();
    await prisma.product.update({ where: { id }, data: { isActive } });
    revalidateShop(id);
    return isActive ? "Produk ditampilkan di toko." : "Produk disembunyikan.";
  });
}

// ─────────────────────────────────────────────
// SITE SETTINGS ACTIONS
// ─────────────────────────────────────────────

/**
 * Upserts the global site settings (popup, countdown, live sales notification).
 * There is always exactly one settings document with id="main".
 *
 * @param formData - All optional settings fields from the settings form.
 */
export async function updateSiteSettings(formData: FormData): Promise<ActionResult> {
  return safeAction(async () => {
  await verifyAdmin();

  const popupImageUrl = (formData.get("popupImageUrl") as string) || null;
  const popupLink = (formData.get("popupLink") as string) || null;
  const popupActive = formData.get("popupActive") === "on";
  const ramadhanMode = formData.get("ramadhanMode") === "on";
  const showLiveSales = formData.get("showLiveSales") === "on";

  const countdownEndStr = formData.get("countdownEnd") as string;
  let countdownEnd: Date | null = null;
  if (countdownEndStr) {
    const parsed = new Date(countdownEndStr);
    if (!isNaN(parsed.getTime())) {
      countdownEnd = parsed;
    }
  }

  // Custom banner items (JSON string from hidden input)
  const bannerItemsJson = (formData.get("bannerItemsJson") as string) || null;
  // Custom promo bar texts (JSON string from hidden input)
  const promoBarTextsJson = (formData.get("promoBarTextsJson") as string) || null;
  const promoBarTone = ["promo", "info", "warning"].includes(String(formData.get("promoBarTone"))) ? String(formData.get("promoBarTone")) : "promo";
  const promoBarLinkRaw = ((formData.get("promoBarLink") as string) || "").trim();
  if (promoBarLinkRaw && !/^(\/|https?:\/\/)/.test(promoBarLinkRaw)) throw new UserError("Link promo bar harus diawali / atau https://");
  const promoBarLink = promoBarLinkRaw || null;
  const promoBarEndsRaw = ((formData.get("promoBarEndsAt") as string) || "").trim();
  const promoBarEndsAt = promoBarEndsRaw && Number.isFinite(new Date(promoBarEndsRaw).getTime()) ? new Date(promoBarEndsRaw) : null;

  const updateData = {
    popupImageUrl, popupLink, popupActive, ramadhanMode, countdownEnd, showLiveSales,
    bannerItemsJson, promoBarTextsJson, promoBarTone, promoBarLink, promoBarEndsAt,
  };

  await prisma.siteSettings.upsert({
    where: { id: "main" },
    update: updateData,
    create: { id: "main", ...updateData },
  });

  // Revalidate all pages that might render settings-dependent components
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/admin");
  revalidatePath("/topup");
  return "Pengaturan disimpan.";
  });
}


// ─────────────────────────────────────────────
// EMERGENCY TOPUP ACTIONS
// ─────────────────────────────────────────────

/**
 * Manually retries a stuck topup transaction via Digiflazz.
 * Used by admins when Midtrans webhook succeeds but Digiflazz fails/pending.
 *
 * @param orderId - The TRX order ID to retry.
 */
export async function manualProcessOrder(orderId: string): Promise<{ success: boolean; message: string }> {
  try {
    // Security: Only admins can manually process orders
    await verifyAdmin();

    const transaction = await prisma.topupTransaction.findUnique({
      where: { orderId },
    });

    if (!transaction) return { success: false, message: "Transaksi tidak ditemukan." };
    if (transaction.status === "SUCCESS") return { success: false, message: "Transaksi ini sudah berhasil, tidak perlu diproses ulang." };
    if (transaction.status !== "PAID" && transaction.status !== "PENDING" && transaction.status !== "FAILED") {
      return { success: false, message: `Tidak dapat memproses transaksi dengan status ${transaction.status}.` };
    }

    const { executeDigiflazzTopup, checkDigiflazzTransactionStatus } = await import("@/lib/digiflazz");

    const customerNo = transaction.zoneId
      ? `${transaction.gameId}${transaction.zoneId}`
      : transaction.gameId;

    let finalStatus: "SUCCESS" | "FAILED" | "PAID" = "FAILED";
    let digiflazzNote = "No response from Digiflazz";

    try {
      // STEP 1 (CRITICAL ANTI-DOUBLE-TOPUP): ALWAYS check current status from Digiflazz first.
      // If the transaction was already processed by Digiflazz (Sukses), we must NOT re-submit.
      // Re-submitting the same ref_id may charge the customer twice on some products.
      console.log(`[ManualProcess] Checking Digiflazz status for ref_id: ${orderId}`);
      const checkResult = await checkDigiflazzTransactionStatus(orderId, transaction.sku, customerNo);
      const statusFromDigi = checkResult?.data?.status;
      const resultData = checkResult?.data;

      if (statusFromDigi === "Sukses") {
        // Already completed at Digiflazz — just sync our DB, don't re-submit
        console.log(`[ManualProcess] Digiflazz already reports SUCCESS for ${orderId}. Syncing DB only.`);
        finalStatus = "SUCCESS";
        digiflazzNote = resultData?.sn ? `SN: ${resultData.sn}` : resultData?.message || "Manual sync berhasil";

      } else if (statusFromDigi === "Pending") {
        // Still processing at Digiflazz — update note but keep as PAID, no re-submit
        console.log(`[ManualProcess] Digiflazz still Pending for ${orderId}. Updating note only.`);
        finalStatus = "PAID";
        digiflazzNote = resultData?.message || "Masih diproses Digiflazz (Pending). Pantau kembali dalam 5 menit.";

      } else {
        // Status is Gagal or not found — safe to retry the topup
        console.log(`[ManualProcess] Digiflazz status for ${orderId} is '${statusFromDigi}'. Attempting re-order...`);
        const payResult = await executeDigiflazzTopup(
          transaction.sku,
          customerNo,
          transaction.orderId
        );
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

      // CRITICAL: Increment voucher usage only if moving to SUCCESS for the first time
      const wasAlreadySuccess = (transaction.status as string) === "SUCCESS";
      if (finalStatus === "SUCCESS" && !wasAlreadySuccess && transaction.voucherId) {
        try {
          await prisma.voucher.update({
            where: { id: transaction.voucherId },
            data: { usedCount: { increment: 1 } },
          });
        } catch (vErr) {
          console.error(`[ManualProcess] Failed to increment voucher count on order ${orderId}:`, vErr);
        }
      }

    } catch (digiErr: any) {
      finalStatus = "FAILED";
      digiflazzNote = `Manual retry Digiflazz error: ${digiErr?.message}`;
    }

    await prisma.topupTransaction.update({
      where: { orderId },
      data: { status: finalStatus, digiflazzNote },
    });

    revalidatePath("/admin/transactions");
    return { success: true, message: `Status diperbarui menjadi: ${finalStatus}. Note: ${digiflazzNote}` };

  } catch (error: any) {
    console.error("[ManualProcess] Failed:", error);
    return { success: false, message: error.message };
  }
}

/**
 * Manually revalidates the Digiflazz balance cache.
 * This triggers a fresh API call via the Fixie proxy.
 */
export async function refreshDigiflazzBalance(): Promise<ActionResult> {
  return safeAction(async () => {
    await verifyAdmin();
    // Revalidate the cached Digiflazz balance so the next dashboard load fetches fresh data
    revalidateTag("digiflazz-balance", "default");
    return "Saldo dimuat ulang.";
  });
}


/**
 * Manually marks an order as FAILED.
 * Useful for cancelling manual POS orders or stuck transactions.
 * 
 * @param orderId - The TRX or POS order ID.
 */
export async function failOrder(orderId: string): Promise<{ success: boolean; message: string }> {
  try {
    await verifyAdmin();
    
    await prisma.topupTransaction.update({
      where: { orderId },
      data: { 
        status: "FAILED",
        digiflazzNote: "Dibatalkan oleh Admin."
      },
    });

    revalidatePath("/admin/transactions");
    return { success: true, message: "Pesanan berhasil dibatalkan/digagalkan." };
  } catch (error: any) {
    console.error("[FailOrder] Failed:", error);
    return { success: false, message: error.message };
  }
}
