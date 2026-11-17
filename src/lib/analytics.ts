/** Admin analytics queries (one MongoDB $facet pass over the selected range). */
import prisma from "@/lib/prisma";

export type DayPoint = { day: string; visitors: number; views: number };
export type Stats = {
  days: number;
  visitors: number; pageviews: number;
  daily: DayPoint[];
  sources: { key: string; n: number }[];
  pages: { key: string; n: number }[];
  devices: { key: string; n: number }[];
  funnel: { type: string; n: number }[];
  products: { id: string; title: string; views: number; carts: number }[];
  popups: { id: string; title: string; views: number; clicks: number }[];
  orderValue: number; topupValue: number;
};

const TZ = "Asia/Jakarta";
const KEEP_DAYS = 180;

type Row = Record<string, unknown> & { _id: unknown; n: number };

export async function getStats(days: number): Promise<Stats> {
  const since = new Date(Date.now() - days * 86400000);
  // Keep the collection small; old events are deleted in the background
  prisma.analyticsEvent.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - KEEP_DAYS * 86400000) } } }).catch(() => {});

  const uniq = (by: Record<string, string>) => [
    { $group: { _id: { ...by, sid: "$sid" } } },
    { $group: { _id: Object.fromEntries(Object.keys(by).map((k) => [k, `$_id.${k}`])), n: { $sum: 1 } } },
  ];
  const res = (await prisma.analyticsEvent.aggregateRaw({
    pipeline: [
      { $match: { createdAt: { $gte: { $date: since.toISOString() } } } },
      {
        $facet: {
          visitors: [{ $group: { _id: "$sid" } }, { $count: "n" }],
          pageviews: [{ $match: { type: "pageview" } }, { $count: "n" }],
          dailyVisitors: [{ $project: { sid: 1, day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TZ } } } }, ...uniq({ day: "$day" })],
          dailyViews: [{ $match: { type: "pageview" } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TZ } }, n: { $sum: 1 } } }],
          sources: [...uniq({ source: "$source" }), { $sort: { n: -1 } }, { $limit: 10 }],
          devices: [...uniq({ device: "$device" })],
          pages: [{ $match: { type: "pageview" } }, { $group: { _id: "$path", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 10 }],
          funnel: [...uniq({ type: "$type" })],
          products: [{ $match: { productId: { $ne: null }, type: { $in: ["product_view", "add_to_cart", "buy_now"] } } }, { $group: { _id: { p: "$productId", t: "$type" }, n: { $sum: 1 } } }],
          popups: [{ $match: { popupId: { $ne: null } } }, { $group: { _id: { p: "$popupId", t: "$type" }, n: { $sum: 1 } } }],
          values: [{ $match: { type: { $in: ["order_created", "topup_checkout"] } } }, { $group: { _id: "$type", n: { $sum: { $ifNull: ["$value", 0] } } } }],
        },
      },
    ],
  })) as unknown as Record<string, Row[]>[];
  const f = res[0] ?? {};
  const first = (k: string) => (f[k]?.[0]?.n as number) ?? 0;
  const idOf = (r: Row, k: string) => String((r._id as Record<string, unknown>)?.[k] ?? "");

  // Fill every day so gaps show as zero instead of disappearing
  const dv = new Map((f.dailyVisitors ?? []).map((r) => [idOf(r, "day"), r.n]));
  const dp = new Map((f.dailyViews ?? []).map((r) => [String(r._id), r.n]));
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  const daily: DayPoint[] = Array.from({ length: days }, (_, i) => {
    const day = fmt.format(new Date(Date.now() - (days - 1 - i) * 86400000));
    return { day, visitors: dv.get(day) ?? 0, views: dp.get(day) ?? 0 };
  });

  const prodMap = new Map<string, { views: number; carts: number }>();
  (f.products ?? []).forEach((r) => {
    const id = idOf(r, "p"), t = idOf(r, "t");
    const e = prodMap.get(id) ?? { views: 0, carts: 0 };
    if (t === "product_view") e.views += r.n; else e.carts += r.n;
    prodMap.set(id, e);
  });
  const popMap = new Map<string, { views: number; clicks: number }>();
  (f.popups ?? []).forEach((r) => {
    const id = idOf(r, "p"), t = idOf(r, "t");
    const e = popMap.get(id) ?? { views: 0, clicks: 0 };
    if (t === "popup_view") e.views += r.n; else if (t === "popup_click") e.clicks += r.n;
    popMap.set(id, e);
  });
  const [prodRows, popRows] = await Promise.all([
    prisma.product.findMany({ where: { id: { in: [...prodMap.keys()] } }, select: { id: true, title: true } }),
    prisma.popup.findMany({ where: { id: { in: [...popMap.keys()] } }, select: { id: true, title: true } }),
  ]);
  const values = new Map((f.values ?? []).map((r) => [String(r._id), r.n]));

  return {
    days,
    visitors: first("visitors"),
    pageviews: first("pageviews"),
    daily,
    sources: (f.sources ?? []).map((r) => ({ key: idOf(r, "source") || "direct", n: r.n })),
    devices: (f.devices ?? []).map((r) => ({ key: idOf(r, "device") || "desktop", n: r.n })).sort((a, b) => b.n - a.n),
    pages: (f.pages ?? []).map((r) => ({ key: String(r._id ?? "/"), n: r.n })),
    funnel: (f.funnel ?? []).map((r) => ({ type: idOf(r, "type"), n: r.n })),
    products: [...prodMap.entries()].map(([id, v]) => ({ id, title: prodRows.find((p) => p.id === id)?.title ?? "(produk dihapus)", ...v })).sort((a, b) => b.views - a.views).slice(0, 10),
    popups: [...popMap.entries()].map(([id, v]) => ({ id, title: popRows.find((p) => p.id === id)?.title ?? "(popup dihapus)", ...v })).sort((a, b) => b.views - a.views),
    orderValue: values.get("order_created") ?? 0,
    topupValue: values.get("topup_checkout") ?? 0,
  };
}
