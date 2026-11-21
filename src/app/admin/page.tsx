import Link from "next/link";
import prisma from "@/lib/prisma";
import { getEffectiveTopupBalanceState, isProductBalanceLocked } from "@/lib/topupBalanceLock";
import { formatRupiah } from "@/lib/utils";
import { STATUS_INFO, type OrderStatus } from "@/lib/shopOrderStatus";
import {
  TICKET_STATUS_INFO,
  TICKET_TYPE_INFO,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticketStatus";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import RefreshBalanceButton from "./RefreshBalanceButton";
import BalanceLockToggle from "./BalanceLockToggle";

export const dynamic = "force-dynamic";

const JAKARTA_DAY_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const JAKARTA_LABEL_FMT = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "short",
});

function jakartaDayKey(d: Date): string {
  return JAKARTA_DAY_FMT.format(d);
}

const TOPUP_STATUS_META: Record<string, { label: string; tone: string }> = {
  SUCCESS: { label: "Sukses", tone: "bg-[#E8F5DF] text-grass-d" },
  PAID: { label: "Diproses", tone: "bg-[#DDF0F7] text-diamond-d" },
  PENDING: { label: "Menunggu", tone: "bg-gold-l text-gold-d" },
  FAILED: { label: "Gagal", tone: "bg-redstone-l text-redstone" },
  EXPIRED: { label: "Kadaluarsa", tone: "bg-slot text-ink-2" },
};

export default async function AdminOverviewPage() {
  let loadFailed = false;
  let digiflazzBalance: number | null = null;
  let lockEnabled = true;
  let effectiveBalance: number | null = null;
  let lockedSkuCount = 0;
  let topupRevenue = 0;
  let topupProfit = 0;
  let topupSuccessCount = 0;
  let topupPaidCount = 0;
  let topupProductCount = 0;
  let shopRevenue = 0;
  let shopPaidOrdersCount = 0;
  let shopPendingCount = 0;
  let shopCompletedCount = 0;
  let shopUnreadCount = 0;
  let shopProductCount = 0;
  let openTicketsCount = 0;
  let unreadTicketMsgs = 0;

  interface RecentTopup {
    id: string;
    orderId: string;
    productName: string;
    gameId: string;
    zoneId: string | null;
    price: number;
    status: string;
    createdAt: Date;
  }

  interface RecentShop {
    id: string;
    code: string;
    customerName: string;
    status: string;
    totalPrice: number;
    paidAmount: number;
    paymentPlan: string;
    createdAt: Date;
    unread: number;
  }

  interface RecentTicket {
    id: string;
    code: string;
    type: string;
    status: string;
    subject: string;
    reporterName: string;
    updatedAt: Date;
    unread: number;
  }

  let recentTopups: RecentTopup[] = [];
  let recentShopOrders: RecentShop[] = [];
  let recentTickets: RecentTicket[] = [];
  const dailyMap = new Map<string, { key: string; label: string; revenue: number; profit: number; count: number }>();

  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400_000);
    const key = jakartaDayKey(d);
    dailyMap.set(key, {
      key,
      label: JAKARTA_LABEL_FMT.format(d),
      revenue: 0,
      profit: 0,
      count: 0,
    });
  }

  try {
    const eightDaysAgo = new Date(now.getTime() - 8 * 86400_000);
    const [
      lockState,
      topupAgg,
      paidCount,
      activeTopupProducts,
      recent7dTopups,
      latestTopups,
      shopAgg,
      shopGroups,
      unreadMsgs,
      activeShopProducts,
      latestShopOrders,
      openTicketCountRow,
      unreadTicketRow,
      latestTickets,
    ] = await Promise.all([
      getEffectiveTopupBalanceState(),
      prisma.topupTransaction.aggregate({
        where: { status: "SUCCESS" },
        _sum: { price: true, cost: true },
        _count: true,
      }),
      prisma.topupTransaction.count({ where: { status: "PAID" } }),
      prisma.topupProduct.findMany({ where: { isActive: true }, select: { originalPrice: true } }),
      prisma.topupTransaction.findMany({
        where: { status: "SUCCESS", createdAt: { gte: eightDaysAgo } },
        select: { price: true, cost: true, createdAt: true },
      }),
      prisma.topupTransaction.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          orderId: true,
          productName: true,
          gameId: true,
          zoneId: true,
          price: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.shopOrder.aggregate({
        where: { status: { not: "DIBATALKAN" }, paidAmount: { gt: 0 } },
        _sum: { paidAmount: true },
        _count: true,
      }),
      prisma.shopOrder.groupBy({
        by: ["status"],
        _count: true,
      }),
      prisma.shopMessage.count({ where: { sender: "BUYER", readByAdmin: false } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.shopOrder.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          code: true,
          customerName: true,
          status: true,
          totalPrice: true,
          paidAmount: true,
          paymentPlan: true,
          createdAt: true,
          _count: { select: { messages: { where: { sender: "BUYER", readByAdmin: false } } } },
        },
      }),
      prisma.supportTicket.count({
        where: { status: { in: ["TERBUKA", "DITANGANI", "MENUNGGU_USER"] } },
      }),
      prisma.ticketMessage.count({ where: { sender: "USER", readByAdmin: false } }),
      prisma.supportTicket.findMany({
        take: 5,
        orderBy: [{ updatedAt: "desc" }],
        select: {
          id: true,
          code: true,
          type: true,
          status: true,
          subject: true,
          reporterName: true,
          updatedAt: true,
          _count: { select: { messages: { where: { sender: "USER", readByAdmin: false } } } },
        },
      }),
    ]);

    digiflazzBalance = lockState.rawBalance;
    lockEnabled = lockState.enabled;
    effectiveBalance = lockState.effectiveBalance;
    topupRevenue = topupAgg._sum.price ?? 0;
    const totalCost = topupAgg._sum.cost ?? 0;
    topupProfit = Math.max(0, topupRevenue - totalCost);
    topupSuccessCount = topupAgg._count;
    topupPaidCount = paidCount;
    topupProductCount = activeTopupProducts.length;
    lockedSkuCount = activeTopupProducts.filter((p) =>
      isProductBalanceLocked(p.originalPrice, lockState)
    ).length;
    recentTopups = latestTopups;

    for (const row of recent7dTopups) {
      const bucket = dailyMap.get(jakartaDayKey(row.createdAt));
      if (bucket) {
        bucket.revenue += row.price;
        bucket.profit += Math.max(0, row.price - (row.cost ?? 0));
        bucket.count += 1;
      }
    }

    shopRevenue = shopAgg._sum.paidAmount ?? 0;
    shopPaidOrdersCount = shopAgg._count;
    shopUnreadCount = unreadMsgs;
    shopProductCount = activeShopProducts;

    for (const grp of shopGroups) {
      if (grp.status === "SELESAI") {
        shopCompletedCount += grp._count;
      } else if (grp.status !== "DIBATALKAN") {
        shopPendingCount += grp._count;
      }
    }

    recentShopOrders = latestShopOrders.map((r) => ({
      id: r.id,
      code: r.code,
      customerName: r.customerName,
      status: r.status,
      totalPrice: r.totalPrice,
      paidAmount: r.paidAmount,
      paymentPlan: r.paymentPlan,
      createdAt: r.createdAt,
      unread: r._count.messages,
    }));

    openTicketsCount = openTicketCountRow;
    unreadTicketMsgs = unreadTicketRow;
    recentTickets = latestTickets.map((t) => ({
      id: t.id,
      code: t.code,
      type: t.type,
      status: t.status,
      subject: t.subject,
      reporterName: t.reporterName,
      updatedAt: t.updatedAt,
      unread: t._count.messages,
    }));
  } catch (error) {
    console.error("[AdminOverview] Database load failed:", error);
    loadFailed = true;
  }

  const dailyBuckets = Array.from(dailyMap.values());
  const maxDailyRev = Math.max(1, ...dailyBuckets.map((b) => b.revenue));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-2">Command center</p>
          <h1 className="mt-1 font-display text-[22px] sm:text-[26px] leading-[1.3] text-ink">
            Ringkasan EterShop
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-flat px-3.5 py-2 flex items-center gap-2.5">
            <Sprite name="gold" size={20} />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-2">Saldo Digiflazz</p>
              <p className="font-mono text-sm font-bold text-ink">
                {digiflazzBalance !== null ? formatRupiah(digiflazzBalance) : "Tidak tersedia"}
              </p>
            </div>
          </div>
          <RefreshBalanceButton isOnline={digiflazzBalance !== null} />
        </div>
      </div>

      <BalanceLockToggle
        enabled={lockEnabled}
        effectiveBalance={effectiveBalance}
        lockedCount={lockedSkuCount}
        totalActiveCount={topupProductCount}
      />

      {loadFailed && (
        <div role="status" className="px-flat bg-redstone-l text-redstone px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <PixelIcon name="warning" size={16} />
          Sebagian data gagal dimuat dari database. Coba muat ulang beberapa saat lagi.
        </div>
      )}

      {/* Primary KPI Grid: Shop + Top-Up */}
      <section aria-label="Metrik utama" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="px-panel p-4 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">Toko Minecraft</span>
            <Sprite name="chest" size={24} />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-ink">{formatRupiah(shopRevenue)}</p>
          <p className="mt-1 text-xs text-ink-2">
            Total uang masuk · {shopPaidOrdersCount} pesanan berbayar
          </p>
          <div className="mt-3 pt-2.5 border-t-2 border-dashed border-[#8C6D46]/30 flex items-center justify-between text-xs">
            <span className="font-semibold text-grass-d">{shopCompletedCount} selesai</span>
            <span className="font-semibold text-gold-d">{shopPendingCount} aktif</span>
          </div>
        </div>

        <div className="px-panel p-4 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">Pesan &amp; Antrean Toko</span>
            <PixelIcon name="chat" size={18} className="text-diamond-d" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-ink">{shopPendingCount}</p>
          <p className="mt-1 text-xs text-ink-2">Pesanan butuh tindak lanjut admin</p>
          <div className="mt-3 pt-2.5 border-t-2 border-dashed border-[#8C6D46]/30 flex items-center justify-between text-xs">
            <span className={shopUnreadCount > 0 ? "font-bold text-redstone" : "text-ink-2"}>
              {shopUnreadCount} chat belum dibaca
            </span>
            <Link href="/admin/shop-orders" className="font-bold text-grass-d hover:underline">
              Kelola &rarr;
            </Link>
          </div>
        </div>

        <div className="px-panel p-4 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">Top-Up Game Sukses</span>
            <Sprite name="diamond" size={24} />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-ink">{formatRupiah(topupRevenue)}</p>
          <p className="mt-1 text-xs text-ink-2">
            Laba bersih est. <strong className="text-grass-d">{formatRupiah(topupProfit)}</strong>
          </p>
          <div className="mt-3 pt-2.5 border-t-2 border-dashed border-[#8C6D46]/30 flex items-center justify-between text-xs">
            <span className="text-ink-2">{topupSuccessCount} transaksi sukses</span>
            <span className={topupPaidCount > 0 ? "font-bold text-gold-d" : "text-ink-2"}>
              {topupPaidCount} pending
            </span>
          </div>
        </div>

        <div className="px-panel p-4 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">Katalog Aktif</span>
            <PixelIcon name="grid" size={18} className="text-grass-d" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-ink">{shopProductCount + topupProductCount}</p>
          <p className="mt-1 text-xs text-ink-2">
            {shopProductCount} produk toko · {topupProductCount} SKU top-up
          </p>
          <div className="mt-3 pt-2.5 border-t-2 border-dashed border-[#8C6D46]/30 flex items-center justify-between text-xs">
            <Link href="/admin/shop-products" className="font-bold text-ink hover:underline">
              Produk Toko
            </Link>
            <Link href="/admin/products" className="font-bold text-grass-d hover:underline">
              SKU Top-Up
            </Link>
          </div>
        </div>
      </section>

      {/* 7-Day Top-Up Revenue Bar Chart (WIB) + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="px-panel p-4 sm:p-5 bg-card lg:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-sm text-ink">Omzet Top-Up 7 Hari Terakhir (WIB)</h2>
              <p className="text-xs text-ink-2 mt-0.5">Akumulasi transaksi berstatus sukses per hari</p>
            </div>
            <Link href="/admin/transactions" className="px-btn px-btn-cream px-btn-sm">
              Log Top-Up
            </Link>
          </div>

          <div className="space-y-2.5">
            {dailyBuckets.map((day) => {
              const pct = Math.round((day.revenue / maxDailyRev) * 100);
              return (
                <div key={day.key} className="grid grid-cols-[72px_1fr_110px] sm:grid-cols-[84px_1fr_130px] items-center gap-3 text-xs">
                  <span className="font-semibold text-ink-2">{day.label}</span>
                  <div className="px-bar">
                    <div
                      className="px-bar-fill transition-all"
                      style={{ width: `${day.revenue > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                  <div className="text-right font-mono">
                    <span className="font-bold text-ink">{formatRupiah(day.revenue)}</span>
                    <span className="block text-[10px] text-ink-2">{day.count} trx</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="px-panel p-4 sm:p-5 bg-card flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-sm text-ink">Aksi Cepat</h2>
            <p className="text-xs text-ink-2 mt-0.5">Jalan pintas operasional harian</p>
            <div className="mt-3 grid grid-cols-1 gap-2">
              <Link href="/admin/shop-orders" className="px-btn justify-between w-full">
                <span>Pesanan Toko Minecraft</span>
                <PixelIcon name="arrow" size={14} />
              </Link>
              <Link href="/admin/tickets" className="px-btn px-btn-cream justify-between w-full">
                <span className="flex items-center gap-2">
                  <span>Pos Bantuan ({openTicketsCount} aktif)</span>
                  {unreadTicketMsgs > 0 && (
                    <span className="px-chip bg-redstone text-white text-[10px]">{unreadTicketMsgs}</span>
                  )}
                </span>
                <PixelIcon name="chat" size={14} />
              </Link>
              <Link href="/admin/pos" className="px-btn px-btn-gold justify-between w-full">
                <span>Kasir Manual (POS)</span>
                <PixelIcon name="bolt" size={14} />
              </Link>
              <Link href="/admin/products" className="px-btn px-btn-cream justify-between w-full">
                <span>Sync Produk Digiflazz</span>
                <PixelIcon name="refresh" size={14} />
              </Link>
              <Link href="/admin/settings/prices" className="px-btn px-btn-cream justify-between w-full">
                <span>Atur Margin &amp; Harga</span>
                <PixelIcon name="tag" size={14} />
              </Link>
              <Link href="/admin/vouchers" className="px-btn px-btn-cream justify-between w-full">
                <span>Kelola Voucher Promo</span>
                <PixelIcon name="gift" size={14} />
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* Dual Recent Tables: Shop Orders & Topup Transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="px-panel p-4 sm:p-5 bg-card">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-sm text-ink">Pesanan Toko Terbaru</h2>
            <Link href="/admin/shop-orders" className="text-xs font-bold text-grass-d hover:underline">
              Lihat semua &rarr;
            </Link>
          </div>
          {recentShopOrders.length === 0 ? (
            <p className="px-flat p-4 text-xs text-ink-2">Belum ada pesanan toko Minecraft.</p>
          ) : (
            <div className="space-y-2">
              {recentShopOrders.map((o) => {
                const st = STATUS_INFO[(o.status as OrderStatus) ?? "MENUNGGU_BAYAR"] ?? {
                  label: o.status,
                  tone: "bg-slot text-ink-2",
                };
                return (
                  <Link
                    key={o.id}
                    href={`/admin/shop-orders?o=${encodeURIComponent(o.code)}`}
                    className="px-flat p-3 flex items-center justify-between gap-3 hover:bg-cream transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-ink">{o.code}</span>
                        <span className={`px-chip ${st.tone}`}>{st.label}</span>
                        {o.unread > 0 && (
                          <span className="px-chip bg-redstone text-white">{o.unread} pesan baru</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-ink-2 truncate">
                        {o.customerName} · {o.paymentPlan}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-xs font-bold text-ink">
                        {o.totalPrice > 0 ? formatRupiah(o.totalPrice) : "Belum diset"}
                      </p>
                      <p className="font-mono text-[10px] text-ink-2">
                        Masuk: {formatRupiah(o.paidAmount)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="px-panel p-4 sm:p-5 bg-card">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-sm text-ink">Transaksi Top-Up Terbaru</h2>
            <Link href="/admin/transactions" className="text-xs font-bold text-grass-d hover:underline">
              Lihat semua &rarr;
            </Link>
          </div>
          {recentTopups.length === 0 ? (
            <p className="px-flat p-4 text-xs text-ink-2">Belum ada transaksi top-up.</p>
          ) : (
            <div className="space-y-2">
              {recentTopups.map((t) => {
                const st = TOPUP_STATUS_META[t.status] ?? { label: t.status, tone: "bg-slot text-ink-2" };
                return (
                  <Link
                    key={t.id}
                    href="/admin/transactions"
                    className="px-flat p-3 flex items-center justify-between gap-3 hover:bg-cream transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-ink">{t.orderId}</span>
                        <span className={`px-chip ${st.tone}`}>{st.label}</span>
                      </div>
                      <p className="mt-1 text-xs text-ink-2 truncate">
                        {t.productName} · ID {t.gameId}{t.zoneId ? ` (${t.zoneId})` : ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-xs font-bold text-ink">{formatRupiah(t.price)}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Support Tickets */}
      <section className="px-panel p-4 sm:p-5 bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-sm text-ink">Tiket Pos Bantuan Terbaru</h2>
            {openTicketsCount > 0 && (
              <span className="px-chip bg-gold-l text-gold-d">{openTicketsCount} aktif</span>
            )}
            {unreadTicketMsgs > 0 && (
              <span className="px-chip bg-redstone text-white">{unreadTicketMsgs} chat baru</span>
            )}
          </div>
          <Link href="/admin/tickets" className="text-xs font-bold text-grass-d hover:underline">
            Kelola semua &rarr;
          </Link>
        </div>
        {recentTickets.length === 0 ? (
          <p className="px-flat p-4 text-xs text-ink-2">Belum ada tiket bantuan, keluhan, atau saran.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {recentTickets.map((t) => {
              const tp = TICKET_TYPE_INFO[(t.type as TicketType) ?? "BANTUAN"] ?? TICKET_TYPE_INFO.BANTUAN;
              const st = TICKET_STATUS_INFO[(t.status as TicketStatus) ?? "TERBUKA"] ?? TICKET_STATUS_INFO.TERBUKA;
              return (
                <Link
                  key={t.id}
                  href={`/admin/tickets?t=${encodeURIComponent(t.code)}`}
                  className="px-flat p-3 flex items-start justify-between gap-3 hover:bg-cream transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-ink">{t.code}</span>
                      <span className={`px-chip text-[10px] ${tp.tone}`}>{tp.short}</span>
                      <span className={`px-chip text-[10px] ${st.tone}`}>{st.label}</span>
                      {t.unread > 0 && (
                        <span className="px-chip bg-redstone text-white text-[10px]">{t.unread} baru</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-ink truncate">{t.subject}</p>
                    <p className="mt-0.5 text-[11px] text-ink-2 truncate">Oleh {t.reporterName}</p>
                  </div>
                  <Sprite name={tp.sprite} size={24} className="shrink-0 mt-0.5" />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
