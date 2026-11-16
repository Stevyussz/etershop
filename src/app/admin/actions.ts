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
    throw new Error(`Field '${fieldName}' wajib diisi dan tidak boleh kosong.`);
  }
  return value.trim();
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
export async function createCategory(formData: FormData): Promise<void> {
  await verifyAdmin();

  const name = requireField(formData.get("name") as string, "Nama Kategori");
  const slug = requireField(formData.get("slug") as string, "Slug");

  // Ensure slug is URL-safe (lowercase, hyphens only)
  if (!/^[a-z0-9-]+$/.test(slug)) {
    throw new Error("Slug hanya boleh mengandung huruf kecil, angka, dan tanda hubung (-).");
  }

  try {
    await prisma.category.create({ data: { name, slug } });
  } catch (err: any) {
    // Prisma throws a specific error code for unique constraint violations
    if (err.code === "P2002") {
      throw new Error(`Slug '${slug}' sudah dipakai. Gunakan slug yang berbeda.`);
    }
    throw err;
  }

  revalidatePath("/admin/categories");
  revalidatePath("/shop");
}

/**
 * Deletes a category by its ID.
 * Prevents deletion if the category still has associated products.
 *
 * @param id - The MongoDB ObjectId of the category to delete.
 * @throws If the category has active products.
 */
export async function deleteCategory(id: string): Promise<void> {
  await verifyAdmin();

  const productCount = await prisma.product.count({ where: { categoryId: id } });

  if (productCount > 0) {
    throw new Error(
      `Tidak bisa menghapus kategori yang masih memiliki ${productCount} produk. Hapus atau pindahkan produknya terlebih dahulu.`
    );
  }

  await prisma.category.delete({ where: { id } });

  revalidatePath("/admin/categories");
  revalidatePath("/shop");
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
    if (!Number.isFinite(n) || n < 0) throw new Error(`Nilai '${key}' tidak valid.`);
    return n;
  };

  const price = num("price");
  if (price === null) throw new Error("Harga wajib diisi.");
  const originalPrice = num("originalPrice");

  const stockRaw = (formData.get("stock") as string | null)?.trim();
  const stock = stockRaw ? parseInt(stockRaw, 10) : -1;
  if (!Number.isInteger(stock) || stock < -1) throw new Error("Stok tidak valid. Gunakan -1 untuk tidak terbatas.");

  const soldCount = Math.floor(num("soldCount") ?? 0);

  const images = ((formData.get("images") as string | null) ?? "")
    .split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 8);

  // Variants arrive as JSON from the editor; re-validate on the server
  let variantsJson: string | null = null;
  const rawVariants = (formData.get("variantsJson") as string | null)?.trim();
  if (rawVariants) {
    let parsed: unknown;
    try { parsed = JSON.parse(rawVariants); } catch { throw new Error("Data varian rusak. Coba isi ulang."); }
    if (!Array.isArray(parsed)) throw new Error("Data varian tidak valid.");
    const clean = parsed
      .map((v: any) => ({
        name: String(v?.name ?? "").trim().slice(0, 60),
        price: Number(v?.price),
        originalPrice: v?.originalPrice !== "" && v?.originalPrice != null ? Number(v.originalPrice) : null,
        stock: v?.stock !== "" && v?.stock != null ? Math.floor(Number(v.stock)) : null,
      }))
      .filter((v) => v.name);
    for (const v of clean) {
      if (!Number.isFinite(v.price) || v.price < 0) throw new Error(`Harga varian "${v.name}" tidak valid.`);
    }
    variantsJson = clean.length ? JSON.stringify(clean.slice(0, 20)) : null;
  }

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
  };
}

function revalidateShop(id?: string) {
  revalidatePath("/admin/shop-products");
  revalidatePath("/shop");
  revalidatePath("/");
  if (id) revalidatePath(`/product/${id}`);
}

/** Creates a new shop product (non-topup). */
export async function createProduct(formData: FormData): Promise<void> {
  await verifyAdmin();
  const data = readProductForm(formData);
  await prisma.product.create({ data });
  revalidateShop();
}

/** Updates every field of an existing shop product. */
export async function updateProduct(id: string, formData: FormData): Promise<void> {
  await verifyAdmin();
  const data = readProductForm(formData);
  await prisma.product.update({ where: { id }, data });
  revalidateShop(id);
}

/** Marks or unmarks a product as featured (shown first on the home page). */
export async function toggleProductFeatured(id: string, isFeatured: boolean): Promise<void> {
  await verifyAdmin();
  await prisma.product.update({ where: { id }, data: { isFeatured } });
  revalidateShop(id);
}

/**
 * Deletes a product by ID.
 *
 * @param id - The MongoDB ObjectId of the product to delete.
 */
export async function deleteProduct(id: string): Promise<void> {
  await verifyAdmin();
  await prisma.product.delete({ where: { id } });
  revalidateShop();
}

/**
 * Updates the stock quantity of a product.
 * Use -1 to indicate unlimited stock.
 *
 * @param id - The MongoDB ObjectId of the product.
 * @param stock - The new stock count. Use -1 for unlimited.
 */
export async function updateProductStock(id: string, stock: number): Promise<void> {
  await verifyAdmin();

  if (!Number.isInteger(stock) || stock < -1) {
    throw new Error("Nilai stok tidak valid. Gunakan -1 untuk stok tidak terbatas.");
  }

  await prisma.product.update({ where: { id }, data: { stock } });
  revalidateShop(id);
}

/**
 * Toggles a product's active status (visible/hidden in the storefront).
 *
 * @param id - The MongoDB ObjectId of the product.
 * @param isActive - The new active state.
 */
export async function toggleProductActive(id: string, isActive: boolean): Promise<void> {
  await verifyAdmin();
  await prisma.product.update({ where: { id }, data: { isActive } });
  revalidateShop(id);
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
export async function updateSiteSettings(formData: FormData): Promise<void> {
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

  const updateData = {
    popupImageUrl, popupLink, popupActive, ramadhanMode, countdownEnd, showLiveSales,
    bannerItemsJson, promoBarTextsJson,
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
export async function refreshDigiflazzBalance(): Promise<void> {
  await verifyAdmin();
  // Revalidate the cached Digiflazz balance so the next dashboard load fetches fresh data
  revalidateTag("digiflazz-balance", "default");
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
