"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createCategory, deleteCategory } from "../actions";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite, spriteForCategory } from "@/components/pixel/PixelArt";
import { formatDate } from "@/lib/utils";

const toSlug = (text: string) =>
  text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

const SUGGESTIONS = ["Hosting", "Skin", "Addon", "Realms", "Website", "Desain", "Intro 3D"];

interface Category { id: string; name: string; slug: string; createdAt: string; productCount: number }

export default function CategoriesClient({ categories, loadFailed }: { categories: Category[]; loadFailed: boolean }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const effectiveSlug = slugTouched ? toSlug(slug) : toSlug(name);
  const taken = categories.find((c) => c.slug === effectiveSlug);

  const onSubmit = (formData: FormData) => {
    setMessage(null);
    formData.set("slug", effectiveSlug);
    startTransition(async () => {
      try {
        const res = await createCategory(formData);
        if (res.ok) {
          setMessage({ tone: "ok", text: res.message ?? "Kategori ditambahkan." });
          setName(""); setSlug(""); setSlugTouched(false);
          formRef.current?.reset();
          router.refresh();
        } else {
          setMessage({ tone: "error", text: res.message });
        }
      } catch {
        setMessage({ tone: "error", text: "Gagal menghubungi server. Kalau halaman ini lama terbuka, sesi admin mungkin berakhir: muat ulang lalu login lagi." });
      }
    });
  };

  const onDelete = (c: Category) => {
    if (!confirm(`Hapus kategori "${c.name}"?`)) return;
    setMessage(null);
    setBusyId(c.id);
    startTransition(async () => {
      try {
        const res = await deleteCategory(c.id);
        setMessage(res.ok ? { tone: "ok", text: res.message ?? "Kategori dihapus." } : { tone: "error", text: res.message });
        if (res.ok) router.refresh();
      } catch {
        setMessage({ tone: "error", text: "Gagal menghubungi server. Kalau halaman ini lama terbuka, sesi admin mungkin berakhir: muat ulang lalu login lagi." });
      } finally {
        setBusyId(null);
      }
    });
  };

  const existingNames = new Set(categories.map((c) => c.name.toLowerCase()));
  const missing = SUGGESTIONS.filter((s) => !existingNames.has(s.toLowerCase()));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="px-title px-title-shadow text-3xl md:text-4xl">Kategori Toko</h1>
          <p className="mt-1 max-w-2xl text-ink-2">Kelompok produk di halaman Toko Minecraft. Produk top up tidak memakai kategori ini.</p>
        </div>
        <Link href="/admin/shop-products" className="px-btn px-btn-cream"><PixelIcon name="pickaxe" size={14} /> Ke Produk Toko</Link>
      </div>

      <div aria-live="polite">
        {message && (
          <p className={`flex items-start gap-2 p-3 text-sm font-semibold ${message.tone === "ok" ? "bg-[#E8F5DF] text-grass-d" : "bg-redstone-l text-redstone"}`} style={{ boxShadow: `0 0 0 2px ${message.tone === "ok" ? "#2D6914" : "#B8322A"}` }}>
            <PixelIcon name={message.tone === "ok" ? "check" : "alert"} size={14} className="mt-0.5 shrink-0" /> {message.text}
          </p>
        )}
      </div>
      {loadFailed && <p className="px-flat bg-redstone-l p-4 text-sm text-redstone">Gagal memuat kategori dari database. Muat ulang halaman.</p>}

      <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
        <section className="px-panel h-fit p-6" aria-labelledby="add-cat">
          <h2 id="add-cat" className="mb-5 flex items-center gap-2 font-pixel text-xl"><PixelIcon name="plus" size={14} /> Tambah kategori</h2>
          <form ref={formRef} action={onSubmit} className="space-y-4">
            <div>
              <label htmlFor="cat-name" className="mb-1.5 block text-sm font-semibold">Nama kategori</label>
              <input id="cat-name" name="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Server Hosting" className="px-input" />
            </div>
            <div>
              <label htmlFor="cat-slug" className="mb-1.5 block text-sm font-semibold">Slug (alamat URL)</label>
              <input
                id="cat-slug"
                value={slugTouched ? slug : effectiveSlug}
                onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }}
                placeholder="terisi otomatis"
                aria-describedby="cat-slug-hint"
                aria-invalid={!!taken || undefined}
                className="px-input font-mono text-sm"
              />
              <p id="cat-slug-hint" className={`mt-1 text-xs ${taken ? "font-semibold text-redstone" : "text-ink-2"}`}>
                {taken ? `Sudah dipakai kategori "${taken.name}".` : effectiveSlug ? `/shop?category=${effectiveSlug}` : "Dibuat otomatis dari nama. Boleh diubah."}
              </p>
            </div>
            <button type="submit" disabled={isPending || !name.trim() || !!taken} className="px-btn w-full">
              {isPending && !busyId ? <><PixelIcon name="refresh" size={14} className="animate-spin" /> Menyimpan...</> : <><PixelIcon name="check" size={14} /> Simpan kategori</>}
            </button>
          </form>

          {missing.length > 0 && (
            <div className="mt-6 border-t-[3px] border-dashed border-ink/20 pt-5">
              <p className="mb-2 text-xs font-semibold text-ink-2">Isi cepat dari layanan EterShop:</p>
              <div className="flex flex-wrap gap-2">
                {missing.map((s) => (
                  <button key={s} type="button" onClick={() => { setName(s); setSlugTouched(false); }} className="px-chip bg-panel font-sans text-xs font-bold hover:bg-slot">
                    <Sprite name={spriteForCategory(s)} size={14} /> {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="px-panel p-6" aria-labelledby="list-cat">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="list-cat" className="flex items-center gap-2 font-pixel text-xl"><PixelIcon name="grid" size={14} /> Daftar kategori</h2>
            <span className="px-chip font-sans text-xs font-bold">{categories.length} kategori</span>
          </div>
          {categories.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <Sprite name="chestOpen" size={72} />
              <p className="font-pixel text-xl">Belum ada kategori</p>
              <p className="max-w-sm text-sm text-ink-2">Tambahkan kategori pertama, atau pakai tombol isi cepat di kiri.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {categories.map((c) => (
                <li key={c.id} className="px-flat flex flex-wrap items-center gap-4 p-3">
                  <span className="px-slot grid h-12 w-12 shrink-0 place-items-center"><Sprite name={spriteForCategory(c.name)} size={30} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{c.name}</p>
                    <p className="text-xs text-ink-2"><span className="font-mono">/{c.slug}</span> · {c.productCount} produk · dibuat {formatDate(new Date(c.createdAt))}</p>
                  </div>
                  <a href={`/shop?category=${c.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`Lihat ${c.name} di toko`} className="px-btn px-btn-cream px-btn-sm"><PixelIcon name="share" size={12} /></a>
                  <button
                    type="button"
                    onClick={() => onDelete(c)}
                    disabled={busyId === c.id || c.productCount > 0}
                    title={c.productCount > 0 ? "Tidak bisa dihapus: masih ada produk" : undefined}
                    aria-label={c.productCount > 0 ? `${c.name} tidak bisa dihapus karena masih punya produk` : `Hapus ${c.name}`}
                    className="px-btn px-btn-red px-btn-sm"
                  >
                    <PixelIcon name="trash" size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-ink-2">Kategori yang masih punya produk tidak bisa dihapus. Pindahkan atau hapus produknya dulu.</p>
        </section>
      </div>
    </div>
  );
}
