"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { runDigiflazzSync, toggleProductStatus, updateFlashSale } from "./actions";
import { formatRupiah } from "@/lib/utils";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { PixelDialog } from "@/components/pixel/PixelDialog";

export interface AdminTopupProduct {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  type: string;
  originalPrice: number;
  price: number;
  isActive: boolean;
  isGangguan: boolean;
  isFlashSale: boolean;
  flashSalePrice: number | null;
}

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE" | "GANGGUAN" | "FLASH";

const PAGE_SIZE = 50;

export default function ProductDashboardClient({
  initialProducts,
  loadFailed = false,
}: {
  initialProducts: AdminTopupProduct[];
  loadFailed?: boolean;
}) {
  const router = useRouter();
  const [products, setProducts] = useState<AdminTopupProduct[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [isSyncing, startSync] = useTransition();
  const [isMutating, startMutate] = useTransition();

  const [flashTarget, setFlashTarget] = useState<AdminTopupProduct | null>(null);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [flashPriceInput, setFlashPriceInput] = useState("");

  const brands = useMemo(() => {
    const s = new Set<string>();
    for (const p of products) s.add(p.brand);
    return ["ALL", ...Array.from(s).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const stats = useMemo(() => {
    let active = 0;
    let gangguan = 0;
    let flash = 0;
    for (const p of products) {
      if (p.isActive) active++;
      if (p.isGangguan) gangguan++;
      if (p.isFlashSale) flash++;
    }
    return { total: products.length, active, gangguan, flash };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (brandFilter !== "ALL" && p.brand !== brandFilter) return false;
      if (statusFilter === "ACTIVE" && !p.isActive) return false;
      if (statusFilter === "INACTIVE" && p.isActive) return false;
      if (statusFilter === "GANGGUAN" && !p.isGangguan) return false;
      if (statusFilter === "FLASH" && !p.isFlashSale) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, brandFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSync = () => {
    setMsg(null);
    startSync(async () => {
      const res = await runDigiflazzSync();
      setMsg(res);
      if (res.ok) router.refresh();
    });
  };

  const handleToggle = (item: AdminTopupProduct) => {
    startMutate(async () => {
      const res = await toggleProductStatus(item.id, item.isActive);
      setMsg(res);
      if (res.ok) {
        setProducts((prev) =>
          prev.map((p) => (p.id === item.id ? { ...p, isActive: !item.isActive } : p))
        );
      }
    });
  };

  const openFlashModal = (item: AdminTopupProduct) => {
    setFlashTarget(item);
    setFlashEnabled(item.isFlashSale);
    setFlashPriceInput(String(item.flashSalePrice ?? item.price));
  };

  const handleSaveFlash = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flashTarget) return;
    const targetId = flashTarget.id;
    const parsedPrice = flashEnabled ? Math.round(Number(flashPriceInput)) : null;

    startMutate(async () => {
      const res = await updateFlashSale(targetId, flashEnabled, parsedPrice);
      setMsg(res);
      if (res.ok) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === targetId
              ? { ...p, isFlashSale: flashEnabled, flashSalePrice: flashEnabled ? parsedPrice : null }
              : p
          )
        );
        setFlashTarget(null);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-2">Katalog Provider</p>
          <h1 className="mt-1 font-display text-[22px] sm:text-[26px] leading-[1.3] text-ink">
            SKU Top-Up Digiflazz
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Kelola produk Digiflazz, status aktif, gangguan provider, dan harga Flash Sale.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSync}
          disabled={isSyncing}
          className="px-btn px-btn-gold"
        >
          <PixelIcon name="refresh" size={14} className={isSyncing ? "animate-spin" : ""} />
          {isSyncing ? "Menyinkronkan..." : "Sync Digiflazz"}
        </button>
      </div>

      {loadFailed && (
        <div role="status" className="px-flat bg-redstone-l text-redstone px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <PixelIcon name="warning" size={14} />
          Gagal memuat produk dari database.
        </div>
      )}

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

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="px-panel p-3.5 bg-card">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2">Total SKU</p>
          <p className="mt-1 font-mono text-lg font-bold text-ink">{stats.total}</p>
        </div>
        <div className="px-panel p-3.5 bg-card">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2">Aktif</p>
          <p className="mt-1 font-mono text-lg font-bold text-grass-d">{stats.active}</p>
        </div>
        <div className="px-panel p-3.5 bg-card">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2">Gangguan</p>
          <p className="mt-1 font-mono text-lg font-bold text-redstone">{stats.gangguan}</p>
        </div>
        <div className="px-panel p-3.5 bg-card">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2">Flash Sale</p>
          <p className="mt-1 font-mono text-lg font-bold text-gold-d">{stats.flash}</p>
        </div>
      </div>

      <div className="px-flat p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-2">
            <PixelIcon name="search" size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama produk, SKU, atau brand..."
              className="px-input w-full pl-9"
            />
          </div>
          <select
            aria-label="Filter brand"
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setPage(1);
            }}
            className="px-input w-full"
          >
            {brands.map((b) => (
              <option key={b} value={b}>
                {b === "ALL" ? "Semua Brand" : b}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["ALL", "Semua"],
              ["ACTIVE", "Aktif"],
              ["INACTIVE", "Nonaktif"],
              ["GANGGUAN", "Gangguan"],
              ["FLASH", "Flash Sale"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setStatusFilter(key);
                setPage(1);
              }}
              aria-pressed={statusFilter === key}
              className="px-slot px-3 py-1.5 text-xs font-bold"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-panel p-8 bg-card text-center">
          <p className="text-sm font-semibold text-ink">Tidak ada SKU yang cocok dengan filter ini.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="px-panel bg-card overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b-2 border-[#8C6D46] bg-slot text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2">
                  <th className="p-3">SKU &amp; Brand</th>
                  <th className="p-3">Nama Produk</th>
                  <th className="p-3">Modal</th>
                  <th className="p-3">Harga Jual</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#8C6D46]/30">
                {pageItems.map((p) => {
                  const margin = p.price - p.originalPrice;
                  return (
                    <tr key={p.id} className="hover:bg-cream/60">
                      <td className="p-3 align-top">
                        <p className="font-mono text-xs font-bold text-ink">{p.sku}</p>
                        <p className="text-[11px] text-ink-2">{p.brand}</p>
                      </td>
                      <td className="p-3 align-top">
                        <p className="font-semibold text-ink">{p.name}</p>
                        <p className="text-[11px] text-ink-2">{p.category} · {p.type}</p>
                      </td>
                      <td className="p-3 align-top font-mono text-xs text-ink-2">
                        {formatRupiah(p.originalPrice)}
                      </td>
                      <td className="p-3 align-top font-mono">
                        <p className="text-xs font-bold text-ink">{formatRupiah(p.price)}</p>
                        <p className={`text-[11px] ${margin >= 0 ? "text-grass-d" : "text-redstone"}`}>
                          {margin >= 0 ? "+" : ""}{formatRupiah(margin)}
                        </p>
                        {p.isFlashSale && p.flashSalePrice && (
                          <p className="text-[11px] font-bold text-gold-d mt-0.5">
                            Promo: {formatRupiah(p.flashSalePrice)}
                          </p>
                        )}
                      </td>
                      <td className="p-3 align-top">
                        <div className="flex flex-wrap gap-1">
                          <span className={`px-chip ${p.isActive ? "bg-[#E8F5DF] text-grass-d" : "bg-slot text-ink-2"}`}>
                            {p.isActive ? "Aktif" : "Nonaktif"}
                          </span>
                          {p.isGangguan && (
                            <span className="px-chip bg-redstone-l text-redstone">Gangguan</span>
                          )}
                          {p.isFlashSale && (
                            <span className="px-chip bg-gold-l text-gold-d">Flash</span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 align-top text-right">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => handleToggle(p)}
                            className={`px-btn px-btn-sm ${p.isActive ? "px-btn-cream" : ""}`}
                          >
                            {p.isActive ? "Matikan" : "Aktifkan"}
                          </button>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => openFlashModal(p)}
                            className="px-btn px-btn-gold px-btn-sm"
                          >
                            <PixelIcon name="fire" size={12} />
                            Promo
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-ink-2">
                Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} dari {filtered.length} SKU
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-btn px-btn-cream px-btn-sm"
                >
                  Sebelumnya
                </button>
                <span className="font-mono font-bold text-ink">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-btn px-btn-cream px-btn-sm"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <PixelDialog
        open={Boolean(flashTarget)}
        onClose={() => !isMutating && setFlashTarget(null)}
        labelledBy="flash-dialog-title"
        className="w-full max-w-md"
      >
        <div className="px-panel bg-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-2">Flash Sale SKU</p>
              <h2 id="flash-dialog-title" className="mt-0.5 font-display text-sm text-ink">
                {flashTarget?.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setFlashTarget(null)}
              disabled={isMutating}
              className="px-btn px-btn-cream px-btn-icon"
              aria-label="Tutup dialog"
            >
              <PixelIcon name="close" size={14} />
            </button>
          </div>

          <form onSubmit={handleSaveFlash} className="space-y-4">
            <label className="px-flat p-3 flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={flashEnabled}
                onChange={(e) => setFlashEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#3C8527]"
              />
              <div>
                <span className="block text-sm font-bold text-ink">Aktifkan Harga Flash Sale</span>
                <span className="block text-xs text-ink-2">
                  Harga normal: {flashTarget ? formatRupiah(flashTarget.price) : "-"} · Modal:{" "}
                  {flashTarget ? formatRupiah(flashTarget.originalPrice) : "-"}
                </span>
              </div>
            </label>

            {flashEnabled && (
              <div>
                <label htmlFor="flash-price" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                  Harga Promo (Rupiah)
                </label>
                <input
                  id="flash-price"
                  type="number"
                  min={1000}
                  step={100}
                  value={flashPriceInput}
                  onChange={(e) => setFlashPriceInput(e.target.value)}
                  className="px-input w-full font-mono"
                  required
                />
                <p className="mt-1 text-[11px] text-ink-2">Minimal Rp 1.000 (batas minimum QRIS Midtrans).</p>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFlashTarget(null)}
                disabled={isMutating}
                className="px-btn px-btn-cream"
              >
                Batal
              </button>
              <button type="submit" disabled={isMutating} className="px-btn">
                <PixelIcon name="check" size={14} />
                {isMutating ? "Menyimpan..." : "Simpan Promo"}
              </button>
            </div>
          </form>
        </div>
      </PixelDialog>
    </div>
  );
}
