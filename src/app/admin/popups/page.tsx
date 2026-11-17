import prisma from "@/lib/prisma";
import PopupsClient, { type AdminPopup, type FlashProduct } from "./PopupsClient";

export const dynamic = "force-dynamic";

export default async function PopupsPage() {
  let popups: AdminPopup[] = [];
  let products: FlashProduct[] = [];
  let loadFailed = false;
  try {
    const [rows, prods] = await Promise.all([
      prisma.popup.findMany({ orderBy: [{ isActive: "desc" }, { priority: "desc" }, { updatedAt: "desc" }] }),
      prisma.product.findMany({ where: { isActive: true }, orderBy: { title: "asc" }, select: { id: true, title: true, imageUrl: true, price: true, originalPrice: true, flashSaleEndsAt: true } }),
    ]);
    const iso = (d: Date | null) => (d ? d.toISOString() : null);
    popups = rows.map((r) => ({
      id: r.id, kind: r.kind as AdminPopup["kind"], title: r.title, body: r.body, ctaText: r.ctaText, ctaLink: r.ctaLink, imageUrl: r.imageUrl,
      productId: r.productId, voucherCode: r.voucherCode, tone: r.tone, countdownTo: iso(r.countdownTo), startAt: iso(r.startAt), endAt: iso(r.endAt),
      pages: r.pages, frequency: r.frequency, delaySec: r.delaySec, isActive: r.isActive, priority: r.priority, updatedAt: r.updatedAt.toISOString(),
    }));
    products = prods.map((p) => ({ id: p.id, title: p.title, imageUrl: p.imageUrl, price: p.price, originalPrice: p.originalPrice, flashSaleEndsAt: iso(p.flashSaleEndsAt) }));
  } catch (e) {
    console.error("[admin popups]", e);
    loadFailed = true;
  }
  return <PopupsClient popups={popups} products={products} loadFailed={loadFailed} />;
}
