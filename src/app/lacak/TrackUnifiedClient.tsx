"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import PremiumInvoice from "@/components/shared/PremiumInvoice";
import { PixelIcon, type PixelIconName } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { PageHero } from "@/components/pixel/PageHero";
import { SavedOrders } from "@/components/chat/SavedOrders";
import { SavedTickets } from "@/components/ticket/SavedTickets";
import { saveOrderHistory } from "@/lib/orderHistory";
import { saveTicketHistory } from "@/lib/ticketHistory";
import { remainingOf, STATUS_INFO, type OrderStatus } from "@/lib/shopOrderStatus";
import {
  TICKET_PRIORITY_INFO,
  TICKET_STATUS_INFO,
  TICKET_TYPE_INFO,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticketStatus";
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

interface TrackedTicket {
  code: string;
  type: string;
  priority: string;
  status: string;
  subject: string;
  orderCode: string | null;
  hasEmail: boolean;
  createdAt: string;
  updatedAt: string;
}

interface RecoveredTicket {
  code: string;
  token: string;
  subject: string;
  type: string;
  status: string;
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

function getTicketStepStatus(stepIndex: number, currentStatus: string) {
  if (currentStatus === "SELESAI" || currentStatus === "DITUTUP") return "completed";
  if (currentStatus === "DITANGANI" || currentStatus === "MENUNGGU_USER") {
    if (stepIndex === 0) return "completed";
    if (stepIndex === 1) return "processing";
    return "waiting";
  }
  return stepIndex === 0 ? "processing" : "waiting";
}

function WaUnlockSection({
  heading,
  hint,
  code,
  ctaLabel,
  placeholder,
  unlockedUrl,
  verifyWa,
  verifying,
  verifyError,
  onWaChange,
  onSubmit,
}: {
  heading: string;
  hint: string;
  code: string;
  ctaLabel: string;
  placeholder: string;
  unlockedUrl: string | null;
  verifyWa: string;
  verifying: boolean;
  verifyError: string;
  onWaChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <section className="px-panel bg-gold-l p-5 space-y-3">
      <h3 className="font-pixel text-xl">{heading}</h3>
      {unlockedUrl ? (
        <div className="space-y-3">
          <p className="text-sm text-ink-2">
            Verifikasi berhasil! Data juga sudah disimpan ke perangkat ini.
          </p>
          <Link href={unlockedUrl} className="px-btn w-full sm:w-auto">
            <PixelIcon name="chat" size={14} /> Buka Halaman {code} &rarr;
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <p className="text-xs text-ink-2">{hint}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="tel"
              value={verifyWa}
              onChange={(e) => onWaChange(e.target.value)}
              placeholder={placeholder}
              className="px-input font-mono flex-1"
              required
            />
            <button type="submit" disabled={verifying} className="px-btn shrink-0">
              {verifying ? "Memverifikasi..." : ctaLabel}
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
  );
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
  const [ticketData, setTicketData] = useState<TrackedTicket | null>(null);

  // Shop / Ticket WA verification state
  const [verifyWa, setVerifyWa] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [unlockedUrl, setUnlockedUrl] = useState<string | null>(null);
  const [unlockedTicketUrl, setUnlockedTicketUrl] = useState<string | null>(null);

  // Recovery form state
  const [recWa, setRecWa] = useState("");
  const [recEmail, setRecEmail] = useState("");
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState("");
  const [recResult, setRecResult] = useState<{
    emailSent: boolean;
    orders: RecoveredOrder[];
    tickets: RecoveredTicket[];
  } | null>(null);

  const runLookup = async (raw: string, cancelledRef?: { current: boolean }) => {
    const cleaned = raw.trim().toUpperCase();
    if (!cleaned) return;
    setIsLoading(true);
    setErrorText("");
    setTopupData(null);
    setShopData(null);
    setTicketData(null);
    setUnlockedUrl(null);
    setUnlockedTicketUrl(null);
    setVerifyError("");

    try {
      const res = await fetch(`/api/track-order?code=${encodeURIComponent(cleaned)}`);
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        kind?: "TOPUP" | "SHOP" | "TICKET";
        data?: TrackedTopup | TrackedShop | TrackedTicket;
      };
      if (cancelledRef?.current) return;
      if (!res.ok) throw new Error(body.error || "Gagal melacak pesanan.");

      if (body.kind === "SHOP" && body.data) {
        setShopData(body.data as TrackedShop);
      } else if (body.kind === "TICKET" && body.data) {
        setTicketData(body.data as TrackedTicket);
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

  const handleVerifyCodeWa = async (code: string, e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setVerifyError("");
    try {
      const res = await fetch("/api/track-order/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "code", code, whatsapp: verifyWa }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        kind?: "SHOP" | "TICKET";
        error?: string;
        order?: { code: string; token: string; label: string; status: string; url: string };
        ticket?: { code: string; token: string; subject: string; type: string; status: string; url: string };
      };
      if (!res.ok || !body.ok) {
        throw new Error(body.error || "Gagal memverifikasi nomor WhatsApp.");
      }
      if (body.kind === "TICKET" && body.ticket) {
        saveTicketHistory({
          code: body.ticket.code,
          token: body.ticket.token,
          subject: body.ticket.subject,
          type: body.ticket.type,
          status: body.ticket.status,
        });
        setUnlockedTicketUrl(body.ticket.url);
      } else if (body.order) {
        saveOrderHistory({
          code: body.order.code,
          token: body.order.token,
          label: body.order.label,
          status: body.order.status,
        });
        setUnlockedUrl(body.order.url);
      } else {
        throw new Error("Respon verifikasi tidak lengkap.");
      }
    } catch (err: unknown) {
      setVerifyError(err instanceof Error ? err.message : "Gagal memverifikasi nomor WhatsApp.");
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
        tickets?: RecoveredTicket[];
      };
      if (!res.ok || !body.ok) {
        throw new Error(body.error || "Pesanan atau tiket tidak ditemukan.");
      }
      const orders = body.orders ?? [];
      const tickets = body.tickets ?? [];
      for (const o of orders) {
        saveOrderHistory({ code: o.code, token: o.token, label: o.label, status: o.status });
      }
      for (const t of tickets) {
        saveTicketHistory({ code: t.code, token: t.token, subject: t.subject, type: t.type, status: t.status });
      }
      setRecResult({ emailSent: Boolean(body.emailSent), orders, tickets });
    } catch (err: unknown) {
      setRecError(err instanceof Error ? err.message : "Gagal mencari data.");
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

  const ticketSteps: { label: string; icon: PixelIconName }[] = [
    { label: "Tiket masuk", icon: "scroll" },
    { label: "Ditangani admin", icon: "chat" },
    {
      label: ticketData?.status === "DITUTUP" ? "Ditutup" : "Selesai",
      icon: ticketData?.status === "DITUTUP" ? "shield" : "check",
    },
  ];

  const ticketStatusInfo = ticketData
    ? TICKET_STATUS_INFO[(ticketData.status as TicketStatus) ?? "TERBUKA"] ?? TICKET_STATUS_INFO.TERBUKA
    : null;
  const ticketTypeInfo = ticketData
    ? TICKET_TYPE_INFO[(ticketData.type as TicketType) ?? "BANTUAN"] ?? TICKET_TYPE_INFO.BANTUAN
    : null;
  const ticketPriorityInfo = ticketData
    ? TICKET_PRIORITY_INFO[(ticketData.priority as TicketPriority) ?? "NORMAL"] ?? TICKET_PRIORITY_INFO.NORMAL
    : null;

  return (
    <div className="pb-24 sm:pb-0">
      <PageHero kicker="Quest log" icon="map" title="Lacak pesanan" sprites={["chest", "diamond", "chestGold"]}>
        Pantau status Top-Up Game (TRX- / POS-), Pesanan Toko Minecraft (ETR-), maupun Tiket Pos Bantuan (TKT-) dalam satu tempat.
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
              <PixelIcon name="mail" size={14} /> Lupa Kode / Tiket?
            </button>
          </div>

          {tab === "code" ? (
            <form onSubmit={handleTrackSubmit} role="search" className="px-panel p-5">
              <label htmlFor="order-id" className="mb-2 block text-sm font-semibold">
                Nomor Pesanan / Kode Tiket
              </label>
              <div className="flex flex-col gap-4 sm:flex-row">
                <input
                  id="order-id"
                  type="text"
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                  placeholder="TRX-..., POS-..., ETR-..., atau TKT-..."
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
                Mendukung Top-Up (<code className="font-mono">TRX-...</code> / <code className="font-mono">POS-...</code>), Pesanan Toko (<code className="font-mono">ETR-...</code>), dan Tiket Bantuan (<code className="font-mono">TKT-...</code>).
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
                <h2 className="font-pixel text-xl">Pulihkan Link Pesanan &amp; Tiket</h2>
                <p className="mt-1 text-xs text-ink-2">
                  Masukkan Nomor WhatsApp dan Email yang kamu isi saat checkout atau buat tiket untuk membuka kembali link <code className="font-mono">ETR-...</code> atau <code className="font-mono">TKT-...</code>.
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
                <div className="px-flat bg-[#E8F5DF] p-4 space-y-4">
                  <p className="text-sm font-bold text-grass-d">
                    {recResult.orders.length + recResult.tickets.length} data ditemukan{recResult.emailSent ? " (salinan link juga dikirim ke emailmu)" : ""}:
                  </p>
                  {recResult.orders.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2">Pesanan Toko</p>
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
                  {recResult.tickets.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2">Tiket Pos Bantuan</p>
                      <ul className="space-y-2.5">
                        {recResult.tickets.map((t) => {
                          const tp = TICKET_TYPE_INFO[t.type as TicketType];
                          const st = TICKET_STATUS_INFO[t.status as TicketStatus];
                          return (
                            <li key={t.code}>
                              <Link href={t.url} className="px-slot flex items-center justify-between gap-3 p-3 hover:bg-panel-2">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs font-bold">{t.code}</span>
                                    {tp && <span className={`px-chip text-[11px] font-bold ${tp.tone}`}>{tp.short}</span>}
                                    {st && <span className={`px-chip text-[11px] font-bold ${st.tone}`}>{st.label}</span>}
                                  </div>
                                  <p className="mt-1 truncate text-sm font-semibold">{t.subject}</p>
                                  <p className="text-xs text-ink-2">{formatDate(t.createdAt)}</p>
                                </div>
                                <span className="px-btn px-btn-sm shrink-0">Buka</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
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
              <WaUnlockSection
                heading="Buka Halaman Chat, Pembayaran & Hasil"
                hint="Demi privasi chat dan file hasilmu, masukkan nomor WhatsApp yang dipakai saat memesan untuk membuka link penuh."
                code={shopData.code}
                ctaLabel="Buka Pesanan"
                placeholder="Nomor WhatsApp saat pesan (08...)"
                unlockedUrl={unlockedUrl}
                verifyWa={verifyWa}
                verifying={verifying}
                verifyError={verifyError}
                onWaChange={setVerifyWa}
                onSubmit={(e) => void handleVerifyCodeWa(shopData.code, e)}
              />
            </div>
          )}

          {/* SUPPORT TICKET RESULT */}
          {ticketData && ticketStatusInfo && ticketTypeInfo && ticketPriorityInfo && (
            <div key={ticketData.code} className="px-pop mt-10 space-y-6" aria-live="polite">
              <ol className="px-panel grid grid-cols-3 gap-3 p-5" aria-label="Progres tiket bantuan">
                {ticketSteps.map((s, i) => {
                  const st = getTicketStepStatus(i, ticketData.status);
                  const cls =
                    st === "completed" ? "is-selected text-grass-d" :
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
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-ink-2">Tiket Pos Bantuan</p>
                    <h2 className="font-pixel text-2xl">{ticketData.code}</h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-chip text-xs font-bold ${ticketTypeInfo.tone}`}>{ticketTypeInfo.short}</span>
                    <span className={`px-chip text-xs font-bold ${ticketPriorityInfo.tone}`}>{ticketPriorityInfo.label}</span>
                    <span className={`px-chip text-xs font-bold ${ticketStatusInfo.tone}`}>{ticketStatusInfo.label}</span>
                  </div>
                </div>
                <p className="font-semibold text-base text-ink">{ticketData.subject}</p>
                <p className="text-sm text-ink-2">{ticketStatusInfo.hint}</p>
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 border-t-2 border-dashed border-ink/20 pt-3 text-xs">
                  <div>
                    <dt className="text-ink-2">Dibuat</dt>
                    <dd className="font-semibold text-ink">{formatDate(ticketData.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-2">Pembaruan</dt>
                    <dd className="font-semibold text-ink">{formatDate(ticketData.updatedAt)}</dd>
                  </div>
                  {ticketData.orderCode && (
                    <div>
                      <dt className="text-ink-2">Order Terkait</dt>
                      <dd className="font-mono font-bold text-ink">{ticketData.orderCode}</dd>
                    </div>
                  )}
                </dl>
              </section>

              <WaUnlockSection
                heading="Buka Halaman Chat & Penanganan Tiket"
                hint="Demi privasi percakapan dan lampiran, masukkan nomor WhatsApp yang kamu gunakan saat membuat tiket."
                code={ticketData.code}
                ctaLabel="Buka Tiket"
                placeholder="Nomor WhatsApp pelapor (08...)"
                unlockedUrl={unlockedTicketUrl}
                verifyWa={verifyWa}
                verifying={verifying}
                verifyError={verifyError}
                onWaChange={setVerifyWa}
                onSubmit={(e) => void handleVerifyCodeWa(ticketData.code, e)}
              />
            </div>
          )}

          <SavedOrders />
          <SavedTickets />

          {!topupData && !shopData && !ticketData && !isLoading && !errorText && tab === "code" && (
            <div className="mt-10 flex flex-col items-center gap-3 text-center text-ink-2">
              <Sprite name="chest" size={72} />
              <p className="text-sm">Simpan kode pesanan atau tiketmu untuk mengecek progres, chat admin, dan file kapan saja.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
