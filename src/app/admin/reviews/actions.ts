"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { verifyAdmin } from "@/lib/auth";

type Result = { ok: boolean; message: string };

async function run(fn: () => Promise<{ productId: string; message: string }>): Promise<Result> {
  try {
    await verifyAdmin();
    const { productId, message } = await fn();
    revalidatePath("/admin/reviews");
    if (productId) revalidatePath("/product/[id]", "page");
    revalidatePath("/shop");
    return { ok: true, message };
  } catch (e: any) {
    if (String(e?.message).startsWith("Unauthorized")) return { ok: false, message: "Sesi admin berakhir. Silakan login ulang." };
    console.error("[reviews admin]", e);
    return { ok: false, message: "Gagal menyimpan. Coba lagi." };
  }
}

export async function setReviewHidden(id: string, isHidden: boolean) {
  return run(async () => {
    const r = await prisma.review.update({ where: { id }, data: { isHidden } });
    return { productId: r.productId, message: isHidden ? "Ulasan disembunyikan." : "Ulasan ditampilkan lagi." };
  });
}

export async function deleteReview(id: string) {
  return run(async () => {
    const r = await prisma.review.delete({ where: { id } });
    return { productId: r.productId, message: "Ulasan dihapus." };
  });
}
