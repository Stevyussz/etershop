"use client";

import { useMemo, useState, useTransition } from "react";
import { manualCreatePosOrder, type PosTransactionSummary } from "./pos-actions";
import { formatRupiah } from "@/lib/utils";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { PixelDialog } from "@/components/pixel/PixelDialog";
import PremiumInvoice from "@/components/shared/PremiumInvoice";

export interface PosProduct {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number;
  isFlashSale: boolean;
  flashSalePrice: number | null;
  isGangguan: boolean;
}

export default function AdminPOSClient({ products }: { products: PosProduct[] }) {
  const [selectedBrand, setSelectedBrand] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [selectedSku, setSelectedSku] = useState<string>("");
  const [customerNo, setCustomerNo] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [receipt, setReceipt] = useState<PosTransactionSummary | null>(null);
  const [isPending, startTransition] = useTransition();

  const brands = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) set.add(p.brand);
    return ["ALL", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedBrand !== "ALL" && p.brand !== selectedBrand) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, selectedBrand, search]);

  const activeProduct = useMemo(
    () => products.find((p) => p.sku === selectedSku) ?? null,
    [products, selectedSku]
  );

  const openConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!activeProduct) {
      setMsg({ ok: false, message: "Pilih produk top-up terlebih dahulu." });
      return;
    }
    if (!customerNo.trim()) {
      setMsg({ ok: false, message: "Masukkan ID Pelanggan / Nomor Tujuan." });
      return;
    }
    setConfirmOpen(true);
  };

  const executePos = () => {
    if (!activeProduct) return;
    const sku = activeProduct.sku;
    const target = customerNo.trim();

    startTransition(async () => {
      const res = await manualCreatePosOrder(sku, target);
      setConfirmOpen(false);
      setMsg({ ok: res.ok, message: res.message });
      if (res.ok) {
        setReceipt(res.data);
        setCustomerNo("");
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-2">Kasir Tunai</p>
          <h1 className="mt-1 font-display text-[22px] sm:text-[26px] leading-[1.3] text-ink">
            Manual POS Digiflazz
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Proses pesanan cash / WhatsApp langsung memotong saldo Digiflazz tanpa Midtrans. Catatan database dibuat sebelum API dipanggil.
          </p>
        </div>
      </div>

      {msg && (
        <div
          role="status"
          className={`px-flat px-4 py-3 text-sm font-semibold flex items-center justify-between gap-3 ${
            msg.ok ? "bg-[#E8F5DF] text-grass-d" : "bg-redstone-l text-redstone"
          }`}
        >
          <span className="flex items-center gap-2">
            <PixelIcon name={msg.ok ? "check" : "warning"} size={14} />
            {msg.message}
          </span>
          <button type="button" onClick={() => setMsg(null)} className="text-xs underline">
            Tutup
          </button>
        </div>
      )}

      {receipt && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm text-ink">Struk Transaksi POS Terbaru</h2>
            <button type="button" onClick={() => setReceipt(null)} className="px-btn px-btn-cream px-btn-sm">
              <PixelIcon name="close" size={12} />
              Tutup Struk
            </button>
          </div>
          <PremiumInvoice transaction={receipt} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left: Product selector */}
        <section className="px-panel p-4 sm:p-5 bg-card lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pos-brand" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Filter Game / Brand
              </label>
              <select
                id="pos-brand"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="px-input w-full"
              >
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b === "ALL" ? `Semua Brand (${products.length})` : b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pos-search" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Cari Produk / SKU
              </label>
              <input
                id="pos-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari 86 Diamonds atau SKU..."
                className="px-input w-full"
              />
            </div>
          </div>

          <div className="max-h-[480px] overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredProducts.length === 0 ? (
              <div className="px-flat p-5 text-center sm:col-span-2">
                <p className="text-sm font-semibold text-ink">Produk tidak ditemukan.</p>
              </div>
            ) : (
              filteredProducts.map((p) => {
                const isSelected = p.sku === selectedSku;
                const margin = p.price - p.originalPrice;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={p.isGangguan}
                    onClick={() => setSelectedSku(p.sku)}
                    className={`px-slot p-3 text-left flex flex-col justify-between gap-2 ${
                      p.isGangguan ? "opacity-60 cursor-not-allowed" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 w-full">
                      <span className="px-chip bg-slot text-ink-2 text-[10px]">{p.brand}</span>
                      {p.isGangguan ? (
                        <span className="px-chip bg-redstone-l text-redstone text-[10px]">Gangguan</span>
                      ) : p.isFlashSale ? (
                        <span className="px-chip bg-gold-l text-gold-d text-[10px]">Flash Sale</span>
                      ) : null}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink leading-snug">{p.name}</p>
                      <p className="font-mono text-[11px] text-ink-2 mt-0.5">SKU: {p.sku}</p>
                    </div>
                    <div className="flex items-center justify-between w-full pt-1.5 border-t-2 border-dashed border-[#8C6D46]/30 text-xs">
                      <span className="font-mono font-bold text-ink">{formatRupiah(p.price)}</span>
                      <span className="font-mono text-[11px] text-grass-d">
                        Modal {formatRupiah(p.originalPrice)} ({margin >= 0 ? "+" : ""}{formatRupiah(margin)})
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Checkout form */}
        <section className="px-panel p-4 sm:p-5 bg-card space-y-4">
          <h2 className="font-display text-sm text-ink">Form Eksekusi POS</h2>
          <form onSubmit={openConfirm} className="space-y-4">
            <div className="px-flat p-3 bg-slot space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2">Item Terpilih</p>
              {activeProduct ? (
                <>
                  <p className="text-sm font-bold text-ink">{activeProduct.name}</p>
                  <p className="font-mono text-xs text-ink-2">
                    {activeProduct.brand} · {activeProduct.sku}
                  </p>
                  <p className="font-mono text-sm font-bold text-grass-d pt-1">
                    Jual: {formatRupiah(activeProduct.price)} · Modal: {formatRupiah(activeProduct.originalPrice)}
                  </p>
                </>
              ) : (
                <p className="text-xs text-ink-3">Klik salah satu item dari daftar di sebelah kiri.</p>
              )}
            </div>

            <div>
              <label htmlFor="pos-target" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                ID Tujuan / Nomor Pelanggan
              </label>
              <input
                id="pos-target"
                type="text"
                value={customerNo}
                onChange={(e) => setCustomerNo(e.target.value)}
                placeholder="Contoh: 1234567891234 (ID + Zone Digabung)"
                className="px-input w-full font-mono"
                required
              />
              <p className="mt-1.5 text-[11px] text-ink-2">
                Untuk game dengan Server/Zone ID (seperti Mobile Legends), gabungkan langsung User ID + Zone ID tanpa spasi/kurung.
              </p>
            </div>

            <button
              type="submit"
              disabled={!activeProduct || isPending}
              className="px-btn px-btn-gold w-full"
            >
              <PixelIcon name="bolt" size={14} />
              Kirim Top-Up POS
            </button>
          </form>
        </section>
      </div>

      <PixelDialog
        open={confirmOpen}
        onClose={() => !isPending && setConfirmOpen(false)}
        labelledBy="pos-confirm-title"
        className="w-full max-w-md"
      >
        <div className="px-panel bg-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h2 id="pos-confirm-title" className="font-display text-sm text-ink">
              Konfirmasi Top-Up POS
            </h2>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              disabled={isPending}
              className="px-btn px-btn-cream px-btn-icon"
              aria-label="Tutup dialog"
            >
              <PixelIcon name="close" size={14} />
            </button>
          </div>
          <div className="px-flat p-3 space-y-1.5 text-sm">
            <p><span className="text-ink-2">Produk:</span> <strong>{activeProduct?.name}</strong></p>
            <p><span className="text-ink-2">SKU:</span> <code className="font-mono">{activeProduct?.sku}</code></p>
            <p><span className="text-ink-2">Tujuan:</span> <code className="font-mono font-bold">{customerNo}</code></p>
            <p><span className="text-ink-2">Potong Saldo Modal:</span> <strong className="font-mono text-redstone">{activeProduct ? formatRupiah(activeProduct.originalPrice) : "-"}</strong></p>
          </div>
          <p className="text-xs text-ink-2">
            Pastikan ID tujuan sudah benar. Aksi ini langsung mengirim permintaan ke Digiflazz dan tidak bisa dibatalkan.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              disabled={isPending}
              className="px-btn px-btn-cream"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={executePos}
              disabled={isPending}
              className="px-btn"
            >
              <PixelIcon name="check" size={14} />
              {isPending ? "Memproses..." : "Ya, Eksekusi Sekarang"}
            </button>
          </div>
        </div>
      </PixelDialog>
    </div>
  );
}
