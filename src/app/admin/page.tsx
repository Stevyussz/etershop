/**
 * @file src/app/admin/page.tsx
 * @description Admin Dashboard Overview Page (Server Component).
 *
 * Renders:
 * - Real-time financial KPI cards
 * - Digiflazz live balance + connection status
 * - 7-day revenue mini chart (pure SVG, no extra dependencies)
 * - Top selling products by revenue
 * - Recent transactions table
 *
 * All data fetched in parallel with Promise.all for maximum performance.
 */

import prisma from "@/lib/prisma";
import { getDigiflazzBalance } from "@/lib/digiflazz";
import { formatRupiah } from "@/lib/utils";
import MiniBarChart from "./MiniBarChart";

export const dynamic = "force-dynamic"; // Always render at request time (hits DB + Digiflazz API)
import RefreshBalanceButton from "./RefreshBalanceButton";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite, type SpriteName } from "@/components/pixel/PixelArt";

const STATUS_CHIP: Record<string, { label: string; cls: string }> = {
  SUCCESS: { label: "Sukses", cls: "bg-[#E8F5DF] text-grass-d" },
  PENDING: { label: "Pending", cls: "bg-gold-l text-gold-d" },
  PAID: { label: "Proses", cls: "bg-[#DDF0F7] text-diamond-d" },
  FAILED: { label: "Gagal", cls: "bg-redstone-l text-redstone" },
};

// ─────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────

export default async function AdminOverview() {
  // Build date range for last 7 days
  const today = new Date();
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(today.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  let statsSuccess: any = { _sum: { price: 0, cost: 0 } };
  let statsAll: any[] = [];
  let totalOrders = 0;
  let pendingOrders = 0;
  let activeProducts = 0;
  let recentOrders: any[] = [];
  let digiflazzBalance: number | null = null;
  let last7DaysTx: any[] = [];
  let topProducts: any[] = [];

  try {
    const [resSuccess, resAll, resTotal, resPending, resActive, resRecent, resBalance, res7Days, resTop] =
      await Promise.all([
        // Revenue from successful transactions
        prisma.topupTransaction.aggregate({
          _sum: { price: true, cost: true },
          where: { status: "SUCCESS" },
        }),
        // Count of all statuses
        prisma.topupTransaction.groupBy({
          by: ["status"],
          _count: { id: true },
        }),
        prisma.topupTransaction.count({ where: { status: "SUCCESS" } }),
        prisma.topupTransaction.count({ where: { status: { in: ["PENDING", "PAID"] } } }),
        prisma.topupProduct.count({ where: { isActive: true } }),
        // Last 6 transactions for the table
        prisma.topupTransaction.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
        getDigiflazzBalance(),
        // Last 7 days of successful transactions for the chart
        prisma.topupTransaction.findMany({
          where: { status: "SUCCESS", createdAt: { gte: sevenDaysAgo } },
          select: { price: true, createdAt: true },
        }),
        // Top 5 products by revenue
        prisma.topupTransaction.groupBy({
          by: ["productName"],
          where: { status: "SUCCESS" },
          _sum: { price: true },
          _count: { id: true },
          orderBy: { _sum: { price: "desc" } },
          take: 5,
        }),
      ]);

    statsSuccess = resSuccess;
    statsAll = resAll;
    totalOrders = resTotal;
    pendingOrders = resPending;
    activeProducts = resActive;
    recentOrders = resRecent;
    digiflazzBalance = resBalance;
    last7DaysTx = res7Days;
    topProducts = resTop;
  } catch (error) {
    console.error("[AdminOverview] DB access failed during prerender:", error);
  }

  const totalRevenue = statsSuccess._sum?.price ?? 0;
  const totalCost = statsSuccess._sum?.cost ?? 0;
  const netProfit = totalRevenue - totalCost;
  const failedCount = statsAll.find((s) => s.status === "FAILED")?._count?.id ?? 0;
  const isDigiflazzOnline = digiflazzBalance !== null;

  // Build 7-day chart data
  const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const chartData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sevenDaysAgo);
    d.setDate(sevenDaysAgo.getDate() + i);
    const dayRevenue = last7DaysTx
      .filter((t) => {
        const td = new Date(t.createdAt);
        return td.toDateString() === d.toDateString();
      })
      .reduce((sum, t) => sum + t.price, 0);
    return { label: DAYS[d.getDay()], value: dayRevenue };
  });

  const kpis: { label: string; value: string; sprite: SpriteName; sub: string; tone: string }[] = [
    { label: "Total pendapatan", value: formatRupiah(totalRevenue), sprite: "gold", sub: "Omzet kotor transaksi sukses", tone: "bg-gold-l" },
    { label: "Estimasi laba bersih", value: formatRupiah(netProfit), sprite: "diamond", sub: "Pendapatan dikurangi modal", tone: "bg-[#E8F5DF]" },
    { label: "Order berhasil", value: totalOrders.toLocaleString("id-ID"), sprite: "chestGold", sub: "Transaksi riil", tone: "bg-panel" },
    { label: "Perlu perhatian", value: (pendingOrders + failedCount).toLocaleString("id-ID"), sprite: "torch", sub: `${pendingOrders} pending, ${failedCount} gagal`, tone: pendingOrders + failedCount > 0 ? "bg-redstone-l" : "bg-panel" },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="px-title px-title-shadow text-4xl">Ikhtisar</h1>
          <p className="mt-1 text-ink-2">Performa EterShop secara real-time. Produk aktif: <strong className="text-ink">{activeProducts.toLocaleString("id-ID")}</strong></p>
        </div>
        <div className="flex flex-wrap gap-4">
          {isDigiflazzOnline && (
            <div className="px-flat flex items-center gap-3 px-4 py-2.5">
              <span className="px-slot grid h-10 w-10 place-items-center"><Sprite name="gold" size={26} /></span>
              <div>
                <p className="text-xs text-ink-2">Saldo Digiflazz</p>
                <p className="text-lg font-extrabold tabular">{formatRupiah(digiflazzBalance!)}</p>
              </div>
            </div>
          )}
          <RefreshBalanceButton isOnline={isDigiflazzOnline} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className={`px-panel ${k.tone} p-5`}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-ink-2">{k.label}</p>
              <span className="px-slot grid h-10 w-10 shrink-0 place-items-center"><Sprite name={k.sprite} size={26} /></span>
            </div>
            <p className="mt-2 text-2xl font-extrabold leading-tight tabular">{k.value}</p>
            <p className="mt-1 text-xs text-ink-2">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <section className="px-panel p-6 lg:col-span-3" aria-labelledby="chart-title">
          <div className="mb-2 flex items-start justify-between gap-3">
            <div>
              <h2 id="chart-title" className="flex items-center gap-2 font-pixel text-xl"><PixelIcon name="coin" size={16} className="text-gold-d" /> Pendapatan 7 hari</h2>
              <p className="mt-0.5 text-sm text-ink-2">Hanya dari transaksi yang berhasil.</p>
            </div>
            <span className="px-chip bg-[#E8F5DF] font-sans font-bold text-grass-d">{formatRupiah(chartData.reduce((s, d) => s + d.value, 0))}</span>
          </div>
          <MiniBarChart data={chartData} />
        </section>

        <section className="px-panel p-6 lg:col-span-2" aria-labelledby="top-title">
          <h2 id="top-title" className="mb-5 flex items-center gap-2 font-pixel text-xl"><PixelIcon name="crown" size={16} className="text-gold-d" /> Produk terlaris</h2>
          {topProducts.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-ink-2"><Sprite name="chestOpen" size={56} />Belum ada data penjualan.</div>
          ) : (
            <ol className="space-y-4">
              {topProducts.map((p, i) => (
                <li key={p.productName} className="flex items-center gap-3">
                  <span className={`px-slot grid h-9 w-9 shrink-0 place-items-center text-sm font-extrabold ${i === 0 ? "is-selected" : ""}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold leading-tight">{p.productName}</p>
                    <p className="text-xs text-ink-2">{p._count.id}x terjual</p>
                  </div>
                  <span className="shrink-0 text-sm font-extrabold text-grass-d tabular">{formatRupiah(p._sum?.price ?? 0)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="px-panel p-6 md:p-8" aria-labelledby="recent-title">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 id="recent-title" className="flex items-center gap-2 font-pixel text-xl"><PixelIcon name="scroll" size={16} /> Transaksi terbaru</h2>
          <a href="/admin/transactions" className="px-btn px-btn-cream px-btn-sm">Lihat semua <PixelIcon name="arrow" rotate={180} size={10} /></a>
        </div>
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left">
            <thead>
              <tr className="border-b-[3px] border-ink text-sm font-bold text-ink-2">
                <th scope="col" className="px-3 py-3">Order ID</th>
                <th scope="col" className="px-3 py-3">Item</th>
                <th scope="col" className="px-3 py-3 text-right">Harga</th>
                <th scope="col" className="px-3 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-dashed divide-ink/15 text-sm">
              {recentOrders.map((order) => {
                const chip = STATUS_CHIP[order.status] ?? STATUS_CHIP.FAILED;
                return (
                  <tr key={order.id} className="hover:bg-panel-2">
                    <td className="px-3 py-3.5 font-mono text-xs text-ink-2">{order.orderId}</td>
                    <td className="px-3 py-3.5">
                      <span className="block font-bold leading-tight">{order.productName}</span>
                      <span className="font-mono text-xs text-ink-2">{order.gameId}{order.zoneId ? ` (${order.zoneId})` : ""}</span>
                    </td>
                    <td className="px-3 py-3.5 text-right font-extrabold tabular">{formatRupiah(order.price)}</td>
                    <td className="px-3 py-3.5 text-right"><span className={`px-chip font-sans text-xs font-bold ${chip.cls}`}>{chip.label}</span></td>
                  </tr>
                );
              })}
              {recentOrders.length === 0 && (
                <tr><td colSpan={4} className="py-10 text-center text-ink-2">Belum ada transaksi.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
