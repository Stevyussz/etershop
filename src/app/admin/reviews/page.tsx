import prisma from "@/lib/prisma";
import ReviewsClient, { type AdminReview } from "./ReviewsClient";

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  let reviews: AdminReview[] = [];
  let loadFailed = false;
  try {
    const rows = await prisma.review.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
    const orders = await prisma.shopOrder.findMany({ where: { id: { in: rows.map((r) => r.orderId) } }, select: { id: true, code: true } });
    reviews = rows.map((r) => ({
      id: r.id, productId: r.productId, productTitle: r.productTitle, variant: r.variant, name: r.name, rating: r.rating, comment: r.comment,
      isHidden: r.isHidden, createdAt: r.createdAt.toISOString(), orderCode: orders.find((o) => o.id === r.orderId)?.code ?? "",
    }));
  } catch (e) {
    console.error("[admin reviews]", e);
    loadFailed = true;
  }
  return <ReviewsClient reviews={reviews} loadFailed={loadFailed} />;
}
