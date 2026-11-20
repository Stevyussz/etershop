"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { runAdminAction, type ActionResult } from "@/lib/adminAction";

function revalidateReviewTargets(productId: string) {
  revalidatePath("/admin/reviews");
  if (productId) revalidatePath("/product/[id]", "page");
  revalidatePath("/shop");
}

export async function setReviewHidden(id: string, isHidden: boolean): Promise<ActionResult> {
  return runAdminAction("ReviewsAdmin", async () => {
    const r = await prisma.review.update({ where: { id }, data: { isHidden } });
    revalidateReviewTargets(r.productId);
    return isHidden ? "Ulasan disembunyikan." : "Ulasan ditampilkan lagi.";
  });
}

export async function deleteReview(id: string): Promise<ActionResult> {
  return runAdminAction("ReviewsAdmin", async () => {
    const r = await prisma.review.delete({ where: { id } });
    revalidateReviewTargets(r.productId);
    return "Ulasan dihapus.";
  });
}
