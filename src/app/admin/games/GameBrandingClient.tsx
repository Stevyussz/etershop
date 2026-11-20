"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { upsertGameConfig, type BrandWithConfig } from "./actions";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { PixelDialog } from "@/components/pixel/PixelDialog";

const CATEGORIES = ["Semua", "Games", "Voucher", "Pulsa & Data", "Aplikasi Premium", "Populer"] as const;

export default function GameBrandingClient({ initialBrands }: { initialBrands: BrandWithConfig[] }) {
  const router = useRouter();
  const [brands, setBrands] = useState<BrandWithConfig[]>(initialBrands);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");
  const [editing, setEditing] = useState<BrandWithConfig | null>(null);
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [category, setCategory] = useState("Games");
  const [isPopular, setIsPopular] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return brands.filter((b) => {
      const cat = b.config?.category || "Games";
      if (categoryFilter === "Populer") {
        if (!b.config?.isPopular) return false;
      } else if (categoryFilter !== "Semua" && cat !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const displayTitle = (b.config?.title || b.brand).toLowerCase();
      return b.brand.toLowerCase().includes(q) || displayTitle.includes(q);
    });
  }, [brands, search, categoryFilter]);

  const openEditor = (item: BrandWithConfig) => {
    setEditing(item);
    setTitle(item.config?.title ?? "");
    setImageUrl(item.config?.imageUrl ?? "");
    setCategory(item.config?.category ?? "Games");
    setIsPopular(Boolean(item.config?.isPopular));
    setMsg(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const brandName = editing.brand;

    startTransition(async () => {
      const res = await upsertGameConfig({
        brand: brandName,
        title,
        imageUrl,
        category,
        isPopular,
      });
      setMsg(res);
      if (res.ok) {
        setBrands((prev) =>
          prev.map((item) =>
            item.brand === brandName
              ? {
                  brand: brandName,
                  config: {
                    id: item.config?.id ?? brandName,
                    brand: brandName,
                    title: title.trim() || null,
                    imageUrl: imageUrl.trim() || null,
                    category: category.trim() || "Games",
                    isPopular,
                  },
                }
              : item
          )
        );
        setEditing(null);
        router.refresh();
      }
    });
  };

  const configuredCount = brands.filter((b) => Boolean(b.config?.imageUrl)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-2">Katalog Top-Up</p>
          <h1 className="mt-1 font-display text-[22px] sm:text-[26px] leading-[1.3] text-ink">
            Branding Game ({brands.length})
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Atur judul tampilan, ikon poster, kategori, dan status populer untuk setiap brand Digiflazz ({configuredCount} sudah pakai ikon kustom).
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

      <div className="px-flat p-4 space-y-3">
        <div className="relative">
          <PixelIcon name="search" size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari brand Digiflazz atau judul tampilan..."
            className="px-input w-full pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              aria-pressed={categoryFilter === cat}
              className="px-slot px-3 py-1.5 text-xs font-bold"
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-panel p-8 bg-card text-center">
          <p className="text-sm font-semibold text-ink">Brand tidak ditemukan.</p>
          <p className="mt-1 text-xs text-ink-2">Coba ubah kata kunci pencarian atau filter kategori.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const c = item.config;
            return (
              <article key={item.brand} className="px-panel p-4 bg-card flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="px-flat w-14 h-14 shrink-0 bg-slot flex items-center justify-center overflow-hidden">
                    {c?.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.imageUrl} alt={c.title || item.brand} className="w-full h-full object-cover" />
                    ) : (
                      <PixelIcon name="gamepad" size={22} className="text-ink-3" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-chip bg-slot text-ink-2">{c?.category || "Games"}</span>
                      {c?.isPopular && <span className="px-chip bg-gold-l text-gold-d">Populer</span>}
                    </div>
                    <h2 className="mt-1.5 font-display text-sm text-ink truncate">
                      {c?.title || item.brand}
                    </h2>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-2 truncate">
                      Digiflazz: {item.brand}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t-2 border-dashed border-[#8C6D46]/30">
                  <span className={`text-[11px] font-semibold ${c?.imageUrl ? "text-grass-d" : "text-ink-3"}`}>
                    {c?.imageUrl ? "Ikon terpasang" : "Belum ada ikon"}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditor(item)}
                    className="px-btn px-btn-cream px-btn-sm"
                  >
                    <PixelIcon name="pickaxe" size={12} />
                    Edit
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PixelDialog
        open={Boolean(editing)}
        onClose={() => !isPending && setEditing(null)}
        labelledBy="game-edit-title"
        className="w-full max-w-lg"
      >
        <div className="px-panel bg-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-2">
                Edit Branding
              </p>
              <h2 id="game-edit-title" className="mt-0.5 font-display text-base text-ink">
                {editing?.brand}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              disabled={isPending}
              className="px-btn px-btn-cream px-btn-icon"
              aria-label="Tutup dialog"
            >
              <PixelIcon name="close" size={14} />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label htmlFor="game-title" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Judul Tampilan (Opsional)
              </label>
              <input
                id="game-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={editing?.brand || "Mobile Legends: Bang Bang"}
                className="px-input w-full"
              />
            </div>

            <div>
              <label htmlFor="game-image" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                URL Poster / Ikon
              </label>
              <input
                id="game-image"
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/images/games/mlbb.webp atau https://..."
                className="px-input w-full font-mono text-xs"
              />
              <p className="mt-1 text-[11px] text-ink-2">Harus diawali <code className="font-mono">/</code> atau <code className="font-mono">https://</code>.</p>
            </div>

            <div>
              <label htmlFor="game-category" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Kategori
              </label>
              <select
                id="game-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-input w-full"
              >
                <option value="Games">Games</option>
                <option value="Voucher">Voucher</option>
                <option value="Pulsa & Data">Pulsa &amp; Data</option>
                <option value="Aplikasi Premium">Aplikasi Premium</option>
              </select>
            </div>

            <label className="px-flat p-3 flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isPopular}
                onChange={(e) => setIsPopular(e.target.checked)}
                className="h-4 w-4 accent-[#3C8527]"
              />
              <div>
                <span className="block text-sm font-bold text-ink">Tandai sebagai Game Populer</span>
                <span className="block text-xs text-ink-2">Ditampilkan di urutan teratas katalog top-up.</span>
              </div>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                disabled={isPending}
                className="px-btn px-btn-cream"
              >
                Batal
              </button>
              <button type="submit" disabled={isPending} className="px-btn">
                <PixelIcon name="check" size={14} />
                {isPending ? "Menyimpan..." : "Simpan Branding"}
              </button>
            </div>
          </form>
        </div>
      </PixelDialog>
    </div>
  );
}
