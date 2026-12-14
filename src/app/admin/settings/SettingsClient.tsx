"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateSiteSettings } from "../actions";
import { formatRupiah } from "@/lib/utils";
import { PixelIcon } from "@/components/pixel/PixelIcon";

export interface AdminSiteSettings {
  popupImageUrl: string | null;
  popupLink: string | null;
  popupActive: boolean;
  ramadhanMode: boolean;
  winterMode: boolean;
  countdownEnd: string | null;
  showLiveSales: boolean;
  bannerItemsJson: string | null;
  promoBarTextsJson: string | null;
  promoBarTone: string | null;
  promoBarLink: string | null;
  promoBarEndsAt: string | null;
  topupBalanceLock: boolean;
  topupBalanceBuffer: number;
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  imageUrl?: string;
  link?: string;
  ctaText?: string;
  gradient: string;
}

const GRADIENT_OPTIONS = [
  { value: "grass", label: "Hijau Rumput", preview: "bg-grass-d text-white" },
  { value: "gold", label: "Emas", preview: "bg-gold-l text-gold-d" },
  { value: "diamond", label: "Biru Berlian", preview: "bg-[#DDF0F7] text-diamond-d" },
  { value: "dirt", label: "Krem / Tanah", preview: "bg-slot text-ink" },
  { value: "redstone", label: "Redstone", preview: "bg-redstone-l text-redstone" },
] as const;

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function parseJsonArray<T>(raw: string | null, fallback: T[]): T[] {
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export default function SettingsClient({
  initialSettings,
  loadFailed = false,
  balanceSummary,
}: {
  initialSettings: AdminSiteSettings | null;
  loadFailed?: boolean;
  balanceSummary?: { effectiveBalance: number | null; lockedSkuCount: number; totalActiveSkuCount: number };
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);

  const [ramadhanMode, setRamadhanMode] = useState(Boolean(initialSettings?.ramadhanMode));
  const [winterMode, setWinterMode] = useState(initialSettings ? initialSettings.winterMode !== false : true);
  const [showLiveSales, setShowLiveSales] = useState(Boolean(initialSettings?.showLiveSales));
  const [topupBalanceLock, setTopupBalanceLock] = useState(initialSettings?.topupBalanceLock ?? true);
  const [topupBalanceBuffer, setTopupBalanceBuffer] = useState(String(initialSettings?.topupBalanceBuffer ?? 0));
  const [countdownLocal, setCountdownLocal] = useState(() =>
    toDateTimeLocal(initialSettings?.countdownEnd ?? null)
  );

  const [promoTexts, setPromoTexts] = useState<string[]>(() => {
    const list = parseJsonArray<string>(initialSettings?.promoBarTextsJson ?? null, []);
    return list.length > 0 ? list.map(String) : [""];
  });
  const [promoTone, setPromoTone] = useState(initialSettings?.promoBarTone || "promo");
  const [promoLink, setPromoLink] = useState(initialSettings?.promoBarLink || "");
  const [promoEndsLocal, setPromoEndsLocal] = useState(() =>
    toDateTimeLocal(initialSettings?.promoBarEndsAt ?? null)
  );

  const [banners, setBanners] = useState<BannerItem[]>(() =>
    parseJsonArray<BannerItem>(initialSettings?.bannerItemsJson ?? null, [])
  );

  const [popupImageUrl, setPopupImageUrl] = useState(initialSettings?.popupImageUrl || "");
  const [popupLink, setPopupLink] = useState(initialSettings?.popupLink || "");
  const [popupActive, setPopupActive] = useState(Boolean(initialSettings?.popupActive));

  const addPromoText = () => setPromoTexts((prev) => [...prev, ""]);
  const removePromoText = (idx: number) =>
    setPromoTexts((prev) => (prev.length <= 1 ? [""] : prev.filter((_, i) => i !== idx)));
  const updatePromoText = (idx: number, val: string) =>
    setPromoTexts((prev) => prev.map((t, i) => (i === idx ? val : t)));

  const addBanner = () => {
    setBanners((prev) => [
      ...prev,
      {
        id: `banner-${Date.now()}-${prev.length + 1}`,
        title: "Promo Spesial EterShop",
        subtitle: "Top-up cepat & jasa setup Minecraft profesional.",
        badge: "PROMO",
        imageUrl: "",
        link: "/topup",
        ctaText: "Cek Sekarang",
        gradient: GRADIENT_OPTIONS[0].value,
      },
    ]);
  };

  const updateBanner = (idx: number, patch: Partial<BannerItem>) => {
    setBanners((prev) => prev.map((b, i) => (i === idx ? { ...b, ...patch } : b)));
  };

  const removeBanner = (idx: number) => {
    setBanners((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveBanner = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= banners.length) return;
    setBanners((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);

    const formData = new FormData();
    if (ramadhanMode) formData.set("ramadhanMode", "on");
    if (winterMode) formData.set("winterMode", "on");
    if (showLiveSales) formData.set("showLiveSales", "on");
    if (countdownLocal) formData.set("countdownEnd", new Date(countdownLocal).toISOString());

    const cleanPromoTexts = promoTexts.map((t) => t.trim()).filter(Boolean);
    formData.set("promoBarTextsJson", JSON.stringify(cleanPromoTexts));
    formData.set("promoBarTone", promoTone);
    formData.set("promoBarLink", promoLink.trim());
    if (promoEndsLocal) formData.set("promoBarEndsAt", new Date(promoEndsLocal).toISOString());

    formData.set("bannerItemsJson", JSON.stringify(banners));

    formData.set("popupImageUrl", popupImageUrl.trim());
    formData.set("popupLink", popupLink.trim());
    if (popupActive) formData.set("popupActive", "on");

    formData.set("topupBalanceSettingsIncluded", "1");
    if (topupBalanceLock) formData.set("topupBalanceLock", "on");
    formData.set("topupBalanceBuffer", String(Math.max(0, Math.round(Number(topupBalanceBuffer) || 0))));

    startTransition(async () => {
      const res = await updateSiteSettings(formData);
      setMsg(res);
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-2">Konfigurasi</p>
          <h1 className="mt-1 px-title px-title-shadow text-3xl md:text-4xl text-ink">
            Pengaturan Situs &amp; Promo Bar
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Atur banner pengumuman atas (Promo Bar), countdown Flash Sale, notifikasi live, dan data banner promosi.
          </p>
        </div>
      </div>

      {loadFailed && (
        <div role="status" className="px-flat bg-redstone-l text-redstone px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <PixelIcon name="warning" size={14} />
          Gagal memuat pengaturan dari database.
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

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Promo Bar Section */}
        <section className="px-panel p-5 bg-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-pixel text-xl text-ink">Promo Bar Atas</h2>
              <p className="text-xs text-ink-2 mt-0.5">
                Teks berjalan/berganti otomatis di paling atas seluruh halaman toko.
              </p>
            </div>
            <button type="button" onClick={addPromoText} className="px-btn px-btn-cream px-btn-sm">
              <PixelIcon name="plus" size={12} />
              Tambah Teks
            </button>
          </div>

          <div className="space-y-2.5">
            {promoTexts.map((txt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={txt}
                  onChange={(e) => updatePromoText(idx, e.target.value)}
                  placeholder={`Teks promo #${idx + 1} (contoh: Diskon 10% kode ETERHEMAT!)`}
                  className="px-input flex-1"
                />
                <button
                  type="button"
                  onClick={() => removePromoText(idx)}
                  className="px-btn px-btn-red px-btn-icon shrink-0"
                  aria-label={`Hapus teks promo ${idx + 1}`}
                >
                  <PixelIcon name="trash" size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label htmlFor="promo-tone" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Warna / Nuansa
              </label>
              <select
                id="promo-tone"
                value={promoTone}
                onChange={(e) => setPromoTone(e.target.value)}
                className="px-input w-full"
              >
                <option value="promo">Promo (Emas / Hijau)</option>
                <option value="info">Info (Biru Berlian)</option>
                <option value="warning">Peringatan (Merah)</option>
              </select>
            </div>
            <div>
              <label htmlFor="promo-link" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Link Tujuan (Opsional)
              </label>
              <input
                id="promo-link"
                type="text"
                value={promoLink}
                onChange={(e) => setPromoLink(e.target.value)}
                placeholder="/topup atau https://..."
                className="px-input w-full"
              />
            </div>
            <div>
              <label htmlFor="promo-end" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Berakhir Pada (Opsional)
              </label>
              <input
                id="promo-end"
                type="datetime-local"
                value={promoEndsLocal}
                onChange={(e) => setPromoEndsLocal(e.target.value)}
                className="px-input w-full font-mono"
              />
            </div>
          </div>
        </section>

        {/* Flash Sale & Storefront Flags */}
        <section className="px-panel p-5 bg-card space-y-4">
          <h2 className="font-pixel text-xl text-ink">Flash Sale Top-Up &amp; Mode Toko</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="px-flat p-3.5 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={winterMode}
                onChange={(e) => setWinterMode(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#0284C7]"
              />
              <div>
                <span className="block text-sm font-bold text-ink">Tema Winter &amp; Salju</span>
                <span className="block text-xs text-ink-2">Aktifkan hujan salju pixel halus, salju di kartu produk, banner Winter Sale &amp; promo bar Winter.</span>
              </div>
            </label>

            <label className="px-flat p-3.5 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={showLiveSales}
                onChange={(e) => setShowLiveSales(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#3C8527]"
              />
              <div>
                <span className="block text-sm font-bold text-ink">Tampilkan Status Penjualan Live</span>
                <span className="block text-xs text-ink-2">Menampilkan indikator aktivitas toko di storefront.</span>
              </div>
            </label>

            <label className="px-flat p-3.5 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={ramadhanMode}
                onChange={(e) => setRamadhanMode(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#3C8527]"
              />
              <div>
                <span className="block text-sm font-bold text-ink">Mode Event Ramadhan</span>
                <span className="block text-xs text-ink-2">Menandai periode campaign Ramadhan di promo bar.</span>
              </div>
            </label>
          </div>

          <div className="max-w-sm">
            <label htmlFor="flash-end" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
              Batas Waktu Flash Sale Top-Up Digiflazz
            </label>
            <input
              id="flash-end"
              type="datetime-local"
              value={countdownLocal}
              onChange={(e) => setCountdownLocal(e.target.value)}
              className="px-input w-full font-mono"
            />
            <p className="mt-1 text-[11px] text-ink-2">
              Produk Top-Up dengan harga Flash Sale aktif hanya memakai harga promo selama tanggal ini belum lewat.
            </p>
          </div>
        </section>

        {/* Smart Balance Lock */}
        <section className="px-panel p-5 bg-card space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-pixel text-xl text-ink">Smart Lock Paket Top-Up (Saldo Digiflazz)</h2>
              <p className="text-xs text-ink-2 mt-0.5">
                Otomatis mengunci nominal Top-Up yang modalnya melebihi saldo Digiflazz agar transaksi pembeli tidak gagal.
              </p>
            </div>
            <span className={`px-chip ${topupBalanceLock ? "bg-[#E8F5DF] text-grass-d" : "bg-slot text-ink-2"}`}>
              {topupBalanceLock ? "Aktif" : "Mati"}
            </span>
          </div>

          <label className="px-flat p-3.5 flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={topupBalanceLock}
              onChange={(e) => setTopupBalanceLock(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#3C8527]"
            />
            <div>
              <span className="block text-sm font-bold text-ink">Aktifkan Smart Balance Lock</span>
              <span className="block text-xs text-ink-2">
                Paket dengan harga modal &gt; saldo efektif akan tampil sebagai &ldquo;Belum tersedia&rdquo; di web dan ditolak saat checkout.
              </span>
            </div>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label htmlFor="balance-buffer" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Cadangan / Buffer Saldo (Rp)
              </label>
              <input
                id="balance-buffer"
                type="number"
                min={0}
                step={1000}
                value={topupBalanceBuffer}
                onChange={(e) => setTopupBalanceBuffer(e.target.value)}
                className="px-input w-full font-mono"
              />
              <p className="mt-1 text-[11px] text-ink-2">
                Cadangan saldo ekstra agar tidak mepet, misal Rp 10.000.
              </p>
            </div>

            {balanceSummary && (
              <div className="px-flat p-3.5 bg-slot text-xs space-y-1">
                <p className="font-bold uppercase tracking-[0.06em] text-ink-2">Status Saat Ini</p>
                <p className="font-mono text-sm font-bold text-ink">
                  Saldo efektif: {balanceSummary.effectiveBalance !== null ? formatRupiah(balanceSummary.effectiveBalance) : "Belum terbaca"}
                </p>
                <p className="text-ink-2">
                  {balanceSummary.lockedSkuCount} dari {balanceSummary.totalActiveSkuCount} SKU aktif sedang dikunci
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Banners JSON Manager */}
        <section className="px-panel p-5 bg-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-pixel text-xl text-ink">Daftar Banner Promosi ({banners.length})</h2>
              <p className="text-xs text-ink-2 mt-0.5">
                Tersimpan terstruktur di <code className="font-mono">bannerItemsJson</code>.
              </p>
            </div>
            <button type="button" onClick={addBanner} className="px-btn px-btn-cream px-btn-sm">
              <PixelIcon name="plus" size={12} />
              Tambah Banner
            </button>
          </div>

          {banners.length === 0 ? (
            <p className="px-flat p-4 text-xs text-ink-2">Belum ada banner tersimpan.</p>
          ) : (
            <div className="space-y-3">
              {banners.map((b, idx) => (
                <div key={b.id} className="px-flat p-4 space-y-3 bg-slot">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-ink">Banner #{idx + 1}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBanner(idx, -1)}
                        className="px-btn px-btn-cream px-btn-sm"
                      >
                        Naik
                      </button>
                      <button
                        type="button"
                        disabled={idx === banners.length - 1}
                        onClick={() => moveBanner(idx, 1)}
                        className="px-btn px-btn-cream px-btn-sm"
                      >
                        Turun
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBanner(idx)}
                        className="px-btn px-btn-red px-btn-icon"
                        aria-label={`Hapus banner ${idx + 1}`}
                      >
                        <PixelIcon name="trash" size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-ink-2 mb-1">Judul Banner</label>
                      <input
                        type="text"
                        value={b.title}
                        onChange={(e) => updateBanner(idx, { title: e.target.value })}
                        className="px-input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-ink-2 mb-1">Subjudul</label>
                      <input
                        type="text"
                        value={b.subtitle ?? ""}
                        onChange={(e) => updateBanner(idx, { subtitle: e.target.value })}
                        className="px-input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-ink-2 mb-1">Badge</label>
                      <input
                        type="text"
                        value={b.badge ?? ""}
                        onChange={(e) => updateBanner(idx, { badge: e.target.value })}
                        className="px-input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-ink-2 mb-1">Tema Warna</label>
                      <select
                        value={b.gradient || GRADIENT_OPTIONS[0].value}
                        onChange={(e) => updateBanner(idx, { gradient: e.target.value })}
                        className="px-input w-full"
                      >
                        {GRADIENT_OPTIONS.map((g) => (
                          <option key={g.value} value={g.value}>
                            {g.label}
                          </option>
                        ))}
                        {!GRADIENT_OPTIONS.some((g) => g.value === b.gradient) && b.gradient && (
                          <option value={b.gradient}>Kustom ({b.gradient.trim() || "default"})</option>
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-ink-2 mb-1">URL Gambar</label>
                      <input
                        type="text"
                        value={b.imageUrl ?? ""}
                        onChange={(e) => updateBanner(idx, { imageUrl: e.target.value })}
                        className="px-input w-full font-mono text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-ink-2 mb-1">Link CTA</label>
                        <input
                          type="text"
                          value={b.link ?? ""}
                          onChange={(e) => updateBanner(idx, { link: e.target.value })}
                          className="px-input w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-ink-2 mb-1">Teks CTA</label>
                        <input
                          type="text"
                          value={b.ctaText ?? ""}
                          onChange={(e) => updateBanner(idx, { ctaText: e.target.value })}
                          className="px-input w-full"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Legacy Popup Fields (preserved for compatibility) */}
        <section className="px-panel p-5 bg-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-pixel text-xl text-ink">Popup Lama (Fallback)</h2>
              <p className="text-xs text-ink-2 mt-0.5">
                Untuk manajemen popup modern berjadwal, gunakan menu Popup Promo. Kolom ini tetap dipertahankan untuk kompatibilitas.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="legacy-popup-img" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                URL Gambar Popup
              </label>
              <input
                id="legacy-popup-img"
                type="text"
                value={popupImageUrl}
                onChange={(e) => setPopupImageUrl(e.target.value)}
                className="px-input w-full font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="legacy-popup-link" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Link Popup
              </label>
              <input
                id="legacy-popup-link"
                type="text"
                value={popupLink}
                onChange={(e) => setPopupLink(e.target.value)}
                className="px-input w-full"
              />
            </div>
          </div>
          <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={popupActive}
              onChange={(e) => setPopupActive(e.target.checked)}
              className="h-4 w-4 accent-[#3C8527]"
            />
            Aktifkan fallback popup lama
          </label>
        </section>

        <div className="flex justify-end">
          <button type="submit" disabled={isPending} className="px-btn">
            <PixelIcon name="check" size={14} />
            {isPending ? "Menyimpan..." : "Simpan Semua Pengaturan"}
          </button>
        </div>
      </form>
    </div>
  );
}
