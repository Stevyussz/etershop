"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  applyPricingTarget,
  searchProducts,
  updatePriceSettings,
  type PriceSettingsData,
} from "./price-actions";
import { calculateDynamicPrice } from "@/lib/pricing";
import { formatRupiah } from "@/lib/utils";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { PixelDialog } from "@/components/pixel/PixelDialog";

const SAMPLE_MODAL_PRICES = [5000, 20000, 75000, 150000, 400000];

export default function PriceSettingsClient({
  initialSettings,
  brands,
}: {
  initialSettings: PriceSettingsData | null;
  brands: string[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);

  const [markupType, setMarkupType] = useState(initialSettings?.globalMarkupType ?? "TIERED");
  const [markupPercent, setMarkupPercent] = useState(String(initialSettings?.globalMarkupPercent ?? 5));
  const [markupFixed, setMarkupFixed] = useState(String(initialSettings?.globalMarkupFixed ?? 2000));
  const [validatorUrl, setValidatorUrl] = useState(
    initialSettings?.gameValidatorUrl ?? "https://api.vany.my.id/api/game/"
  );

  const [selectedBrand, setSelectedBrand] = useState(brands[0] ?? "");
  const [skuQuery, setSkuQuery] = useState("");
  const [skuResults, setSkuResults] = useState<
    { sku: string; name: string; brand: string; price: number; originalPrice: number }[]
  >([]);
  const [selectedSku, setSelectedSku] = useState("");

  const [confirmApply, setConfirmApply] = useState<{
    mode: "all" | "brand" | "sku";
    target?: string;
    label: string;
  } | null>(null);

  const previewSettings = {
    globalMarkupType: markupType,
    globalMarkupPercent: Number(markupPercent) || 0,
    globalMarkupFixed: Number(markupFixed) || 0,
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await updatePriceSettings({
        globalMarkupType: markupType,
        globalMarkupPercent: Number(markupPercent),
        globalMarkupFixed: Number(markupFixed),
        gameValidatorUrl: validatorUrl.trim(),
      });
      setMsg(res);
      if (res.ok) router.refresh();
    });
  };

  const handleSearchSku = async (q: string) => {
    setSkuQuery(q);
    if (q.trim().length < 2) {
      setSkuResults([]);
      return;
    }
    const results = await searchProducts(q);
    setSkuResults(results);
  };

  const executeApply = () => {
    if (!confirmApply) return;
    const { mode, target } = confirmApply;
    startTransition(async () => {
      const res = await applyPricingTarget(mode, target);
      setConfirmApply(null);
      setMsg(res);
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-2">Pricing Engine</p>
          <h1 className="mt-1 font-display text-[22px] sm:text-[26px] leading-[1.3] text-ink">
            Atur Margin Harga &amp; Validator
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Tentukan rumus keuntungan otomatis produk Digiflazz, endpoint validasi nickname game, lalu terapkan ke katalog.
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <form onSubmit={handleSaveSettings} className="px-panel p-5 bg-card lg:col-span-2 space-y-4">
          <h2 className="font-display text-sm text-ink">Konfigurasi Formula Harga</h2>

          <div>
            <label htmlFor="markup-type" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
              Strategi Margin
            </label>
            <select
              id="markup-type"
              value={markupType}
              onChange={(e) => setMarkupType(e.target.value)}
              className="px-input w-full"
            >
              <option value="TIERED">TIERED — Otomatis Bertingkat (Rekomendasi)</option>
              <option value="PERCENT">PERCENT — Persentase Tetap dari Harga Modal</option>
              <option value="FIXED">FIXED — Nominal Tetap (Rp)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="markup-percent" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Persentase Margin (%)
              </label>
              <input
                id="markup-percent"
                type="number"
                min={0}
                max={500}
                step={0.5}
                value={markupPercent}
                onChange={(e) => setMarkupPercent(e.target.value)}
                disabled={markupType !== "PERCENT"}
                className="px-input w-full font-mono disabled:opacity-50"
              />
            </div>
            <div>
              <label htmlFor="markup-fixed" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Margin Tetap (Rupiah)
              </label>
              <input
                id="markup-fixed"
                type="number"
                min={0}
                step={100}
                value={markupFixed}
                onChange={(e) => setMarkupFixed(e.target.value)}
                disabled={markupType !== "FIXED"}
                className="px-input w-full font-mono disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="validator-url" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
              Primary Nickname Validator Base URL
            </label>
            <input
              id="validator-url"
              type="url"
              value={validatorUrl}
              onChange={(e) => setValidatorUrl(e.target.value)}
              placeholder="https://api.vany.my.id/api/game/"
              className="px-input w-full font-mono text-xs"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={isPending} className="px-btn">
              <PixelIcon name="check" size={14} />
              {isPending ? "Menyimpan..." : "Simpan Pengaturan Harga"}
            </button>
          </div>
        </form>

        {/* Live Simulator */}
        <section className="px-panel p-5 bg-card space-y-3">
          <h2 className="font-display text-sm text-ink">Simulasi Harga Jual</h2>
          <p className="text-xs text-ink-2">
            Pratinjau langsung hasil perhitungan dengan pembulatan Rp 100 ke atas.
          </p>
          <div className="space-y-2 pt-1">
            {SAMPLE_MODAL_PRICES.map((modal) => {
              const sell = calculateDynamicPrice(modal, previewSettings);
              const profit = sell - modal;
              return (
                <div key={modal} className="px-flat p-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-ink-2">Modal:</span>{" "}
                    <strong className="font-mono text-ink">{formatRupiah(modal)}</strong>
                  </div>
                  <div className="text-right font-mono">
                    <span className="font-bold text-ink">{formatRupiah(sell)}</span>
                    <span className="block text-[10px] text-grass-d">+{formatRupiah(profit)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bulk Apply Panel */}
      <section className="px-panel p-5 bg-card space-y-5">
        <div>
          <h2 className="font-display text-sm text-ink">Terapkan Formula ke Database Produk</h2>
          <p className="text-xs text-ink-2 mt-0.5">
            Pastikan kamu sudah menekan <strong>Simpan Pengaturan Harga</strong> sebelum menerapkan perubahan massal ke produk yang sudah disync.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="px-flat p-4 space-y-3 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-ink">1. Semua SKU</h3>
              <p className="text-xs text-ink-2 mt-1">Hitung ulang seluruh harga jual produk top-up aktif maupun nonaktif.</p>
            </div>
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                setConfirmApply({
                  mode: "all",
                  label: "SEMUA produk top-up di database",
                })
              }
              className="px-btn px-btn-gold w-full"
            >
              Terapkan ke Semua
            </button>
          </div>

          <div className="px-flat p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-ink">2. Per Game / Brand</h3>
              <select
                aria-label="Pilih game"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="px-input w-full"
              >
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={isPending || !selectedBrand}
              onClick={() =>
                setConfirmApply({
                  mode: "brand",
                  target: selectedBrand,
                  label: `semua produk brand "${selectedBrand}"`,
                })
              }
              className="px-btn px-btn-cream w-full"
            >
              Terapkan ke Brand Ini
            </button>
          </div>

          <div className="px-flat p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-ink">3. SKU Spesifik</h3>
              <input
                type="search"
                value={skuQuery}
                onChange={(e) => handleSearchSku(e.target.value)}
                placeholder="Ketik minimal 2 huruf nama/SKU..."
                className="px-input w-full text-xs"
              />
              {skuResults.length > 0 && (
                <select
                  aria-label="Pilih hasil pencarian SKU"
                  value={selectedSku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="px-input w-full text-xs"
                >
                  <option value="">-- Pilih SKU ({skuResults.length}) --</option>
                  {skuResults.map((r) => (
                    <option key={r.sku} value={r.sku}>
                      [{r.sku}] {r.name} ({formatRupiah(r.price)})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <button
              type="button"
              disabled={isPending || !selectedSku}
              onClick={() =>
                setConfirmApply({
                  mode: "sku",
                  target: selectedSku,
                  label: `SKU "${selectedSku}"`,
                })
              }
              className="px-btn px-btn-cream w-full"
            >
              Terapkan ke SKU Ini
            </button>
          </div>
        </div>
      </section>

      <PixelDialog
        open={Boolean(confirmApply)}
        onClose={() => !isPending && setConfirmApply(null)}
        labelledBy="apply-price-title"
        className="w-full max-w-md"
      >
        <div className="px-panel bg-card p-5 space-y-4">
          <h2 id="apply-price-title" className="font-display text-sm text-ink">
            Terapkan Harga Jual Baru?
          </h2>
          <p className="text-xs text-ink-2 leading-relaxed">
            Harga jual untuk <strong>{confirmApply?.label}</strong> akan dihitung ulang dari harga modal terbaru menggunakan pengaturan tersimpan.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmApply(null)}
              disabled={isPending}
              className="px-btn px-btn-cream"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={executeApply}
              disabled={isPending}
              className="px-btn"
            >
              <PixelIcon name="check" size={14} />
              {isPending ? "Memproses..." : "Ya, Terapkan"}
            </button>
          </div>
        </div>
      </PixelDialog>
    </div>
  );
}
