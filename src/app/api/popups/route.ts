/**
 * GET /api/popups: popups that are live right now (active + inside their schedule), highest priority first.
 * Public and cache-friendly (60 s). The legacy single image popup from Site Settings is included as a fallback.
 */
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export type PublicPopup = {
  id: string; version: string; kind: "FLASH" | "VOUCHER" | "NOTICE" | "IMAGE";
  title: string; body: string | null; ctaText: string | null; ctaLink: string | null; imageUrl: string | null;
  voucherCode: string | null; tone: string; countdownTo: string | null;
  pages: string; frequency: string; delaySec: number;
  product: { id: string; slug: string | null; title: string; imageUrl: string | null; price: number; originalPrice: number | null } | null;
};

export async function GET() {
  const now = new Date();
  const out: PublicPopup[] = [];
  try {
    const allActive = await prisma.popup.findMany({
      where: { isActive: true },
      orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
      take: 30,
    });
    const rows = allActive
      .filter((r) => (!r.startAt || r.startAt <= now) && (!r.endAt || r.endAt > now))
      .slice(0, 10);
    const ids = rows.map((r) => r.productId).filter(Boolean) as string[];
    const products = ids.length ? await prisma.product.findMany({ where: { id: { in: ids }, isActive: true } }) : [];
    for (const r of rows) {
      const p = r.productId ? products.find((x) => x.id === r.productId) : undefined;
      if (r.kind === "FLASH" && r.productId && !p) continue; // product removed or hidden
      const countdown = r.countdownTo ?? (r.kind === "FLASH" ? p?.flashSaleEndsAt ?? null : null);
      if (r.kind === "FLASH" && countdown && countdown <= now) continue; // flash sale already over
      out.push({
        id: r.id, version: r.updatedAt.toISOString(), kind: r.kind as PublicPopup["kind"],
        title: r.title, body: r.body, ctaText: r.ctaText, ctaLink: r.ctaLink, imageUrl: r.imageUrl,
        voucherCode: r.voucherCode, tone: r.tone, countdownTo: countdown ? countdown.toISOString() : null,
        pages: r.pages, frequency: r.frequency, delaySec: r.delaySec,
        product: p ? { id: p.id, slug: p.slug, title: p.title, imageUrl: p.imageUrl, price: p.price, originalPrice: p.originalPrice } : null,
      });
    }
    if (out.length === 0) {
      const s = await prisma.siteSettings.findUnique({ where: { id: "main" } });
      if (s?.popupActive && s.popupImageUrl) {
        out.push({ id: "legacy", version: s.popupImageUrl, kind: "IMAGE", title: "Pengumuman", body: null, ctaText: s.popupLink ? "Lihat promonya" : null, ctaLink: s.popupLink, imageUrl: s.popupImageUrl, voucherCode: null, tone: "info", countdownTo: null, pages: "all", frequency: "session", delaySec: 2, product: null });
      }
    }
  } catch (e) {
    console.error("[popups]", e);
  }
  return NextResponse.json({ popups: out }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
