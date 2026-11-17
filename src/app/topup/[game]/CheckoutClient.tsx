/**
 * @file src/app/topup/[game]/CheckoutClient.tsx
 * @description Checkout for one game/brand as a 3-step quest. Midtrans Core API QRIS, headless.
 * Payment, polling, voucher and nickname logic are unchanged from the previous version.
 */

"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { track } from "@/lib/track";
import { useRouter } from "next/navigation";
import { formatRupiah, slugifyBrand } from "@/lib/utils";
// @ts-ignore
import type { TopupProduct, GameConfig } from "@prisma/client";
import { validateVoucher } from "@/app/admin/vouchers/voucher-actions";
import { validateNickname } from "./validator-actions";
import { QRCodeCanvas } from "qrcode.react";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite, type SpriteName } from "@/components/pixel/PixelArt";
import { PixelDialog } from "@/components/pixel/PixelDialog";
import { PixelCover } from "@/components/pixel/PixelCover";
import { achievement } from "@/lib/toastStore";

// ─────────────────────────────────────────────
// TYPES & CONSTANTS
// ─────────────────────────────────────────────

interface CheckoutClientProps {
  products: TopupProduct[];
  brand: string;
  config?: GameConfig | null;
}

interface QrisData {
  orderId: string;
  qrString: string;
  qrImageUrl: string;
  expiredAt: string;
  amount: number;
}

/** Games that require a Zone/Server ID in addition to the player's Game ID. */
const GAMES_REQUIRING_ZONE_ID = new Set(["MOBILE LEGENDS", "MAGIC CHESS", "ARENA OF VALOR"]);

/** Curated hero/background metadata for known game brands. */
const GAME_DISPLAY_META: Record<string, { img: string; title: string; ctg: string; bg: string; dev: string }> = {
  "MOBILE LEGENDS": { img: "/games/mobile-legends.png", title: "Mobile Legends", ctg: "MOBA", bg: "/games/promo_ml.png", dev: "Moonton" },
  "FREE FIRE": { img: "/games/free-fire.png", title: "Free Fire", ctg: "Battle Royale", bg: "/games/promo_ff.png", dev: "Garena" },
  "VALORANT": { img: "/games/valorant.png", title: "Valorant", ctg: "FPS", bg: "/games/promo_valo.png", dev: "Riot Games" },
  "GENSHIN IMPACT": { img: "", title: "Genshin Impact", ctg: "RPG", bg: "", dev: "HoYoverse" },
  "PUBG MOBILE": { img: "", title: "PUBG Mobile", ctg: "Battle Royale", bg: "", dev: "Krafton" },
};

function resolveCheckoutMeta(brand: string, category?: string) {
  const key = brand.trim().toUpperCase();
  const curated = GAME_DISPLAY_META[key];
  let defaultDev = "Layanan digital";
  if (category === "Pulsa") defaultDev = "Operator seluler";
  else if (category === "PLN") defaultDev = "Listrik prabayar";
  else if (category === "E-Money") defaultDev = "Dompet digital";

  return {
    slug: slugifyBrand(brand),
    img: curated?.img ?? "",
    title: curated?.title ?? brand,
    ctg: curated?.ctg ?? (category || "Games"),
    bg: curated?.bg ?? "",
    dev: curated?.dev ?? defaultDev,
  };
}

function spriteForTopup(category: string): SpriteName {
  if (category === "PLN") return "torch";
  if (category === "Pulsa") return "monitor";
  if (category === "E-Money") return "gold";
  if (category === "Voucher") return "chestGold";
  return "diamond";
}

// ─────────────────────────────────────────────
// QRIS COUNTDOWN
// ─────────────────────────────────────────────
function QrisCountdown({ expiredAt, onExpire }: { expiredAt: string; onExpire: () => void }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const calc = () => {
      const ms = new Date(expiredAt).getTime() - Date.now();
      const secs = Math.max(0, Math.floor(ms / 1000));
      setRemaining(secs);
      if (secs === 0) onExpire();
    };
    calc();
    const t = setInterval(calc, 1000);
    return () => clearInterval(t);
  }, [expiredAt, onExpire]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const pct = Math.max(0, (remaining / (15 * 60)) * 100);
  const isUrgent = remaining < 120;

  return (
    <div className="w-full">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm text-ink-2">
          <PixelIcon name="clock" size={14} /> QR berlaku
        </span>
        <span className={`font-sans font-extrabold text-xl tabular ${isUrgent ? "text-redstone" : "text-ink"}`} aria-label={`Sisa ${mins} menit ${secs} detik`}>
          {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
        </span>
      </div>
      <div className={`px-bar ${isUrgent ? "" : "px-bar-gold"}`} aria-hidden="true">
        <span style={{ width: `${pct}%`, ...(isUrgent ? { background: "repeating-linear-gradient(90deg,#B8322A 0 14px,#8C241E 14px 16px)" } : {}) }} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// QRIS MODAL
// ─────────────────────────────────────────────
function QrisModal({
  qrisData,
  onClose,
  onSuccess,
}: {
  qrisData: QrisData;
  onClose: () => void;
  onSuccess: (orderId: string) => void;
}) {
  const [pollStatus, setPollStatus] = useState<"polling" | "paid" | "expired">("polling");
  const pollRef = useRef<NodeJS.Timeout | null>(null);
  const MAX_POLLS = 225; // 225 x 2s = 7.5 min safety cut-off (QR lasts 15 min)

  const stopPolling = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
  }, []);

  const handleExpire = useCallback(() => {
    stopPolling();
    setPollStatus("expired");
  }, [stopPolling]);

  const downloadQR = () => {
    const canvas = document.getElementById("qris-canvas") as HTMLCanvasElement;
    if (canvas) {
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `QRIS-${qrisData.orderId}.png`;
      a.click();
    }
  };

  useEffect(() => {
    let count = 0;
    const poll = async () => {
      try {
        const res = await fetch(`/api/check-payment-status?order_id=${qrisData.orderId}&t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const st: string = data.status;
          if (st === "PAID" || st === "SUCCESS") {
            stopPolling();
            setPollStatus("paid");
            setTimeout(() => onSuccess(qrisData.orderId), 1000);
          } else if (st === "FAILED") {
            // Payment received but provider rejected: route to the result page (FAILED receipt + CS contact)
            stopPolling();
            setPollStatus("expired");
            setTimeout(() => onSuccess(qrisData.orderId), 1000);
          }
        }
      } catch {
        // ignore network blips
      }
      count += 1;
      if (count >= MAX_POLLS) {
        stopPolling();
        setPollStatus("expired");
      }
    };
    const delayTimer = setTimeout(() => {
      pollRef.current = setInterval(poll, 2000);
    }, 3000);
    return () => {
      clearTimeout(delayTimer);
      stopPolling();
    };
  }, [qrisData.orderId, stopPolling, onSuccess]);

  return (
    <PixelDialog open onClose={onClose} labelledBy="qris-title" closeOnEscape={pollStatus !== "paid"} align="bottom" className="w-full max-w-sm">
      <div className="px-panel flex max-h-[92vh] flex-col">
        <div className="flex items-center justify-between gap-3 bg-gold px-4 py-2">
          <h2 id="qris-title" className="flex items-center gap-2 font-pixel text-xl text-ink">
            <PixelIcon name="qr" size={18} /> Bayar dengan QRIS
          </h2>
          {pollStatus !== "paid" && (
            <button type="button" onClick={onClose} aria-label="Tutup pembayaran" className="grid h-11 w-11 place-items-center text-ink hover:bg-black/10">
              <PixelIcon name="close" size={14} />
            </button>
          )}
        </div>

        <div className="overflow-y-auto px-5 pb-5 pt-5">
          <div className="px-slot flex items-center justify-between px-4 py-3">
            <span className="text-sm text-ink-2">Total bayar</span>
            <span className="font-sans font-extrabold text-2xl tabular">{formatRupiah(qrisData.amount)}</span>
          </div>

          <div className="relative mx-auto mt-6 grid h-[256px] w-[256px] place-items-center bg-white" style={{ boxShadow: "0 0 0 3px #2E2216" }}>
            {qrisData.qrString ? (
              <QRCodeCanvas
                id="qris-canvas"
                value={qrisData.qrString}
                size={228}
                level="Q"
                includeMargin={false}
                imageSettings={{ src: "/payment/qris.png", x: undefined, y: undefined, height: 48, width: 90, excavate: true }}
              />
            ) : (
              <p className="p-6 text-center text-sm text-ink-2">QR gagal dimuat. Pastikan channel QRIS sudah aktif, lalu buat pesanan baru.</p>
            )}

            {pollStatus === "paid" && (
              <div className="absolute inset-0 grid place-items-center bg-[#E8F5DF]/95 text-center">
                <div>
                  <Sprite name="chestGold" size={72} />
                  <p className="mt-3 font-pixel text-xl text-grass-d">Pembayaran diterima!</p>
                  <p className="text-sm text-ink-2">Mengalihkan ke status pesanan...</p>
                </div>
              </div>
            )}
            {pollStatus === "expired" && (
              <div className="absolute inset-0 grid place-items-center bg-redstone-l/95 text-center">
                <div>
                  <PixelIcon name="clock" size={40} className="mx-auto text-redstone" />
                  <p className="mt-3 font-pixel text-xl text-redstone">QR kedaluwarsa</p>
                  <p className="text-sm text-ink-2">Tutup lalu buat pesanan baru.</p>
                </div>
              </div>
            )}
          </div>

          {qrisData.qrString && pollStatus === "polling" && (
            <button type="button" onClick={downloadQR} className="px-btn px-btn-cream mx-auto mt-6 flex w-full max-w-[256px]">
              <PixelIcon name="download" size={14} /> Simpan gambar QR
            </button>
          )}

          <div className="mt-6" role="status" aria-live="polite">
            {pollStatus === "polling" && <QrisCountdown expiredAt={qrisData.expiredAt} onExpire={handleExpire} />}
            <p className={`mt-4 flex items-center justify-center gap-2 text-sm font-semibold ${pollStatus === "polling" ? "text-ink-2" : pollStatus === "paid" ? "text-grass-d" : "text-redstone"}`}>
              {pollStatus === "polling" && (<><PixelIcon name="refresh" size={14} className="animate-spin [animation-timing-function:steps(8)]" /> Menunggu pembayaranmu...</>)}
              {pollStatus === "paid" && (<><PixelIcon name="check" size={14} /> Pembayaran berhasil, item sedang dikirim</>)}
              {pollStatus === "expired" && (<><PixelIcon name="alert" size={14} /> QR sudah tidak berlaku</>)}
            </p>
          </div>

          <div className="px-flat mt-6 bg-panel-2 p-4">
            <p className="mb-2 font-pixel text-base">Cara bayar</p>
            <ol className="list-inside list-decimal space-y-1.5 text-sm text-ink-2 marker:font-pixel marker:text-ink">
              <li>Buka GoPay, OVO, DANA, ShopeePay, atau m-banking.</li>
              <li>Pilih menu <strong className="text-ink">Scan QR</strong>.</li>
              <li>Scan kode di atas, atau unggah gambar QR yang sudah disimpan.</li>
              <li>Selesaikan pembayaran. Halaman ini otomatis lanjut.</li>
            </ol>
          </div>

          <p className="mt-4 flex items-center gap-2 text-xs text-ink-2">
            <PixelIcon name="shield" size={12} className="shrink-0 text-grass-d" /> Pembayaran diproses oleh Midtrans. EterShop tidak menyimpan data rekeningmu.
          </p>

          {pollStatus === "polling" && (
            <button type="button" onClick={onClose} className="mt-4 w-full min-h-11 text-sm text-ink-2 underline underline-offset-4 hover:text-redstone">
              Batalkan dan kembali
            </button>
          )}
          {pollStatus === "expired" && (
            <button type="button" onClick={onClose} className="px-btn px-btn-red mt-4 w-full">
              <PixelIcon name="refresh" size={14} /> Tutup & buat pesanan baru
            </button>
          )}
        </div>
      </div>
    </PixelDialog>
  );
}

// ─────────────────────────────────────────────
// HERO ICON
// ─────────────────────────────────────────────
function HeroIcon({ src, alt, sprite }: { src: string; alt: string; sprite: SpriteName }) {
  const [imgError, setImgError] = useState(false);
  return (
    <span className="px-panel relative block h-20 w-20 shrink-0 overflow-hidden md:h-24 md:w-24">
      {!src || imgError ? (
        <PixelCover kind={sprite} ratio="1/1" className="h-full w-full" />
      ) : (
        <Image src={src} alt={alt} fill sizes="96px" className="object-cover" onError={() => setImgError(true)} />
      )}
    </span>
  );
}

function StepHeader({ n, title, done, hint }: { n: number; title: string; done: boolean; hint?: string }) {
  return (
    <div className="mb-6 flex items-center gap-4">
      <span className={`px-slot grid h-12 w-12 shrink-0 place-items-center font-pixel text-2xl ${done ? "is-selected" : ""}`} aria-hidden="true">
        {done ? <PixelIcon name="check" size={20} className="text-grass-d" /> : n}
      </span>
      <div>
        <h2 className="font-pixel text-2xl leading-tight">
          <span className="sr-only">Langkah {n}: </span>{title}
          {done && <span className="sr-only"> (selesai)</span>}
        </h2>
        {hint && <p className="text-sm text-ink-2">{hint}</p>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────
export default function CheckoutClient({ products, brand, config }: CheckoutClientProps) {
  const router = useRouter();

  const category = products[0]?.category || "Games";
  const isGame = category === "Games";
  const sprite = spriteForTopup(category);

  const meta = useMemo(() => {
    const fallback = resolveCheckoutMeta(brand, category);
    if (!config) return fallback;
    return { ...fallback, title: config.title || brand, img: config.iconUrl || config.imageUrl || fallback.img, bg: config.imageUrl || fallback.bg };
  }, [brand, config, category]);

  const needsZoneId = isGame && GAMES_REQUIRING_ZONE_ID.has(brand.trim().toUpperCase());
  const canCheckNickname = isGame;

  // "MOBILELEGEND - 86 Diamond" -> "86 Diamond" when the prefix is just the brand name
  const brandKey = brand.toLowerCase().replace(/[^a-z0-9]/g, "");
  const shortName = (name: string) => {
    const i = name.indexOf(" - ");
    if (i < 0) return name;
    const prefix = name.slice(0, i).toLowerCase().replace(/[^a-z0-9]/g, "");
    return prefix && (brandKey.startsWith(prefix) || prefix.startsWith(brandKey.slice(0, 6))) ? name.slice(i + 3) : name;
  };

  const [gameId, setGameId] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [nickname, setNickname] = useState("");
  const [isCheckingNick, setIsCheckingNick] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [nickError, setNickError] = useState("");
  const [selectedSku, setSelectedSku] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isVoucherLoading, setIsVoucherLoading] = useState(false);
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherError, setVoucherError] = useState("");
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const [isVoucherApplied, setIsVoucherApplied] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [qrisData, setQrisData] = useState<QrisData | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  const handleCheckNickname = async () => {
    if (!gameId || gameId.length < 5) return setNickError("Masukkan User ID yang valid (minimal 5 digit).");
    if (needsZoneId && !zoneId) return setNickError("Masukkan Zone ID juga.");
    setIsCheckingNick(true);
    setIsRetrying(false);
    setNickError("");
    setNickname("");
    try {
      const timeoutIndicator = setTimeout(() => setIsRetrying(true), 6000);
      const res = await validateNickname(brand, gameId, zoneId);
      clearTimeout(timeoutIndicator);
      if (res.success && res.nickname) {
        setNickname(res.nickname);
        achievement({ title: "Akun ditemukan", detail: res.nickname, sprite: "diamond" });
      } else setNickError(res.message || "Nickname tidak ditemukan. Cek lagi ID-nya.");
    } catch {
      setNickError("Layanan cek nickname sedang gangguan. Kamu tetap bisa lanjut bayar.");
    } finally {
      setIsCheckingNick(false);
      setIsRetrying(false);
    }
  };

  const selectedProduct = useMemo(() => products.find((p) => p.sku === selectedSku) ?? null, [products, selectedSku]);

  const groupedProducts = useMemo(() => {
    const groups: { label: string; items: TopupProduct[] }[] = [
      { label: "Top Up", items: [] },
      { label: "Membership & Paket", items: [] },
    ];
    const membershipKws = ["weekly", "monthly", "pass", "membership", "paket", "bundle", "card", "season"];
    products.forEach((p: TopupProduct) => {
      const name = p.name.toLowerCase();
      const sku = p.sku.toLowerCase();
      const isMembership = membershipKws.some((kw) => name.includes(kw) || sku.includes(kw));
      (isMembership ? groups[1] : groups[0]).items.push(p);
    });
    return groups.filter((g) => g.items.length > 0);
  }, [products]);

  const idDone = !!gameId && (!needsZoneId || !!zoneId);
  const nominalDone = !!selectedSku;
  const isValidToPay = idDone && nominalDone;
  const questProgress = (Number(idDone) + Number(nominalDone)) / 3;

  const basePrice = selectedProduct?.isFlashSale && selectedProduct?.flashSalePrice ? selectedProduct.flashSalePrice : selectedProduct?.price ?? 0;
  const finalPrice = Math.max(0, basePrice - voucherDiscount);

  // ── PAYMENT HANDLER (Core API QRIS) ──
  const handlePayment = async () => {
    setCheckoutError(null);
    if (!gameId || !selectedSku) {
      setFormError(!gameId ? `Isi ${isGame ? "User ID" : "nomor tujuan"} dulu di langkah 1.` : "Pilih nominal dulu di langkah 2.");
      return;
    }
    if (needsZoneId && !zoneId) {
      setFormError("Isi Zone ID dulu di langkah 1.");
      return;
    }
    setFormError(null);
    setIsLoading(true);
    try {
      const res = await fetch("/api/create-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sku: selectedSku, gameId, zoneId, voucherCode: isVoucherApplied ? voucherCode : null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat transaksi.");
      track("topup_checkout", { value: data.amount });
      setQrisData({ orderId: data.orderId, qrString: data.qrString, qrImageUrl: data.qrImageUrl, expiredAt: data.expiredAt, amount: data.amount });
    } catch (e: any) {
      const msg = e.message || "Gagal memproses transaksi. Silakan coba lagi.";
      setCheckoutError(msg);
      achievement({ title: "Pesanan gagal dibuat", detail: msg, tone: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQrisSuccess = useCallback((orderId: string) => {
    setQrisData(null);
    router.push(`/topup/success?order_id=${orderId}`);
  }, [router]);

  const handleQrisClose = useCallback(() => setQrisData(null), []);

  const handleVoucher = async () => {
    setVoucherError("");
    setVoucherDiscount(0);
    setIsVoucherApplied(false);
    if (!voucherCode.trim()) return;
    if (!selectedProduct) return setVoucherError("Pilih nominal dulu, baru pasang voucher.");
    setIsVoucherLoading(true);
    try {
      const res = await validateVoucher(voucherCode.trim(), selectedProduct.price);
      if (res.success) {
        setVoucherDiscount(res.discount || 0);
        setIsVoucherApplied(true);
        achievement({ title: "Voucher terpasang", detail: `Hemat ${formatRupiah(res.discount || 0)}`, sprite: "gold" });
      } else {
        setVoucherError(res.message || "Voucher tidak valid.");
      }
    } catch {
      setVoucherError("Gagal memvalidasi voucher.");
    } finally {
      setIsVoucherLoading(false);
    }
  };

  const idLabel = isGame ? "User ID" : "No. HP / ID pelanggan";

  return (
    <>
      {qrisData && <QrisModal qrisData={qrisData} onClose={handleQrisClose} onSuccess={handleQrisSuccess} />}

      {/* HERO */}
      <section className="relative overflow-hidden border-b-[3px] border-ink bg-grass-d">
        {meta.bg ? (
          <Image src={meta.bg} alt="" fill priority sizes="100vw" className="object-cover opacity-35 mix-blend-luminosity" />
        ) : (
          <PixelCover kind={sprite} ratio="16/9" className="absolute inset-0 h-full w-full opacity-60" />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#2D6914_0%,rgb(45_105_20/0.85)_55%,rgb(45_105_20/0.55)_100%)]" />
        <div className="container relative mx-auto px-4 pb-10 pt-6">
          <Link href="/topup" className="inline-flex min-h-11 items-center gap-2 font-pixel text-base text-white hover:text-gold">
            <PixelIcon name="arrow" size={12} /> Semua game
          </Link>
          <div className="mt-4 flex items-end gap-5">
            <HeroIcon src={meta.img} alt={meta.title} sprite={sprite} />
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap gap-2">
                <span className="px-chip bg-panel">{meta.ctg}</span>
                {products.some((p: TopupProduct) => p.isFlashSale) && (
                  <span className="px-chip bg-redstone text-white"><PixelIcon name="fire" size={10} /> Flash sale</span>
                )}
              </div>
              <h1 className="px-title text-4xl text-white md:text-5xl" style={{ textShadow: "3px 3px 0 #1D4A0C" }}>{meta.title}</h1>
              <p className="mt-1 text-sm text-[#E8F5DF]">{meta.dev}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 pt-10">
        {/* QUEST BAR */}
        <div className="px-flat bg-panel-2 p-4 md:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-pixel text-lg">
              <Sprite name="chestGold" size={22} /> Quest: top up {meta.title}
            </p>
            <p className="font-pixel text-base text-ink-2" aria-live="polite">
              {Number(idDone) + Number(nominalDone)}/3 langkah
            </p>
          </div>
          <div
            className="px-bar"
            role="progressbar"
            aria-label="Progres pesanan"
            aria-valuemin={0}
            aria-valuemax={3}
            aria-valuenow={Number(idDone) + Number(nominalDone)}
          >
            <span style={{ width: `${questProgress * 100}%` }} />
          </div>
          <ol className="mt-3 grid grid-cols-3 gap-2 text-xs sm:text-sm">
            {[["Isi ID", idDone], ["Pilih nominal", nominalDone], ["Bayar QRIS", false]].map(([t, d]) => (
              <li key={t as string} className={`flex items-center gap-1.5 ${d ? "font-semibold text-grass-d" : "text-ink-2"}`}>
                <PixelIcon name={d ? "check" : "chevron"} rotate={d ? 0 : 270} size={10} /> {t as string}
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_1fr]">
          <div className="space-y-10">
            {/* STEP 1 */}
            <section className="px-panel p-5 md:p-7" aria-labelledby="step1">
              <div id="step1"><StepHeader n={1} title={isGame ? "Masukkan ID akun" : "Masukkan nomor tujuan"} done={idDone} hint={isGame ? "Item dikirim ke akun ini. Pastikan benar." : undefined} /></div>

              <div className={`grid gap-4 ${needsZoneId ? "sm:grid-cols-[1fr_9rem]" : ""}`}>
                <div>
                  <label htmlFor="game-id" className="mb-2 block text-sm font-semibold">{idLabel}</label>
                  <input
                    id="game-id"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={gameId}
                    onChange={(e) => { setGameId(e.target.value.trim()); setNickname(""); setNickError(""); setFormError(null); }}
                    placeholder={isGame ? "Contoh: 123456789" : "Contoh: 081234567890"}
                    aria-invalid={!!nickError || undefined}
                    aria-describedby={nickError ? "nick-error" : undefined}
                    className="px-input font-mono text-lg"
                  />
                </div>
                {needsZoneId && (
                  <div>
                    <label htmlFor="zone-id" className="mb-2 block text-sm font-semibold">Zone ID</label>
                    <input
                      id="zone-id"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={zoneId}
                      onChange={(e) => { setZoneId(e.target.value.trim()); setNickname(""); setFormError(null); }}
                      placeholder="1234"
                      className="px-input font-mono text-lg"
                    />
                  </div>
                )}
              </div>

              {canCheckNickname && (
                <button type="button" onClick={handleCheckNickname} disabled={isCheckingNick || !gameId} className="px-btn px-btn-cream mt-5 w-full">
                  {isCheckingNick ? (
                    <><PixelIcon name="refresh" size={14} className="animate-spin [animation-timing-function:steps(8)]" /> {isRetrying ? "Mencoba ulang..." : "Mengecek..."}</>
                  ) : (
                    <><PixelIcon name="search" size={14} /> Cek nickname</>
                  )}
                </button>
              )}

              <div aria-live="polite">
                {nickname && (
                  <div className="px-slot is-selected mt-5 flex items-center gap-3 p-3">
                    <Sprite name="diamond" size={28} />
                    <div>
                      <p className="text-xs text-ink-2">Akun terverifikasi</p>
                      <p className="font-pixel text-lg leading-tight">{nickname}</p>
                    </div>
                  </div>
                )}
                {nickError && (
                  <p id="nick-error" className="mt-4 flex items-start gap-2 text-sm font-semibold text-redstone">
                    <PixelIcon name="alert" size={14} className="mt-0.5 shrink-0" /> {nickError}
                  </p>
                )}
              </div>

              {isGame && (
                <details className="mt-5 group">
                  <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-ink-2 hover:text-ink">
                    <PixelIcon name="info" size={14} /> Cara menemukan User ID
                    <PixelIcon name="chevron" size={10} className="transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="px-slot mt-3 space-y-2 p-4 text-sm leading-relaxed text-ink-2">
                    <p><strong className="text-ink">Mobile Legends:</strong> buka profil. Angka sebelum tanda kurung adalah User ID, angka di dalam kurung adalah Zone ID.</p>
                    <p><strong className="text-ink">Free Fire:</strong> buka profil, salin angka 9-10 digit di bawah nama.</p>
                    <p><strong className="text-ink">PUBG Mobile:</strong> buka profil, lihat Character ID di bawah nama.</p>
                  </div>
                </details>
              )}
            </section>

            {/* STEP 2 */}
            <section className="px-panel p-5 md:p-7" aria-labelledby="step2">
              <div id="step2"><StepHeader n={2} title="Pilih nominal" done={nominalDone} hint="Ketuk slot untuk memilih." /></div>

              {groupedProducts.map(({ label, items }) => (
                <div key={label} className="mb-8 last:mb-0">
                  {groupedProducts.length > 1 && <h3 className="mb-4 font-pixel text-lg text-ink-2">{label}</h3>}
                  <div role="group" aria-label={label} className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {items.map((p: TopupProduct) => {
                      const isSelected = selectedSku === p.sku;
                      const flash = p.isFlashSale && p.flashSalePrice;
                      return (
                        <button
                          key={p.sku}
                          type="button"
                          onClick={() => { if (!p.isGangguan) { setSelectedSku(p.sku); setVoucherDiscount(0); setIsVoucherApplied(false); setFormError(null); } }}
                          disabled={p.isGangguan}
                          aria-pressed={isSelected}
                          className="px-slot hover-bob relative flex min-h-[112px] flex-col items-center justify-center gap-1.5 p-3 pt-4 text-center"
                        >
                          {p.isGangguan && <span className="px-chip absolute left-1.5 top-1.5 bg-redstone-l text-redstone">Gangguan</span>}
                          {flash && !p.isGangguan && <span className="px-chip absolute left-1.5 top-1.5 bg-redstone text-white"><PixelIcon name="fire" size={9} /> Promo</span>}
                          <span className="bob-target"><Sprite name={sprite} size={28} /></span>
                          <span className="text-sm font-bold leading-tight">{shortName(p.name)}</span>
                          {flash ? (
                            <span className="flex flex-col items-center leading-tight">
                              <span className="text-xs text-ink-2 line-through tabular">{formatRupiah(p.price)}</span>
                              <span className="font-sans font-extrabold text-base text-redstone tabular">{formatRupiah(p.flashSalePrice!)}</span>
                            </span>
                          ) : (
                            <span className={`text-sm font-semibold tabular ${isSelected ? "text-gold-d" : "text-ink-2"}`}>{formatRupiah(p.price)}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          </div>

          {/* STEP 3 + SUMMARY */}
          <div>
            <div ref={summaryRef} className="space-y-10 lg:sticky lg:top-24">
              <section className="px-panel p-5 md:p-7" aria-labelledby="step3">
                <div id="step3"><StepHeader n={3} title="Bayar" done={false} hint="QRIS: semua e-wallet dan m-banking." /></div>

                <div className="px-slot is-selected flex items-center gap-4 p-3">
                  <span className="grid h-10 w-16 place-items-center bg-white" style={{ boxShadow: "0 0 0 2px #2E2216" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/payment/qris.png" alt="QRIS" className="h-6 object-contain" />
                  </span>
                  <div className="flex-1">
                    <p className="font-pixel text-lg leading-tight">QRIS</p>
                    <p className="text-xs text-ink-2">GoPay, OVO, DANA, ShopeePay, m-banking</p>
                  </div>
                  <PixelIcon name="check" size={16} className="text-grass-d" />
                </div>

                <div className="mt-6">
                  <label htmlFor="voucher" className="mb-2 block text-sm font-semibold">Kode voucher (opsional)</label>
                  <div className="flex gap-4">
                    <input
                      id="voucher"
                      type="text"
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                      placeholder="KODEPROMO"
                      aria-invalid={!!voucherError || undefined}
                      aria-describedby={voucherError ? "voucher-error" : undefined}
                      className="px-input font-pixel tracking-wide"
                    />
                    <button type="button" onClick={handleVoucher} disabled={isVoucherLoading || !voucherCode} className="px-btn px-btn-cream">
                      {isVoucherLoading ? <PixelIcon name="refresh" size={14} className="animate-spin" /> : "Pakai"}
                    </button>
                  </div>
                  <div aria-live="polite">
                    {voucherError && <p id="voucher-error" className="mt-3 text-sm font-semibold text-redstone">{voucherError}</p>}
                    {isVoucherApplied && (
                      <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-grass-d">
                        <PixelIcon name="check" size={12} /> Voucher terpasang, hemat {formatRupiah(voucherDiscount)}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <section className="px-panel bg-gold-l p-5 md:p-7" aria-labelledby="summary-title">
                <h2 id="summary-title" className="font-pixel text-2xl">Ringkasan</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-4"><dt className="text-ink-2">Item</dt><dd className="text-right font-semibold">{selectedProduct ? shortName(selectedProduct.name) : "Belum dipilih"}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-ink-2">Tujuan</dt><dd className="break-all text-right font-mono font-semibold">{gameId ? `${gameId}${zoneId ? ` (${zoneId})` : ""}` : "Belum diisi"}</dd></div>
                  {nickname && <div className="flex justify-between gap-4"><dt className="text-ink-2">Nickname</dt><dd className="text-right font-semibold">{nickname}</dd></div>}
                  <div className="flex justify-between gap-4"><dt className="text-ink-2">Harga</dt><dd className="tabular">{formatRupiah(basePrice)}</dd></div>
                  {isVoucherApplied && <div className="flex justify-between gap-4 text-grass-d"><dt>Voucher</dt><dd className="font-semibold tabular">-{formatRupiah(voucherDiscount)}</dd></div>}
                  <div className="flex items-end justify-between gap-4 border-t-[3px] border-dashed border-ink/30 pt-3">
                    <dt className="font-pixel text-lg">Total</dt>
                    <dd className="font-sans font-extrabold text-3xl tabular">{formatRupiah(finalPrice)}</dd>
                  </div>
                </dl>

                {(formError || checkoutError) && (
                  <p role="alert" className="mt-5 flex items-start gap-2 bg-redstone-l p-3 text-sm font-semibold text-redstone" style={{ boxShadow: "0 0 0 2px #B8322A" }}>
                    <PixelIcon name="alert" size={14} className="mt-0.5 shrink-0" /> {formError || checkoutError}
                  </p>
                )}

                <button type="button" onClick={handlePayment} aria-disabled={!isValidToPay || isLoading} disabled={isLoading} className="px-btn mt-6 w-full text-xl" style={{ minHeight: 60 }}>
                  {isLoading ? (<><PixelIcon name="refresh" size={18} className="animate-spin" /> Membuat QR...</>) : (<><PixelIcon name="qr" size={20} /> Bayar {finalPrice > 0 ? <span className="font-sans font-extrabold">{formatRupiah(finalPrice)}</span> : "pakai QRIS"}</>)}
                </button>

                <p className="mt-4 text-xs leading-relaxed text-ink-2">
                  Dengan membayar, kamu menyetujui{" "}
                  <Link href="/terms#pembayaran" className="font-semibold text-ink underline underline-offset-2">Syarat & Ketentuan</Link>.
                  Item umumnya terkirim 5 detik sampai 5 menit. Lebih dari itu, hubungi{" "}
                  <a href="mailto:cs.etershop@proton.me" className="font-semibold text-ink underline underline-offset-2">cs.etershop@proton.me</a>.
                </p>
              </section>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky pay bar, sits above the hotbar */}
      {nominalDone && !qrisData && (
        <div className="fixed inset-x-0 bottom-[84px] z-40 border-y-[3px] border-ink bg-gold-l px-4 py-2.5 lg:hidden">
          <div className="mx-auto flex max-w-md items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-xs text-ink-2">{selectedProduct ? shortName(selectedProduct.name) : ""}</p>
              <p className="font-sans font-extrabold text-xl leading-tight tabular">{formatRupiah(finalPrice)}</p>
            </div>
            <button
              type="button"
              onClick={() => (isValidToPay ? handlePayment() : document.getElementById("game-id")?.focus())}
              disabled={isLoading}
              className="px-btn"
            >
              {isValidToPay ? (<><PixelIcon name="qr" size={16} /> Bayar</>) : "Lengkapi ID"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
