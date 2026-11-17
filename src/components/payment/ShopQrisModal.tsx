"use client";

import { useCallback, useEffect, useState } from "react";
import { PixelDialog } from "@/components/pixel/PixelDialog";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { QrisBody } from "@/components/payment/QrisBody";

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

  const expire = useCallback(() => setState((st) => (st === "waiting" ? "expired" : st)), []);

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
          <QrisBody amount={qris.amount} qrString={qris.qrString} expiredAt={qris.expiredAt} state={state} code={qris.paymentId} canvasId="shop-qris"
            onExpire={expire} paidNote="Halaman pesanan diperbarui sebentar lagi." failNote="QR gagal dimuat. Tutup lalu coba lagi." />
        </div>
      </div>
    </PixelDialog>
  );
}
