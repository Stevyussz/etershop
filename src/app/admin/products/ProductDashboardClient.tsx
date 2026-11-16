/**
 * @file src/app/admin/products/ProductDashboardClient.tsx
 * @description Interactive client component for the Admin Products page.
 *
 * Features:
 * - Real-time search by name, brand, or SKU
 * - Filter by brand (auto-built from data)
 * - Margin column showing profit per item
 * - Toggle isActive button (optimistic UI)
 * - Last sync timestamp display
 */

"use client";

import { useTransition, useState, useMemo } from "react";
import { runDigiflazzSync, toggleProductStatus } from "./actions";
import { 
  RefreshCcw, Search, ServerCrash, CheckCircle2, 
  ShieldAlert, Filter, ToggleLeft, ToggleRight, 
  TrendingUp, X 
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatRupiah } from "@/lib/utils";

interface Product {
  id: string;
  sku: string;
  brand: string;
  name: string;
  price: number;
  originalPrice: number;
  isActive: boolean;
  isGangguan: boolean;
  isFlashSale: boolean;
  flashSalePrice: number | null;
  category: string;
}

export default function ProductDashboardClient({ products }: { products: Product[] }) {
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("ALL");
  const [showInactive, setShowInactive] = useState(false);

  // Flash Sale Modal State
  const [flashSaleModal, setFlashSaleModal] = useState<{ id: string; name: string; price: number; isFlashSale: boolean; flashSalePrice: number | null } | null>(null);

  // Compute total active/inactive counts
  const activeCount = products.filter((p) => p.isActive).length;
  const inactiveCount = products.length - activeCount;

  // Unique brands for the filter dropdown
  const brands = useMemo(() => {
    const set = new Set(products.map((p) => p.brand));
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    let result = products;

    if (!showInactive) {
      result = result.filter((p) => p.isActive);
    }

    if (brandFilter !== "ALL") {
      result = result.filter((p) => p.brand === brandFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }

    return result;
  }, [products, search, brandFilter, showInactive]);

  const handleSync = () => {
    setToast(null);
    startTransition(async () => {
      const res = await runDigiflazzSync();
      setToast({ msg: res.message, type: res.success ? "success" : "error" });
      setTimeout(() => setToast(null), 6000);
    });
  };

  const handleToggle = (id: string, currentStatus: boolean) => {
    startTransition(async () => {
      const res = await toggleProductStatus(id, currentStatus);
      if (!res.success) {
        setToast({ msg: res.message || "Gagal mengubah status.", type: "error" });
      }
    });
  };

  const handleFlashSaleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flashSaleModal) return;
    startTransition(async () => {
      const { updateFlashSale } = await import("./actions");
      const res = await updateFlashSale(flashSaleModal.id, flashSaleModal.isFlashSale, flashSaleModal.flashSalePrice);
      if (res.success) {
        setToast({ msg: res.message, type: "success" });
        setFlashSaleModal(null);
      } else {
        setToast({ msg: res.message || "Gagal menyimpan", type: "error" });
      }
    });
  };

  // Compute total margin for currently visible products
  const totalMargin = useMemo(
    () => filtered.reduce((sum, p) => sum + (p.price - p.originalPrice), 0),
    [filtered]
  );

  return (
    <div>
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
        <div>
          <h2 className="px-title px-title-shadow text-3xl md:text-4xl text-ink">Produk Digiflazz</h2>
          <p className="text-ink-2 font-medium">
            Sinkronisasi harga otomatis dari API Digiflazz.
          </p>
          <div className="flex gap-3 mt-3">
            <span className="text-xs font-bold text-grass-d bg-[#E8F5DF] px-3 py-1 rounded-full border border-grass">
              {activeCount} Aktif
            </span>
            {inactiveCount > 0 && (
              <span className="text-xs font-bold text-ink-2 bg-panel-2 px-3 py-1 rounded-full border border-ink/20">
                {inactiveCount} Nonaktif
              </span>
            )}
          </div>
        </div>

        <button
          onClick={handleSync}
          disabled={isPending}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all text-sm shrink-0 ${
            isPending
              ? "bg-slot text-ink-2 cursor-wait border border-ink/20"
              : "bg-grass-d hover:bg-grass text-white hover:-translate-y-1 "
          }`}
        >
          <RefreshCcw className={`w-5 h-5 ${isPending ? "animate-spin" : ""}`} />
          {isPending ? "Menyinkronisasi..." : "Tarik Data Digiflazz"}
        </button>
      </div>

      {/* ── Toast Notification ── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6"
          >
            <div
              className={`px-5 py-4 rounded-xl flex items-center gap-3 font-semibold text-sm border ${
                toast.type === "success"
                  ? "bg-[#E8F5DF] border-grass text-grass-d"
                  : "bg-redstone-l border-redstone text-redstone"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 shrink-0" />
              )}
              {toast.msg}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Table Card ── */}
      <div className="bg-panel px-flat rounded-3xl overflow-hidden flex flex-col" style={{ minHeight: "65vh" }}>
        {/* Controls */}
        <div className="p-4 border-b border-ink/20 flex flex-wrap gap-3 items-center bg-panel-2">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-2" />
            <input
              type="text"
              placeholder="Cari SKU, nama, atau brand..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border border-ink/20 text-ink pl-9 pr-4 py-2.5 rounded-xl text-sm focus:border-grass-d focus:outline-none"
            />
          </div>

          {/* Brand Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-2 pointer-events-none" />
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="bg-panel-2 border border-ink/20 text-ink-2 text-sm rounded-xl pl-8 pr-4 py-2.5 focus:outline-none focus:border-grass-d"
            >
              <option value="ALL">Semua Brand</option>
              {brands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          {/* Toggle Inactive */}
          <button
            onClick={() => setShowInactive((v) => !v)}
            className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border ${
              showInactive
                ? "bg-slot border-ink/20 text-ink-2"
                : "bg-panel-2 border-ink/20 text-ink-2 hover:text-ink"
            }`}
          >
            {showInactive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
            {showInactive ? "Sembunyikan Nonaktif" : "Tampilkan Nonaktif"}
          </button>

          {/* Reset */}
          {(search || brandFilter !== "ALL") && (
            <button
              onClick={() => { setSearch(""); setBrandFilter("ALL"); }}
              className="flex items-center gap-1 text-xs text-grass-d hover:text-ink font-bold transition-colors"
            >
              <X className="w-3 h-3" /> Reset
            </button>
          )}

          {/* Count */}
          <div className="ml-auto text-ink-2 text-sm font-bold">
            <span className="text-ink">{filtered.length}</span> item
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead className="sticky top-0 z-10 bg-panel ">
              <tr className="text-xs font-bold text-ink-2 border-b border-ink/20 uppercase tracking-wider">
                <th className="py-4 px-5 w-10">•</th>
                <th className="py-4 px-5">SKU</th>
                <th className="py-4 px-5">Nama Produk</th>
                <th className="py-4 px-5 text-right">Modal</th>
                <th className="py-4 px-5 text-right">Harga Jual</th>
                <th className="py-4 px-5 text-right flex items-center justify-end gap-1">Aksi Khusus</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-ink/15">
              {filtered.map((p) => {
                const margin = p.price - p.originalPrice;
                const marginPct = p.originalPrice > 0 ? ((margin / p.originalPrice) * 100).toFixed(1) : "0";
                return (
                  <tr
                    key={p.id}
                    className={`transition-colors group ${p.isActive ? "hover:bg-slot" : "opacity-60 bg-panel-2"}`}
                  >
                    <td className="py-3 px-5">
                      <button
                        onClick={() => handleToggle(p.id, p.isActive)}
                        disabled={isPending}
                        title={p.isActive ? "Klik untuk nonaktifkan" : "Klik untuk aktifkan"}
                        aria-label={`${p.isActive ? "Nonaktifkan" : "Aktifkan"} ${p.name}`}
                        aria-pressed={p.isActive}
                        className={`grid h-11 w-11 place-items-center transition-all duration-300 ${isPending ? "opacity-30 cursor-wait" : "hover:scale-110"}`}
                      >
                        {p.isActive ? (
                          <ToggleRight className="w-7 h-7 text-grass-d fill-[#E8F5DF]" />
                        ) : (
                          <ToggleLeft className="w-6 h-6 text-ink-2" />
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-5 text-ink-2 font-mono text-xs font-bold">{p.sku}</td>
                    <td className="py-3 px-5">
                      <div className="flex flex-col items-start gap-1">
                        <span className="text-ink font-bold block text-sm leading-tight">{p.name}</span>
                        <div className="flex flex-wrap gap-1 mt-0.5">
                          <span className="text-xs text-grass-d font-bold bg-[#E8F5DF] px-2 py-0.5 rounded-md border border-grass">
                            {p.brand}
                          </span>
                          {p.isGangguan && (
                            <span className="text-xs text-redstone font-bold bg-redstone-l px-2 py-0.5 rounded-md border border-redstone flex items-center gap-1">
                              <span className="w-1.5 h-1.5 bg-redstone rounded-full "></span>
                              Gangguan
                            </span>
                          )}
                          {p.isFlashSale && (
                            <span className="text-xs text-gold-d font-bold bg-gold-l px-2 py-0.5 rounded-md border border-gold-d flex items-center gap-1">
                              ⚡ FS: {formatRupiah(p.flashSalePrice || 0)}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-5 text-right text-ink-2 text-sm line-through">
                      {formatRupiah(p.originalPrice)}
                    </td>
                    <td className="py-3 px-5 text-right text-ink font-black">
                      {formatRupiah(p.price)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setFlashSaleModal(p)}
                          className="px-3 py-1.5 bg-panel-2 border border-ink/20 hover:bg-slot text-xs font-bold rounded-lg text-ink-2 transition-colors"
                        >
                          ⚡ Set FS
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="py-16 text-center">
              <ServerCrash className="w-12 h-12 mx-auto mb-3 text-ink-2" />
              <p className="font-bold text-ink">Tidak ada produk ditemukan</p>
              <p className="text-ink-2 text-sm mt-1">
                {search || brandFilter !== "ALL"
                  ? "Coba ubah kata kunci atau filter."
                  : "Klik 'Tarik Data Digiflazz' untuk sinkronisasi pertama."}
              </p>
            </div>
          )}
        </div>

        {/* Footer Summary */}
        {filtered.length > 0 && (
          <div className="p-4 border-t border-ink/20 flex items-center justify-between text-xs text-ink-2 bg-panel-2">
            <span>
              Menampilkan <strong className="text-ink">{filtered.length}</strong> produk
            </span>
            <span className="font-bold text-grass-d flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              Total Margin: {formatRupiah(totalMargin)}
            </span>
          </div>
        )}
      </div>

      {/* ── Flash Sale Modal ── */}
      <AnimatePresence>
        {flashSaleModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2216]/60 "
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className="bg-panel px-flat rounded-2xl p-6 w-full max-w-md "
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-ink flex items-center gap-2">
                  <span className="text-gold-d">⚡</span> Setup Flash Sale
                </h3>
                <button onClick={() => setFlashSaleModal(null)} className="text-ink-2 hover:text-ink">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-ink-2 mb-6 line-clamp-2">{flashSaleModal.name}</p>

              <form onSubmit={handleFlashSaleSave} className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-panel-2 border border-ink/20 rounded-xl">
                  <div>
                    <p className="font-bold text-ink text-sm">Aktifkan Flash Sale</p>
                    <p className="text-xs text-ink-2">Status produk ini dalam kampanye</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFlashSaleModal(prev => prev ? { ...prev, isFlashSale: !prev.isFlashSale } : null)}
                    className="hover:scale-110 transition-transform"
                  >
                    {flashSaleModal.isFlashSale ? (
                      <ToggleRight className="w-8 h-8 text-gold-d" />
                    ) : (
                      <ToggleLeft className="w-8 h-8 text-ink-2" />
                    )}
                  </button>
                </div>

                {flashSaleModal.isFlashSale && (
                  <div>
                    <label className="block text-xs font-bold text-ink-2 uppercase tracking-wider mb-2">
                      Harga Flash Sale (Rp)
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={flashSaleModal.flashSalePrice || ""}
                      onChange={(e) => setFlashSaleModal(prev => prev ? { ...prev, flashSalePrice: parseFloat(e.target.value) || 0 } : null)}
                      className="w-full bg-white border border-ink/20 focus:border-grass-d text-ink rounded-xl px-4 py-3 outline-none transition-colors"
                      placeholder="Masukkan harga coret..."
                    />
                    <p className="text-xs text-ink-2 mt-2">
                      Harga asli saat ini: <strong className="line-through">{formatRupiah(flashSaleModal.price)}</strong>
                    </p>
                  </div>
                )}

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setFlashSaleModal(null)}
                    className="flex-1 py-3 px-4 rounded-xl font-bold text-ink-2 bg-panel-2 hover:bg-slot transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="flex-1 py-3 px-4 rounded-xl font-bold text-ink bg-gold hover:bg-[#F7C53A] transition-colors flex justify-center items-center gap-2"
                  >
                    {isPending ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
