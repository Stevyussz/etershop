"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import PremiumInvoice from "@/components/shared/PremiumInvoice";
import { PixelIcon, type PixelIconName } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { PageHero } from "@/components/pixel/PageHero";
import { SavedOrders } from "@/components/chat/SavedOrders";

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get("orderId") ?? "");
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [orderData, setOrderData] = useState<any>(null);

  // Auto-submit if orderId is pre-filled from URL (e.g. from success page)
  useEffect(() => {
    const prefilledId = searchParams.get("orderId");
    if (prefilledId) {
      fetchOrder(prefilledId);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchOrder = async (id: string) => {
    if (!id.trim()) return;
    if (id.trim().toUpperCase().startsWith("ETR-")) {
      setOrderData(null);
      setErrorText("Pesanan Toko Minecraft (ETR-...) dibuka lewat link pribadinya. Cek daftar di bawah, atau minta link ke admin lewat WhatsApp.");
      return;
    }
    setIsLoading(true);
    setErrorText("");
    setOrderData(null);
    try {
      const res = await fetch(`/api/track-order?orderId=${encodeURIComponent(id.trim())}`);
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Gagal melacak pesanan");
      setOrderData(result.data);
    } catch (error: any) {
      setErrorText(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrder(orderId);
  };

  // Determine Timeline Progress
  // Statuses: PENDING, PAID, SUCCESS, FAILED
  const getStepStatus = (stepIndex: number, currentStatus: string) => {
     if (currentStatus === "FAILED") {
       if (stepIndex === 0) return "completed";
       return "failed"; // The rest are failed
     }
     
     if (currentStatus === "SUCCESS") {
       return "completed";
     }
     
     if (currentStatus === "PAID") {
       if (stepIndex <= 1) return "completed";
       if (stepIndex === 2) return "processing";
       return "waiting";
     }
     
     if (currentStatus === "PENDING") {
       if (stepIndex === 0) return "processing";
       return "waiting";
     }
     
     return "waiting";
  };

  const steps: { label: string; icon: PixelIconName }[] = [
    { label: "Pesanan dibuat", icon: "scroll" },
    { label: "Pembayaran diterima", icon: "coin" },
    { label: orderData?.status === "FAILED" ? "Gagal diproses" : "Item terkirim", icon: orderData?.status === "FAILED" ? "alert" : "chest" },
  ];

  return (
    <div>
    <PageHero kicker="Quest log" icon="map" title="Lacak pesanan" sprites={["chest", "diamond", "chestGold"]}>
      Masukkan nomor pesanan top up (TRX-... atau POS-...). Pesanan dan pertanyaan Toko Minecraft dari perangkat ini muncul di bawah.
    </PageHero>
    <div className="container mx-auto px-4 pt-10">
      <div className="mx-auto max-w-2xl">
        <form onSubmit={handleTrack} role="search" className="px-panel p-5">
          <label htmlFor="order-id" className="mb-2 block text-sm font-semibold">Nomor pesanan</label>
          <div className="flex flex-col gap-4 sm:flex-row">
            <input
              id="order-id"
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value.toUpperCase())}
              placeholder="TRX-1234567890-ABCDEF"
              autoComplete="off"
              aria-invalid={!!errorText || undefined}
              aria-describedby={errorText ? "track-error" : undefined}
              className="px-input font-mono text-lg uppercase placeholder:normal-case"
            />
            <button type="submit" disabled={isLoading || !orderId.trim()} className="px-btn shrink-0 sm:w-auto">
              {isLoading ? (<><PixelIcon name="refresh" size={14} className="animate-spin" /> Mencari...</>) : (<><PixelIcon name="search" size={14} /> Lacak</>)}
            </button>
          </div>
          <div aria-live="polite">
            {errorText && (
              <p id="track-error" className="mt-4 flex items-start gap-2 text-sm font-semibold text-redstone">
                <PixelIcon name="alert" size={14} className="mt-0.5 shrink-0" /> {errorText}
              </p>
            )}
          </div>
        </form>

        <SavedOrders />

        {!orderData && !isLoading && !errorText && (
          <div className="mt-10 flex flex-col items-center gap-3 text-center text-ink-2">
            <Sprite name="chest" size={72} />
            <p className="text-sm">Nomor pesanan juga bisa dibuka langsung dari link di halaman hasil transaksi.</p>
          </div>
        )}

        {orderData && (
          <div key={orderData.orderId} className="px-pop mt-10" aria-live="polite">
            <ol className="px-panel grid grid-cols-3 gap-3 p-5 print-hide" aria-label="Progres pesanan">
              {steps.map((s, i) => {
                const st = getStepStatus(i, orderData.status);
                const cls =
                  st === "completed" ? "is-selected text-grass-d" :
                  st === "failed" ? "bg-redstone-l text-redstone" :
                  st === "processing" ? "text-gold-d" : "text-ink-3";
                return (
                  <li key={s.label} className="flex flex-col items-center gap-2 text-center">
                    <span className={`px-slot grid h-14 w-14 place-items-center ${cls}`}>
                      <PixelIcon
                        name={st === "processing" ? "refresh" : st === "completed" ? "check" : s.icon}
                        size={22}
                        className={st === "processing" ? "animate-spin [animation-timing-function:steps(8)]" : ""}
                      />
                    </span>
                    <span className={`text-xs sm:text-sm ${st === "waiting" ? "text-ink-2" : "font-semibold"}`}>
                      {s.label}
                      <span className="sr-only">: {st === "completed" ? "selesai" : st === "processing" ? "sedang berjalan" : st === "failed" ? "gagal" : "menunggu"}</span>
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="mt-10">
              <PremiumInvoice transaction={orderData} showPrintButton />
            </div>

            {orderData.status === "PENDING" && (
              <div className="px-flat mt-8 flex flex-col gap-4 bg-panel-2 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-pixel text-lg">Menunggu pembayaran</p>
                  <p className="text-sm text-ink-2">Kalau QR sudah kedaluwarsa, buat pesanan baru dari halaman Top Up.</p>
                </div>
                <Link href="/topup" className="px-btn shrink-0"><PixelIcon name="qr" size={14} /> Pesan ulang</Link>
              </div>
            )}

            {orderData.status === "FAILED" && (
              <div className="px-flat mt-8 flex flex-col gap-4 bg-redstone-l p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-pixel text-lg">Transaksi gagal</p>
                  <p className="text-sm text-ink-2">Hubungi CS dengan nomor pesanan ini untuk pengecekan atau refund.</p>
                </div>
                <a
                  href={`https://wa.me/6285175224481?text=${encodeURIComponent(`Halo Admin EterShop, saya ingin bertanya mengenai pesanan saya dengan Order ID: ${orderData.orderId}.\n\nStatus: ${orderData.status}\nProduk: ${orderData.productName}\n\nMohon bantuannya ya!`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-btn shrink-0"
                >
                  <PixelIcon name="chat" size={14} /> Chat CS
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense>
      <TrackOrderContent />
    </Suspense>
  );
}
