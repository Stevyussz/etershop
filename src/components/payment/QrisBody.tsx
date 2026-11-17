"use client";

/**
 * Shared QRIS payment body (shop + top up): amount, framed QR with a scan sweep,
 * a draining timer bar, phone-friendly "save QR" that exports a branded receipt image,
 * and a loot-burst celebration when the payment lands.
 */
import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { formatRupiah } from "@/lib/utils";

export type QrisState = "waiting" | "paid" | "expired";

const APPS = ["GoPay", "OVO", "DANA", "ShopeePay", "LinkAja", "m-Banking"];
const COINS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  return { dx: Math.round(Math.cos(a) * (80 + (i % 3) * 20)), dy: Math.round(Math.sin(a) * 70 - 40), delay: (i % 4) * 40 };
});

/** Draws a shareable PNG: brand header, amount, the QR and the order code. */
async function exportReceipt(canvasId: string, amount: number, code: string) {
  const qr = document.getElementById(canvasId) as HTMLCanvasElement | null;
  if (!qr) return;
  const pixel = getComputedStyle(document.querySelector(".font-pixel") ?? document.body).fontFamily;
  const sans = getComputedStyle(document.body).fontFamily;
  const W = 720, H = 1080, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#F7EFDC"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#5DA130"; g.fillRect(0, 0, W, 40);
  g.fillStyle = "#8B5A2B"; g.fillRect(0, 40, W, 16);
  for (let x = 0; x < W; x += 24) { g.fillStyle = (x / 24) % 2 ? "#5DA130" : "#2D6914"; g.fillRect(x, 40, 24, (x / 24) % 3 ? 8 : 16); }
  g.fillStyle = "#2E2216"; g.fillRect(0, 56, W, 6);
  g.textAlign = "center";
  g.font = `700 52px ${pixel}`; g.fillStyle = "#2D6914"; g.fillText("Eter", W / 2 - 70, 140); g.fillStyle = "#C98A0B"; g.fillText("Shop", W / 2 + 62, 140);
  g.font = `600 26px ${sans}`; g.fillStyle = "#5C4A36"; g.fillText("Total bayar", W / 2, 205);
  g.font = `800 64px ${sans}`; g.fillStyle = "#2E2216"; g.fillText(formatRupiah(amount), W / 2, 275);
  const S = 520, X = (W - S) / 2, Y = 320;
  g.fillStyle = "#2E2216"; g.fillRect(X - 14, Y - 14, S + 28, S + 28);
  g.fillStyle = "#FFFFFF"; g.fillRect(X - 8, Y - 8, S + 16, S + 16);
  g.imageSmoothingEnabled = false;
  g.drawImage(qr, X + 12, Y + 12, S - 24, S - 24);
  const mark = await new Promise<HTMLImageElement | null>((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "/payment/qris.png"; });
  if (mark) { const mh = 40, mw = (mark.width / mark.height) * mh; g.drawImage(mark, (W - mw) / 2, Y + S + 30, mw, mh); }
  g.font = `600 26px ${sans}`; g.fillStyle = "#2E2216"; g.fillText(`Pesanan ${code}`, W / 2, Y + S + 108);
  g.font = `500 22px ${sans}`; g.fillStyle = "#5C4A36";
  g.fillText("Buka e-wallet / m-banking, pilih Scan QR,", W / 2, Y + S + 150);
  g.fillText("lalu ambil gambar ini dari galeri.", W / 2, Y + S + 182);
  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = `QRIS-EterShop-${code}.png`;
  a.click();
}

export function QrisBody({ amount, qrString, expiredAt, state, code, canvasId, onExpire, paidNote, failNote }: {
  amount: number;
  qrString: string;
  expiredAt: string;
  state: QrisState;
  code: string;
  canvasId: string;
  onExpire?: () => void;
  paidNote: string;
  failNote: string;
}) {
  // Full QR lifetime, measured once when the dialog opens (the bar drains from here)
  const [total] = useState(() => Math.max(1, Math.round((new Date(expiredAt).getTime() - Date.now()) / 1000)));
  const [left, setLeft] = useState(total);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const tick = () => {
      const s = Math.max(0, Math.round((new Date(expiredAt).getTime() - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) onExpire?.();
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [expiredAt, onExpire]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  const pct = Math.max(0, Math.min(100, (left / total) * 100));
  const urgent = left < 120;

  return (
    <div>
      <div className="flex items-end justify-between gap-3 bg-ink px-4 py-3 text-cream" style={{ boxShadow: "0 0 0 3px #2E2216" }}>
        <div>
          <p className="text-xs font-semibold text-cream/70">Total bayar</p>
          <p className="text-3xl font-extrabold leading-none tabular text-gold">{formatRupiah(amount)}</p>
        </div>
        <p className="text-right text-[11px] leading-tight text-cream/70">Pesanan<br /><span className="font-mono text-xs font-bold text-cream">{code}</span></p>
      </div>

      {/* QR in a pixel frame with corner brackets and a scan sweep */}
      <div className="relative mx-auto mt-6 w-fit">
        {state === "paid" && (
          <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-30">
            {COINS.map((c, i) => (
              <span key={i} className="px-coin absolute" style={{ ["--dx" as string]: `${c.dx}px`, ["--dy" as string]: `${c.dy}px`, animationDelay: `${c.delay}ms` }}><Sprite name="gold" size={22} /></span>
            ))}
          </div>
        )}
        {(["left-0 top-0 border-l-[5px] border-t-[5px]", "right-0 top-0 border-r-[5px] border-t-[5px]", "left-0 bottom-0 border-l-[5px] border-b-[5px]", "right-0 bottom-0 border-r-[5px] border-b-[5px]"]).map((pos) => (
          <span key={pos} aria-hidden="true" className={`absolute z-10 h-7 w-7 ${pos} ${state === "paid" ? "border-grass" : urgent && state === "waiting" ? "border-redstone" : "border-gold"}`} />
        ))}
        <div className="relative m-2.5 grid h-[256px] w-[256px] place-items-center overflow-hidden bg-white" style={{ boxShadow: "0 0 0 3px #2E2216" }}>
          {qrString ? (
            <QRCodeCanvas id={canvasId} value={qrString} size={208} level="Q" includeMargin={false} aria-label={`Kode QRIS untuk membayar ${formatRupiah(amount)}`}
              imageSettings={{ src: "/logo.jpg", x: undefined, y: undefined, height: 46, width: 46, excavate: true }} />
          ) : (
            <p className="p-6 text-center text-sm text-ink-2">{failNote}</p>
          )}
          {state === "waiting" && qrString && <span aria-hidden="true" className="px-scan pointer-events-none absolute inset-x-0 top-0 h-1 bg-grass" />}
          {state === "paid" && (
            <div className="absolute inset-0 grid place-items-center bg-[#E8F5DF]/95 text-center">
              <div className="px-pop flex flex-col items-center px-4"><Sprite name="chestOpen" size={84} /><p className="mt-2 font-pixel text-2xl leading-tight text-grass-d">Pembayaran diterima!</p></div>
            </div>
          )}
          {state === "expired" && (
            <div className="absolute inset-0 grid place-items-center bg-redstone-l/95 text-center">
              <div><PixelIcon name="clock" size={40} className="mx-auto text-redstone" /><p className="mt-3 font-pixel text-xl text-redstone">QR kedaluwarsa</p><p className="text-sm text-ink-2">Tutup lalu buat QR baru.</p></div>
            </div>
          )}
        </div>
      </div>

      {/* timer bar */}
      <div className="mt-5" role="status" aria-live="polite">
        {state === "waiting" ? (
          <>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-ink-2"><PixelIcon name="refresh" size={14} className="animate-spin [animation-timing-function:steps(8)]" /> Menunggu pembayaran...</span>
              <span className={`font-extrabold tabular ${urgent ? "text-redstone" : ""}`} aria-label={`Sisa waktu ${mm} menit ${ss} detik`}>{mm}:{ss}</span>
            </div>
            <div className="mt-2 h-3 bg-slot" style={{ boxShadow: "0 0 0 2px #2E2216" }} aria-hidden="true">
              <div className={`h-full ${urgent ? "bg-redstone" : "bg-grass"}`} style={{ width: `${Math.round(pct / 5) * 5}%`, transition: "width 1s steps(1)" }} />
            </div>
          </>
        ) : state === "paid" ? (
          <p className="flex items-center justify-center gap-2 text-sm font-semibold text-grass-d"><PixelIcon name="check" size={14} /> {paidNote}</p>
        ) : (
          <p className="flex items-center justify-center gap-2 text-sm font-semibold text-redstone"><PixelIcon name="alert" size={14} /> QR sudah tidak berlaku</p>
        )}
      </div>

      {state === "waiting" && qrString && (
        <>
          <button type="button" onClick={() => { exportReceipt(canvasId, amount, code); setSaved(true); }} className="px-btn px-btn-gold mt-5 w-full">
            <PixelIcon name="download" size={14} /> {saved ? "Tersimpan! Scan dari galeri" : "Simpan QR ke galeri"}
          </button>
          <p className="mt-2 text-center text-xs text-ink-2">Bayar dari HP yang sama? Simpan QR, buka e-wallet, pilih Scan, lalu ambil dari galeri.</p>
        </>
      )}

      <div className="mt-5">
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-ink-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/payment/qris.png" alt="QRIS" className="h-5 w-auto" /> Bisa dibayar pakai semua aplikasi QRIS
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {APPS.map((a) => <li key={a} className="bg-panel-2 px-2 py-1 text-xs font-bold" style={{ boxShadow: "0 0 0 2px #2E2216" }}>{a}</li>)}
        </ul>
      </div>
      <p className="mt-4 flex items-center gap-2 text-xs text-ink-2"><PixelIcon name="shield" size={12} className="text-grass-d" /> Diproses aman oleh Midtrans. Status terdeteksi otomatis.</p>
    </div>
  );
}
