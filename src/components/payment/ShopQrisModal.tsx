"use client";

import { useCallback, useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { PixelDialog } from "@/components/pixel/PixelDialog";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { formatRupiah } from "@/lib/utils";

export interface ShopQris {
  paymentId: string;
  qrString: string;
  expiredAt: string;
  amount: number;
  kind: string;
}

const KIND_LABEL: Record<string, string> = { FULL: "Pembayaran penuh", DP: "DP 50%", SETTLEMENT: "Pelunasan" };

/** QRIS payment dialog for shop orders. Polls the payment status until paid or expired. */
export function ShopQrisModal({ qris, token, onClose, onPaid }: { qris: ShopQris; token: string; onClose: () => void; onPaid: () => void }) {
  const [state, setState] = useState<"waiting" | "paid" | "expired">("waiting");
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const tick = () => setRemaining(Math.max(0, Math.floor((new Date(qris.expiredAt).getTime() - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [qris.expiredAt]);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/shop/payments/${encodeURIComponent(qris.paymentId)}?t=${token}&_=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const d = await res.json();
      if (d.status === "PAID") {
        setState("paid");
        setTimeout(onPaid, 1500);
      } else if (d.status === "EXPIRED" || d.status === "FAILED") {
        setState("expired");
      }
    } catch {
      // network blip: try again next tick
    }
  }, [qris.paymentId, token, onPaid]);

  useEffect(() => {
    if (state !== "waiting") return;
    const first = setTimeout(poll, 3000);
    const t = setInterval(poll, 3000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [poll, state]);

  useEffect(() => {
    if (state === "waiting" && remaining === 0 && new Date(qris.expiredAt).getTime() < Date.now()) setState("expired");
  }, [remaining, state, qris.expiredAt]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;

  const download = () => {
    const canvas = document.getElementById("shop-qris") as HTMLCanvasElement | null;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `QRIS-${qris.paymentId}.png`;
    a.click();
  };

  return (
    <PixelDialog open onClose={onClose} labelledBy="sq-title" closeOnEscape={state !== "paid"} align="bottom" className="w-full max-w-sm">
      <div className="px-panel flex max-h-[92vh] flex-col">
        <div className="flex items-center justify-between gap-3 bg-gold px-4 py-2">
          <h2 id="sq-title" className="flex items-center gap-2 font-pixel text-xl text-ink"><PixelIcon name="qr" size={18} /> {KIND_LABEL[qris.kind] ?? "Bayar"} via QRIS</h2>
          {state !== "paid" && (
            <button type="button" onClick={onClose} aria-label="Tutup pembayaran" className="grid h-11 w-11 place-items-center text-ink hover:bg-black/10">
              <PixelIcon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="overflow-y-auto p-5">
          <div className="px-slot flex items-center justify-between px-4 py-3">
            <span className="text-sm text-ink-2">Total bayar</span>
            <span className="text-2xl font-extrabold tabular">{formatRupiah(qris.amount)}</span>
          </div>

          <div className="relative mx-auto mt-6 grid h-[256px] w-[256px] place-items-center bg-white" style={{ boxShadow: "0 0 0 3px #2E2216" }}>
            {qris.qrString ? (
              <QRCodeCanvas id="shop-qris" value={qris.qrString} size={228} level="Q" includeMargin={false}
                imageSettings={{ src: "/payment/qris.png", x: undefined, y: undefined, height: 48, width: 90, excavate: true }} />
            ) : (
              <p className="p-6 text-center text-sm text-ink-2">QR gagal dimuat. Tutup lalu coba lagi.</p>
            )}
            {state === "paid" && (
              <div className="absolute inset-0 grid place-items-center bg-[#E8F5DF]/95 text-center">
                <div><Sprite name="chestGold" size={72} /><p className="mt-3 font-pixel text-xl text-grass-d">Pembayaran diterima!</p></div>
              </div>
            )}
            {state === "expired" && (
              <div className="absolute inset-0 grid place-items-center bg-redstone-l/95 text-center">
                <div><PixelIcon name="clock" size={40} className="mx-auto text-redstone" /><p className="mt-3 font-pixel text-xl text-redstone">QR kedaluwarsa</p><p className="text-sm text-ink-2">Tutup lalu buat QR baru.</p></div>
              </div>
            )}
          </div>

          <div className="mt-6" role="status" aria-live="polite">
            {state === "waiting" && (
              <p className="flex items-center justify-between text-sm text-ink-2">
                <span className="flex items-center gap-2"><PixelIcon name="refresh" size={14} className="animate-spin [animation-timing-function:steps(8)]" /> Menunggu pembayaran...</span>
                <span className={`text-lg font-extrabold tabular ${remaining < 120 ? "text-redstone" : "text-ink"}`}>{String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}</span>
              </p>
            )}
            {state === "paid" && <p className="text-center text-sm font-semibold text-grass-d">Halaman pesanan diperbarui sebentar lagi.</p>}
          </div>

          {state === "waiting" && qris.qrString && (
            <button type="button" onClick={download} className="px-btn px-btn-cream mt-5 w-full"><PixelIcon name="download" size={14} /> Simpan gambar QR</button>
          )}

          <ol className="mt-5 list-inside list-decimal space-y-1 text-sm text-ink-2">
            <li>Buka GoPay, OVO, DANA, ShopeePay, atau m-banking.</li>
            <li>Pilih Scan QR, lalu scan kode di atas.</li>
            <li>Selesaikan pembayaran. Halaman ini otomatis lanjut.</li>
          </ol>
          <p className="mt-4 flex items-center gap-2 text-xs text-ink-2"><PixelIcon name="shield" size={12} className="text-grass-d" /> Diproses oleh Midtrans. QR berlaku 15 menit.</p>
        </div>
      </div>
    </PixelDialog>
  );
}
