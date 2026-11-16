/**
 * @file src/app/topup/success/page.tsx
 * @description Post-payment result page — shows real status from DB.
 *
 * Handles all 4 possible transaction statuses:
 * - SUCCESS → Show SN, order details, celebration UI
 * - PAID    → Payment done, Digiflazz still processing (polling active)
 * - PENDING → Payment not yet confirmed by Midtrans
 * - FAILED  → Topup failed, show CS contact
 *
 * Auto-refreshes every 5 seconds when status is PAID/PENDING
 * until it resolves to SUCCESS or FAILED.
 */

import Link from "next/link";
import prisma from "@/lib/prisma";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import AutoRefresh from "./AutoRefresh";
import RefreshButton from "./RefreshButton";
import PremiumInvoice from "@/components/shared/PremiumInvoice";

interface PageProps {
  searchParams: Promise<{ order_id?: string; pending?: string }>;
}

// CRITICAL: Disable all caching on this page.
// window.location.reload() on the client must always hit a FRESH server render
// that reads the latest transaction status from the database.
export const dynamic = "force-dynamic";

export default async function TopupSuccessPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const orderId = params.order_id;

  // Fetch real transaction from DB
  let transaction = null;
  if (orderId) {
    try {
      transaction = await prisma.topupTransaction.findUnique({
        where: { orderId },
        select: {
          orderId: true,
          productName: true,
          price: true,
          gameId: true,
          zoneId: true,
          status: true,
          digiflazzNote: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch {
      // DB error — show neutral UI
    }
  }

  // Never show success without a real transaction record
  const status = transaction?.status ?? "PENDING";
  const isSuccess = status === "SUCCESS";
  const isFailed = status === "FAILED";
  const isProcessing = status === "PAID"; // Payment done, awaiting Digiflazz
  const isPending = status === "PENDING"; // Payment not confirmed yet
  const isWaiting = isProcessing || isPending;

  // Auto-refresh the page every 5s while waiting for topup resolution
  const shouldAutoRefresh = isWaiting;

  const statusConfig = {
    SUCCESS: { sprite: "chestGold" as const, title: "Quest selesai!", desc: "Item sudah terkirim ke akunmu. Cek di dalam game.", bar: 3, tone: "bg-[#E8F5DF]" },
    PAID: { sprite: "diamond" as const, title: "Item sedang dikirim", desc: "Pembayaran diterima. Sistem sedang mengirim item ke akunmu.", bar: 2, tone: "bg-gold-l" },
    PENDING: { sprite: "chest" as const, title: "Menunggu konfirmasi bayar", desc: "Kalau kamu sudah bayar, status berubah otomatis dalam beberapa detik.", bar: 1, tone: "bg-panel" },
    FAILED: { sprite: "chestOpen" as const, title: "Transaksi gagal", desc: "Ada kendala saat memproses pesanan. Admin akan bantu cek atau proses refund.", bar: 3, tone: "bg-redstone-l" },
  };

  const cfg = statusConfig[status as keyof typeof statusConfig] ?? statusConfig.PENDING;

  return (
    <div className="container mx-auto px-4 pt-12">
      {shouldAutoRefresh && orderId && <AutoRefresh orderId={orderId} intervalMs={1500} />}

      <div className="mx-auto max-w-xl">
        <section className={`px-panel ${cfg.tone} p-6 text-center md:p-8`} aria-live="polite">
          <div className="px-slot mx-auto grid h-28 w-28 place-items-center">
            <span style={isProcessing ? { animation: "px-bob 600ms steps(2) infinite" } : undefined}>
              <Sprite name={cfg.sprite} size={72} />
            </span>
          </div>
          <h1 className="px-title px-title-shadow mt-6 text-4xl print-hide">{cfg.title}</h1>
          <p className="mx-auto mt-3 max-w-md text-ink-2 print-hide">{cfg.desc}</p>

          <div className="mx-auto mt-6 max-w-sm print-hide">
            <div className={`px-bar ${isFailed ? "" : "px-bar-gold"}`} role="progressbar" aria-label="Status pesanan" aria-valuemin={0} aria-valuemax={3} aria-valuenow={cfg.bar}>
              <span style={{ width: `${(cfg.bar / 3) * 100}%`, ...(isFailed ? { background: "repeating-linear-gradient(90deg,#B8322A 0 14px,#8C241E 14px 16px)" } : {}) }} />
            </div>
            <ol className="mt-2 grid grid-cols-3 text-xs text-ink-2">
              <li className={cfg.bar >= 1 ? "font-semibold text-ink" : ""}>Dipesan</li>
              <li className={cfg.bar >= 2 ? "font-semibold text-ink" : ""}>Dibayar</li>
              <li className={cfg.bar >= 3 ? "font-semibold text-ink" : ""}>{isFailed ? "Gagal" : "Terkirim"}</li>
            </ol>
          </div>
        </section>

        {!transaction && (
          <p className="px-flat mt-8 flex items-start gap-3 bg-panel-2 p-4 text-sm print-hide">
            <PixelIcon name="info" size={16} className="mt-0.5 shrink-0" />
            <span>Data pesanan belum ketemu. Cek nomor pesananmu di <Link href="/topup/track" className="font-semibold underline underline-offset-4">Lacak Pesanan</Link>, atau hubungi admin kalau kamu sudah bayar.</span>
          </p>
        )}

        <div className="mt-10">
          <PremiumInvoice transaction={transaction} showPrintButton={isSuccess || isFailed} />
        </div>

        {transaction && (
          <div className="mt-8 space-y-4 print-hide">
            {isProcessing && (
              <p className="px-flat flex items-start gap-3 bg-gold-l p-4 text-sm">
                <PixelIcon name="warning" size={16} className="mt-0.5 shrink-0 text-gold-d" />
                <span><strong>Jangan tutup halaman ini dulu.</strong> Halaman akan berubah sendiri begitu item terkirim.</span>
              </p>
            )}
            {isPending && (
              <div className="space-y-4">
                <p className="px-flat flex items-start gap-3 bg-panel-2 p-4 text-sm">
                  <PixelIcon name="info" size={16} className="mt-0.5 shrink-0" />
                  <span>Status belum terbaca. Konfirmasi dari bank atau e-wallet kadang tertunda 1 sampai 3 menit.</span>
                </p>
                <RefreshButton />
              </div>
            )}
            {isFailed && (
              <div className="px-flat space-y-4 bg-redstone-l p-4">
                <p className="text-sm"><strong>Tenang, ini kami bantu sampai beres.</strong> Kirim nomor pesanan ke admin untuk dicek manual atau diproses refund.</p>
                <a
                  href={`https://wa.me/6285175224481?text=${encodeURIComponent(`Halo Admin EterShop, saya ingin bertanya mengenai pesanan saya dengan Order ID: ${transaction.orderId}.\n\nStatus: GAGAL\nProduk: ${transaction.productName}\n\nMohon bantuannya ya untuk pengecekan!`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-btn w-full"
                >
                  <PixelIcon name="chat" size={16} /> Hubungi CS via WhatsApp
                </a>
              </div>
            )}
          </div>
        )}

        {!isWaiting && (
          <div className="mt-10 flex flex-col gap-4 sm:flex-row print-hide">
            <Link href="/topup" className="px-btn flex-1"><PixelIcon name="bolt" size={16} /> Top up lagi</Link>
            <Link href="/" className="px-btn px-btn-cream flex-1"><PixelIcon name="home" size={16} /> Beranda</Link>
          </div>
        )}
        {orderId && !isWaiting && (
          <p className="mt-6 text-center print-hide">
            <Link href={`/topup/track?orderId=${encodeURIComponent(orderId)}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink-2 underline underline-offset-4 hover:text-ink">
              <PixelIcon name="map" size={14} /> Lacak pesanan ini
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
