/** Internal preview of the analytics dashboard with sample numbers. 404 unless ENABLE_MOCKUPS=1. */
import { notFound } from "next/navigation";
import { AnalyticsView } from "@/app/admin/analytics/AnalyticsView";
import type { Stats } from "@/lib/analytics";

export const dynamic = "force-dynamic";

const PREVIEW_ANCHOR = Date.UTC(2026, 10, 20);

export default function AnalyticsPreview() {
  if (process.env.ENABLE_MOCKUPS !== "1") notFound();
  const daily = Array.from({ length: 30 }, (_, i) => {
    const v = Math.round(40 + 25 * Math.sin(i / 3) + i * 2 + (i % 7 === 5 ? 40 : 0));
    return { day: new Date(PREVIEW_ANCHOR - (29 - i) * 86400000).toISOString().slice(0, 10), visitors: v, views: v * 3 };
  });
  const s: Stats = {
    days: 30, visitors: 1840, pageviews: 6120, daily,
    sources: [{ key: "tiktok", n: 720 }, { key: "direct", n: 430 }, { key: "instagram", n: 310 }, { key: "whatsapp", n: 220 }, { key: "google", n: 160 }],
    devices: [{ key: "mobile", n: 1540 }, { key: "desktop", n: 300 }],
    pages: [{ key: "/", n: 2100 }, { key: "/shop", n: 1300 }, { key: "/product/[PRATINJAU]", n: 900 }, { key: "/topup/mobile-legends", n: 640 }],
    funnel: [{ type: "pageview", n: 1840 }, { type: "product_view", n: 820 }, { type: "add_to_cart", n: 210 }, { type: "buy_now", n: 160 }, { type: "checkout_start", n: 190 }, { type: "order_created", n: 64 }],
    products: [{ id: "000000000000000000000000", title: "[PRATINJAU] Skin Custom", views: 520, carts: 130 }, { id: "000000000000000000000001", title: "[PRATINJAU] Addon Custom", views: 300, carts: 41 }],
    popups: [{ id: "000000000000000000000002", title: "[PRATINJAU] Flash sale akhir pekan", views: 900, clicks: 117 }],
    orderValue: 2350000, topupValue: 4120000,
  };
  return <div className="container mx-auto max-w-6xl px-4 py-10"><AnalyticsView s={s} days={30} base="/mockup-covers/analytics" /></div>;
}
