"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import PremiumInvoice from "@/components/shared/PremiumInvoice";
import { PixelIcon, type PixelIconName } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { PageHero } from "@/components/pixel/PageHero";
import { SavedOrders } from "@/components/chat/SavedOrders";
import { saveOrderHistory } from "@/lib/orderHistory";
import { remainingOf, STATUS_INFO, type OrderStatus } from "@/lib/shopOrderStatus";
import { waLink } from "@/lib/site";
import { formatDate, formatRupiah } from "@/lib/utils";

interface TrackedTopup {
  orderId: string;
  gameId: string;
  zoneId: string | null;
  productName: string;
  price: number;
  status: string;
  digiflazzNote: string | null;
  createdAt: string;
  updatedAt: string;
}

interface TrackedShop {
  code: string;
  status: string;
  paymentPlan: string;
  totalPrice: number;
  paidAmount: number;
  items: { title: string; variant: string | null; qty: number }[];
  hasEmail: boolean;
  createdAt: string;
  updatedAt: string;
}

interface RecoveredOrder {
  code: string;
  token: string;
  label: string;
  status: string;
  totalPrice: number;
  paidAmount: number;
  createdAt: string;
  url: string;
}

function getTopupStepStatus(stepIndex: number, currentStatus: string) {
  if (currentStatus === "FAILED") return stepIndex === 0 ? "completed" : "failed";
  if (currentStatus === "SUCCESS") return "completed";
  if (currentStatus === "PAID") {
    if (stepIndex <= 1) return "completed";
    if (stepIndex === 2) return "processing";
    return "waiting";
  }
  if (currentStatus === "PENDING") return stepIndex === 0 ? "processing" : "waiting";
  return "waiting";
}

function getShopStepStatus(stepIndex: number, currentStatus: string, paidAmount: number) {
  if (currentStatus === "DIBATALKAN") return stepIndex === 0 ? "completed" : "failed";
  if (currentStatus === "SELESAI") return "completed";
  if (currentStatus === "MENUNGGU_PELUNASAN" || currentStatus === "DIPROSES") {
    if (stepIndex <= 1) return "completed";
    if (stepIndex === 2) return "processing";
    return "waiting";
  }
  if (currentStatus === "MENUNGGU_BAYAR") {
    if (stepIndex === 0) return "completed";
    if (stepIndex === 1) return paidAmount > 0 ? "completed" : "processing";
    return "waiting";
  }
  // PERTANYAAN / KONSULTASI
  return stepIndex === 0 ? "processing" : "waiting";
}

export default function TrackUnifiedClient() {
  const searchParams = useSearchParams();
  const initialQueryCode = (searchParams.get("code") || searchParams.get("orderId") || "").trim().toUpperCase();

  const [tab, setTab] = useState<"code" | "recover">("code");
  const [orderCode, setOrderCode] = useState(initialQueryCode);
  const [isLoading, setIsLoading] = useState(Boolean(initialQueryCode));
  const [errorText, setErrorText] = useState("");
  const [topupData, setTopupData] = useState<TrackedTopup | null>(null);
  const [shopData, setShopData] = useState<TrackedShop | null>(null);

  // Shop WA verification state
  const [verifyWa, setVerifyWa] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [unlockedUrl, setUnlockedUrl] = useState<string | null>(null);

  // Recovery form state
  const [recWa, setRecWa] = useState("");
  const [recEmail, setRecEmail] = useState("");
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState("");
  const [recResult, setRecResult] = useState<{ emailSent: boolean; orders: RecoveredOrder[] } | null>(null);

  const runLookup = async (raw: string, cancelledRef?: { current: boolean }) => {
    const cleaned = raw.trim().toUpperCase();
    if (!cleaned) return;
    setIsLoading(true);
    setErrorText("");
    setTopupData(null);
    setShopData(null);
    setUnlockedUrl(null);
    setVerifyError("");

    try {
      const res = await fetch(`/api/track-order?code=${encodeURIComponent(cleaned)}`);
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        kind?: "TOPUP" | "SHOP";
        data?: TrackedTopup | TrackedShop;
      };
      if (cancelledRef?.current) return;
      if (!res.ok) throw new Error(body.error || "Gagal melacak pesanan.");

      if (body.kind === "SHOP" && body.data) {
        setShopData(body.data as TrackedShop);
      } else if (body.data) {
        setTopupData(body.data as TrackedTopup);
      }
    } catch (err: unknown) {
      if (cancelledRef?.current) return;
      setErrorText(err instanceof Error ? err.message : "Gagal melacak pesanan.");
    } finally {
      if (!cancelledRef?.current) setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!initialQueryCode) return;
    const ref = { current: false };
    void runLookup(initialQueryCode, ref);
    return () => {
      ref.current = true;
    };
  }, [initialQueryCode]);

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(orderCode);
  };

  const handleVerifyShopWa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopData) return;
    setVerifying(true);
    setVerifyError("");
    try {
      const res = await fetch("/api/track-order/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "code", code: shopData.code, whatsapp: verifyWa }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        order?: { code: string; token: string; label: string; status: string; url: string };
      };
      if (!res.ok || !body.ok || !body.order) {
        throw new Error(body.error || "Gagal memverifikasi nomor WhatsApp.");
      }
      saveOrderHistory({
        code: body.order.code,
        token: body.order.token,
        label: body.order.label,
        status: body.order.status,
      });
      setUnlockedUrl(body.order.url);
    } catch (err: unknown) {
      setVerifyError(err instanceof Error ? err.message : "Gagal memverifikasi pesanan.");
    } finally {
      setVerifying(false);
    }
  };

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecLoading(true);
    setRecError("");
    setRecResult(null);
    try {
      const res = await fetch("/api/track-order/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "recover", whatsapp: recWa, email: recEmail }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        emailSent?: boolean;
        orders?: RecoveredOrder[];
      };
      if (!res.ok || !body.ok || !body.orders) {
        throw new Error(body.error || "Pesanan tidak ditemukan.");
      }
      for (const o of body.orders) {
        saveOrderHistory({ code: o.code, token: o.token, label: o.label, status: o.status });
      }
      setRecResult({ emailSent: Boolean(body.emailSent), orders: body.orders });
    } catch (err: unknown) {
      setRecError(err instanceof Error ? err.message : "Gagal mencari pesanan.");
    } finally {
      setRecLoading(false);
    }
  };

  const topupSteps: { label: string; icon: PixelIconName }[] = [
    { label: "Pesanan dibuat", icon: "scroll" },
    { label: "Pembayaran diterima", icon: "coin" },
    { label: topupData?.status === "FAILED" ? "Gagal diproses" : "Item terkirim", icon: topupData?.status === "FAILED" ? "alert" : "chest" },
  ];

  const shopSteps: { label: string; icon: PixelIconName }[] = [
    { label: "Pesanan masuk", icon: "scroll" },
    { label: "Pembayaran", icon: "coin" },
    { label: "Dikerjakan", icon: "pickaxe" },
    { label: shopData?.status === "DIBATALKAN" ? "Dibatalkan" : "Selesai", icon: shopData?.status === "DIBATALKAN" ? "alert" : "chest" },
  ];

  const shopStatusInfo = shopData
    ? STATUS_INFO[(shopData.status as OrderStatus) ?? "MENUNGGU_BAYAR"] ?? {
        label: shopData.status,
        hint: "",
        tone: "bg-slot text-ink-2",
      }
    : null;

  return (
    <div className="pb-24 sm:pb-0">
      <PageHero kicker="Quest log" icon="map" title="Lacak pesanan" sprites={["chest", "diamond", "chestGold"]}>
        Pantau status Top-Up Game (TRX- / POS-) maupun Pesanan Jasa &amp; Produk Toko Minecraft (ETR-) dalam satu tempat.
      </PageHero>

      <div className="container mx-auto px-4 pt-10">
        <div className="mx-auto max-w-2xl">
          {/* Tab Switch */}
          <div role="tablist" aria-label="Metode pelacakan" className="mb-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "code"}
              onClick={() => setTab("code")}
              className={`px-slot flex min-h-12 items-center justify-center gap-2 px-3 font-pixel text-base ${tab === "code" ? "is-selected" : ""}`}
            >
              <PixelIcon name="search" size={14} /> Lacak dengan Kode
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "recover"}
              onClick={() => setTab("recover")}
              className={`px-slot flex min-h-12 items-center justify-center gap-2 px-3 font-pixel text-base ${tab === "recover" ? "is-selected" : ""}`}
            >
              <PixelIcon name="mail" size={14} /> Lupa Kode Toko?
            </button>
          </div>

          {tab === "code" ? (
            <form onSubmit={handleTrackSubmit} role="search" className="px-panel p-5">
              <label htmlFor="order-id" className="mb-2 block text-sm font-semibold">
                Nomor / Kode Pesanan
              </label>
              <div className="flex flex-col gap-4 sm:flex-row">
                <input
                  id="order-id"
                  type="text"
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                  placeholder="TRX-..., POS-..., atau ETR-XXXXXX"
                  autoComplete="off"
                  aria-invalid={!!errorText || undefined}
                  aria-describedby={errorText ? "track-error" : undefined}
                  className="px-input font-mono text-base sm:text-lg uppercase placeholder:normal-case"
                />
                <button type="submit" disabled={isLoading || !orderCode.trim()} className="px-btn shrink-0 sm:w-auto">
                  {isLoading ? (
                    <><PixelIcon name="refresh" size={14} className="animate-spin" /> Mencari...</>
                  ) : (
                    <><PixelIcon name="search" size={14} /> Lacak</>
                  )}
                </button>
              </div>
              <p className="mt-2.5 text-xs text-ink-2">
                Bisa pakai nomor invoice Top-Up (<code className="font-mono">TRX-...</code> / <code className="font-mono">POS-...</code>) atau kode Toko Minecraft (<code className="font-mono">ETR-...</code>).
              </p>
              <div aria-live="polite">
                {errorText && (
                  <p id="track-error" className="mt-4 flex items-start gap-2 text-sm font-semibold text-redstone">
                    <PixelIcon name="alert" size={14} className="mt-0.5 shrink-0" /> {errorText}
                  </p>
                )}
              </div>
            </form>
          ) : (
            <form onSubmit={handleRecoverSubmit} className="px-panel p-5 space-y-4">
              <div>
                <h2 className="font-pixel text-xl">Pulihkan Link Pesanan Toko</h2>
                <p className="mt-1 text-xs text-ink-2">
                  Masukkan Nomor WhatsApp dan Email yang kamu isi saat checkout untuk membuka kembali link pesanan <code className="font-mono">ETR-...</code>.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rec-wa" className="mb-1.5 block text-sm font-semibold">Nomor WhatsApp</label>
                  <input
                    id="rec-wa"
                    type="tel"
                    value={recWa}
                    onChange={(e) => setRecWa(e.target.value)}
                    placeholder="081234567890"
                    className="px-input font-mono"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="rec-email" className="mb-1.5 block text-sm font-semibold">Email Checkout</label>
                  <input
                    id="rec-email"
                    type="email"
                    value={recEmail}
                    onChange={(e) => setRecEmail(e.target.value)}
                    placeholder="kamu@email.com"
                    className="px-input"
                    required
                  />
                </div>
              </div>
              <button type="submit" disabled={recLoading} className="px-btn w-full sm:w-auto">
                {recLoading ? (
                  <><PixelIcon name="refresh" size={14} className="animate-spin" /> Mencari pesanan...</>
                ) : (
                  <><PixelIcon name="search" size={14} /> Cari Pesanan Saya</>
                )}
              </button>

              {recError && (
                <p role="alert" className="flex items-start gap-2 text-sm font-semibold text-redstone">
                  <PixelIcon name="alert" size={14} className="mt-0.5 shrink-0" /> {recError}
                </p>
              )}

              {recResult && (
                <div className="px-flat bg-[#E8F5DF] p-4 space-y-3">
                  <p className="text-sm font-bold text-grass-d">
                    {recResult.orders.length} pesanan ditemukan{recResult.emailSent ? " (salinan link juga dikirim ke emailmu)" : ""}:
                  </p>
                  <ul className="space-y-2.5">
                    {recResult.orders.map((o) => {
                      const st = STATUS_INFO[o.status as OrderStatus];
                      return (
                        <li key={o.code}>
                          <Link href={o.url} className="px-slot flex items-center justify-between gap-3 p-3 hover:bg-panel-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-bold">{o.code}</span>
                                {st && <span className={`px-chip text-[11px] font-bold ${st.tone}`}>{st.label}</span>}
                              </div>
                              <p className="mt-1 truncate text-sm font-semibold">{o.label}</p>
                              <p className="text-xs text-ink-2">{formatDate(o.createdAt)}</p>
                            </div>
                            <span className="px-btn px-btn-sm shrink-0">Buka</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="border-t-2 border-dashed border-ink/20 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
                <span>Dulu checkout tanpa mengisi email?</span>
                <a
                  href={waLink("Halo Admin EterShop, saya lupa link/kode pesanan Toko Minecraft saya dan dulu belum mengisi email.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-ink underline underline-offset-2"
                >
                  Minta link ke Admin WA &rarr;
                </a>
              </div>
            </form>
          )}

          {/* TOP-UP RESULT */}
          {topupData && (
            <div key={topupData.orderId} className="px-pop mt-10" aria-live="polite">
              <ol className="px-panel grid grid-cols-3 gap-3 p-5 print-hide" aria-label="Progres pesanan top up">
                {topupSteps.map((s, i) => {
                  const st = getTopupStepStatus(i, topupData.status);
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
                      </span>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-10">
                <PremiumInvoice transaction={topupData} showPrintButton />
              </div>

              {topupData.status === "PENDING" && (
                <div className="px-flat mt-8 flex flex-col gap-4 bg-panel-2 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-pixel text-lg">Menunggu pembayaran</p>
                    <p className="text-sm text-ink-2">Kalau QR sudah kedaluwarsa, buat pesanan baru dari halaman Top Up.</p>
                  </div>
                  <Link href="/topup" className="px-btn shrink-0"><PixelIcon name="qr" size={14} /> Pesan ulang</Link>
                </div>
              )}

              {topupData.status === "FAILED" && (
                <div className="px-flat mt-8 flex flex-col gap-4 bg-redstone-l p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-pixel text-lg">Transaksi gagal</p>
                    <p className="text-sm text-ink-2">Hubungi CS dengan nomor pesanan ini untuk pengecekan atau refund.</p>
                  </div>
                  <a
                    href={waLink(`Halo Admin EterShop, saya ingin bertanya mengenai pesanan saya dengan Order ID: ${topupData.orderId}.\n\nStatus: ${topupData.status}\nProduk: ${topupData.productName}\n\nMohon bantuannya ya!`)}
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

          {/* SHOP ORDER RESULT */}
          {shopData && shopStatusInfo && (
            <div key={shopData.code} className="px-pop mt-10 space-y-6" aria-live="polite">
              <ol className="px-panel grid grid-cols-2 sm:grid-cols-4 gap-3 p-5" aria-label="Progres pesanan toko">
                {shopSteps.map((s, i) => {
                  const st = getShopStepStatus(i, shopData.status, shopData.paidAmount);
                  const cls =
                    st === "completed" ? "is-selected text-grass-d" :
                    st === "failed" ? "bg-redstone-l text-redstone" :
                    st === "processing" ? "text-gold-d" : "text-ink-3";
                  return (
                    <li key={s.label} className="flex flex-col items-center gap-2 text-center">
                      <span className={`px-slot grid h-12 w-12 place-items-center ${cls}`}>
                        <PixelIcon
                          name={st === "processing" ? "refresh" : st === "completed" ? "check" : s.icon}
                          size={20}
                          className={st === "processing" ? "animate-spin [animation-timing-function:steps(8)]" : ""}
                        />
                      </span>
                      <span className={`text-xs ${st === "waiting" ? "text-ink-2" : "font-semibold"}`}>{s.label}</span>
                    </li>
                  );
                })}
              </ol>

              <section className="px-panel p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-ink-2">Pesanan Toko Minecraft</p>
                    <h2 className="font-pixel text-2xl">{shopData.code}</h2>
                  </div>
                  <span className={`px-chip text-xs font-bold ${shopStatusInfo.tone}`}>{shopStatusInfo.label}</span>
                </div>
                {shopStatusInfo.hint && <p className="text-sm text-ink-2">{shopStatusInfo.hint}</p>}

                {shopData.items.length > 0 && (
                  <ul className="px-flat p-3 space-y-1.5 text-sm">
                    {shopData.items.map((item, idx) => (
                      <li key={`${item.title}-${idx}`} className="font-semibold">
                        • {item.title}{item.variant ? ` (${item.variant})` : ""} x{item.qty}
                      </li>
                    ))}
                  </ul>
                )}

                <dl className="grid grid-cols-3 gap-3 border-t-2 border-dashed border-ink/20 pt-3 text-xs sm:text-sm">
                  <div>
                    <dt className="text-ink-2">Total</dt>
                    <dd className="font-bold font-mono">{shopData.totalPrice > 0 ? formatRupiah(shopData.totalPrice) : "Menunggu harga"}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-2">Dibayar</dt>
                    <dd className="font-bold font-mono text-grass-d">{formatRupiah(shopData.paidAmount)}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-2">Sisa</dt>
                    <dd className="font-bold font-mono">{shopData.totalPrice > 0 ? formatRupiah(remainingOf(shopData)) : "-"}</dd>
                  </div>
                </dl>
              </section>

              {/* Unlock full order chat/payment/files link via WA verification */}
              <section className="px-panel bg-gold-l p-5 space-y-3">
                <h3 className="font-pixel text-xl">Buka Halaman Chat, Pembayaran &amp; Hasil</h3>
                {unlockedUrl ? (
                  <div className="space-y-3">
                    <p className="text-sm text-ink-2">
                      Verifikasi berhasil! Pesanan juga sudah disimpan ke perangkat ini.
                    </p>
                    <Link href={unlockedUrl} className="px-btn w-full sm:w-auto">
                      <PixelIcon name="chat" size={14} /> Buka Halaman {shopData.code} &rarr;
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleVerifyShopWa} className="space-y-3">
                    <p className="text-xs text-ink-2">
                      Demi privasi chat dan file hasilmu, masukkan nomor WhatsApp yang dipakai saat memesan untuk membuka link penuh.
                    </p>
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <input
                        type="tel"
                        value={verifyWa}
                        onChange={(e) => setVerifyWa(e.target.value)}
                        placeholder="Nomor WhatsApp saat pesan (08...)"
                        className="px-input font-mono flex-1"
                        required
                      />
                      <button type="submit" disabled={verifying} className="px-btn shrink-0">
                        {verifying ? "Memverifikasi..." : "Buka Pesanan"}
                      </button>
                    </div>
                    {verifyError && (
                      <p role="alert" className="text-xs font-semibold text-redstone flex items-center gap-1.5">
                        <PixelIcon name="alert" size={12} /> {verifyError}
                      </p>
                    )}
                  </form>
                )}
              </section>
            </div>
          )}

          <SavedOrders />

          {!topupData && !shopData && !isLoading && !errorText && tab === "code" && (
            <div className="mt-10 flex flex-col items-center gap-3 text-center text-ink-2">
              <Sprite name="chest" size={72} />
              <p className="text-sm">Simpan kode pesananmu untuk mengecek progres, QR pembayaran, atau file hasil kapan saja.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
