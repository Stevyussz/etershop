"use client";

import { formatRupiah, formatDate } from "@/lib/utils";
import { PixelIcon } from "@/components/pixel/PixelIcon";

interface InvoiceProps {
  transaction: {
    orderId: string;
    productName: string;
    price: number;
    gameId: string;
    zoneId?: string | null;
    status: string;
    digiflazzNote?: string | null;
    createdAt: Date | string;
    updatedAt?: Date | string;
  } | null;
  showPrintButton?: boolean;
}

const STATUS = {
  SUCCESS: { label: "Lunas, terkirim", cls: "bg-[#E8F5DF] text-grass-d", ring: "#2D6914" },
  FAILED: { label: "Gagal", cls: "bg-redstone-l text-redstone", ring: "#B8322A" },
  PAID: { label: "Dibayar, sedang dikirim", cls: "bg-gold-l text-gold-d", ring: "#8A5A00" },
  PENDING: { label: "Menunggu pembayaran", cls: "bg-slot text-ink-2", ring: "#5E4A33" },
};

export default function PremiumInvoice({ transaction, showPrintButton = true }: InvoiceProps) {
  if (!transaction) return null;

  const raw = transaction.status;
  const key = raw === "Sukses" ? "SUCCESS" : raw === "Gagal" ? "FAILED" : (raw as keyof typeof STATUS);
  const st = STATUS[key] ?? STATUS.PENDING;
  const isSuccess = key === "SUCCESS";

  const copy = (text: string) => navigator.clipboard?.writeText(text).catch(() => {});

  return (
    <div className="w-full">
      <div
        id="printable-invoice"
        className="px-panel mx-auto w-full max-w-md bg-white p-6 text-left print:shadow-none"
        style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent 0 27px, rgb(46 34 22 / 0.05) 27px 28px)" }}
      >
        <div className="border-b-[3px] border-dashed border-ink/30 pb-4 text-center">
          <p className="px-title text-2xl">EterShop</p>
          <p className="text-xs text-ink-2">Struk pesanan digital</p>
        </div>

        <p className={`mt-4 flex items-center justify-center gap-2 py-2 font-pixel text-lg ${st.cls}`} style={{ boxShadow: `0 0 0 2px ${st.ring}` }}>
          <PixelIcon name={isSuccess ? "check" : key === "FAILED" ? "alert" : "clock"} size={14} /> {st.label}
        </p>

        <dl className="mt-5 space-y-3 text-sm">
          <div className="px-slot p-3">
            <dt className="text-xs text-ink-2">Nomor pesanan</dt>
            <dd className="mt-1 flex items-center justify-between gap-2 font-mono font-bold break-all">
              {transaction.orderId}
              <button type="button" onClick={() => copy(transaction.orderId)} aria-label="Salin nomor pesanan" className="grid h-10 w-10 shrink-0 place-items-center text-ink-2 hover:text-ink print:hidden">
                <PixelIcon name="copy" size={14} />
              </button>
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-b-2 border-dashed border-ink/15 pb-2"><dt className="text-ink-2">Waktu</dt><dd className="text-right font-semibold">{formatDate(new Date(transaction.createdAt))}</dd></div>
          <div className="flex justify-between gap-4 border-b-2 border-dashed border-ink/15 pb-2"><dt className="text-ink-2">Produk</dt><dd className="max-w-[65%] text-right font-semibold">{transaction.productName}</dd></div>
          <div className="flex justify-between gap-4 border-b-2 border-dashed border-ink/15 pb-2"><dt className="text-ink-2">ID tujuan</dt><dd className="max-w-[65%] break-all text-right font-mono font-semibold">{transaction.gameId}{transaction.zoneId ? ` (${transaction.zoneId})` : ""}</dd></div>
          {isSuccess && transaction.digiflazzNote && (
            <div className="px-slot is-selected p-3">
              <dt className="text-xs text-ink-2">Serial number / token</dt>
              <dd className="mt-1 flex items-start justify-between gap-2 font-mono text-sm font-bold break-all">
                {transaction.digiflazzNote}
                <button type="button" onClick={() => copy(transaction.digiflazzNote!)} aria-label="Salin serial number" className="grid h-10 w-10 shrink-0 place-items-center text-ink-2 hover:text-ink print:hidden">
                  <PixelIcon name="copy" size={14} />
                </button>
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-5 flex items-end justify-between border-t-[3px] border-ink pt-4">
          <span className="font-pixel text-lg">Total</span>
          <span className="font-sans font-extrabold text-3xl tabular">{formatRupiah(transaction.price)}</span>
        </div>
        <p className="mt-5 text-center text-xs text-ink-2">Simpan struk ini sebagai bukti pembayaran.</p>
      </div>

      {showPrintButton && (
        <div className="mt-6 flex justify-center print:hidden">
          <button type="button" onClick={() => window.print()} className="px-btn px-btn-cream">
            <PixelIcon name="print" size={16} /> Cetak struk
          </button>
        </div>
      )}
    </div>
  );
}
