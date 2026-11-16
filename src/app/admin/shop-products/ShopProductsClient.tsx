"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createProduct, deleteProduct, toggleProductActive, updateProductStock } from "../actions";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { formatRupiah } from "@/lib/utils";

const COVERS = [
  { slug: "hosting-minecraft", label: "Hosting" },
  { slug: "skin-minecraft", label: "Skin" },
  { slug: "addon-minecraft", label: "Addon" },
  { slug: "realms", label: "Realms" },
  { slug: "jasa-website", label: "Website" },
  { slug: "desain-logo-banner", label: "Desain" },
  { slug: "intro-animasi-3d", label: "Intro 3D" },
  { slug: "jasa-setup-server", label: "Setup server" },
  { slug: "produk-digital", label: "Lainnya" },
];

interface Props {
  categories: { id: string; name: string }[];
  products: {
    id: string;
    title: string;
    price: number;
    originalPrice: number | null;
    imageUrl: string | null;
    isFeatured: boolean;
    isActive: boolean;
    stock: number;
    category: { name: string };
  }[];
  loadFailed: boolean;
}

export default function ShopProductsClient({ categories, products, loadFailed }: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [imageUrl, setImageUrl] = useState("");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = (fn: () => Promise<void>, ok: string, id?: string) => {
    setMessage(null);
    if (id) setBusyId(id);
    startTransition(async () => {
      try {
        await fn();
        setMessage({ tone: "ok", text: ok });
        router.refresh();
      } catch (e) {
        setMessage({ tone: "error", text: e instanceof Error ? e.message : "Gagal menyimpan. Coba lagi." });
      } finally {
        setBusyId(null);
      }
    });
  };

  const onCreate = (formData: FormData) => {
    run(async () => {
      await createProduct(formData);
      formRef.current?.reset();
      setImageUrl("");
    }, "Produk ditambahkan dan langsung tampil di Toko Minecraft.");
  };

  return (
    <div className="space-y-10">
      <div>
        <h1 className="px-title px-title-shadow text-3xl md:text-4xl">Produk Toko Minecraft</h1>
        <p className="mt-1 max-w-2xl text-ink-2">
          Produk yang tampil di halaman Toko dan beranda. Pembeli memesan lewat keranjang lalu WhatsApp. Produk top up dari Digiflazz diatur di menu Produk Top Up.
        </p>
      </div>

      <div aria-live="polite">
        {message && (
          <p
            className={`flex items-start gap-2 p-3 text-sm font-semibold ${message.tone === "ok" ? "bg-[#E8F5DF] text-grass-d" : "bg-redstone-l text-redstone"}`}
            style={{ boxShadow: `0 0 0 2px ${message.tone === "ok" ? "#2D6914" : "#B8322A"}` }}
          >
            <PixelIcon name={message.tone === "ok" ? "check" : "alert"} size={14} className="mt-0.5 shrink-0" /> {message.text}
          </p>
        )}
      </div>

      {loadFailed && (
        <p className="px-flat bg-redstone-l p-4 text-sm text-redstone">Gagal memuat data dari database. Muat ulang halaman.</p>
      )}

      <div className="grid gap-10 xl:grid-cols-[minmax(0,26rem)_1fr]">
        {/* Create form */}
        <section className="px-panel p-6" aria-labelledby="new-title">
          <h2 id="new-title" className="mb-5 flex items-center gap-2 font-pixel text-xl"><PixelIcon name="plus" size={14} /> Tambah produk</h2>

          {categories.length === 0 ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-ink-2">Buat minimal satu kategori dulu (misalnya Hosting, Skin, Addon), baru produk bisa ditambahkan.</p>
              <Link href="/admin/categories" className="px-btn px-btn-sm"><PixelIcon name="grid" size={12} /> Buat kategori</Link>
            </div>
          ) : (
            <form ref={formRef} action={onCreate} className="space-y-5">
              <div>
                <label htmlFor="p-title" className="mb-1.5 block text-sm font-semibold">Nama produk</label>
                <input id="p-title" name="title" required placeholder="Contoh: Hosting Minecraft Standard 2GB" className="px-input" />
              </div>
              <div>
                <label htmlFor="p-desc" className="mb-1.5 block text-sm font-semibold">Deskripsi</label>
                <textarea id="p-desc" name="description" required rows={4} placeholder="Spesifikasi, durasi, apa saja yang didapat pembeli." className="px-input min-h-28" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="p-price" className="mb-1.5 block text-sm font-semibold">Harga (Rp)</label>
                  <input id="p-price" name="price" type="number" min={0} required inputMode="numeric" placeholder="25000" className="px-input" />
                </div>
                <div>
                  <label htmlFor="p-orig" className="mb-1.5 block text-sm font-semibold">Harga coret (opsional)</label>
                  <input id="p-orig" name="originalPrice" type="number" min={0} inputMode="numeric" placeholder="35000" className="px-input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="p-cat" className="mb-1.5 block text-sm font-semibold">Kategori</label>
                  <select id="p-cat" name="categoryId" required className="px-input" defaultValue="">
                    <option value="" disabled>Pilih kategori</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="p-stock" className="mb-1.5 block text-sm font-semibold">Stok</label>
                  <input id="p-stock" name="stock" type="number" min={-1} defaultValue={-1} className="px-input" aria-describedby="p-stock-hint" />
                  <p id="p-stock-hint" className="mt-1 text-xs text-ink-2">-1 berarti tidak terbatas</p>
                </div>
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Gambar produk</legend>
                <div className="grid grid-cols-3 gap-3">
                  {COVERS.map((c) => {
                    const url = `/covers/${c.slug}.png`;
                    const selected = imageUrl === url;
                    return (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => setImageUrl(selected ? "" : url)}
                        aria-pressed={selected}
                        className="px-slot block p-1 text-left"
                      >
                        <span className="relative block aspect-video overflow-hidden">
                          <Image src={url} alt="" fill sizes="120px" className="object-cover" style={{ imageRendering: "pixelated" }} />
                        </span>
                        <span className="mt-1 block truncate px-0.5 text-xs font-semibold">{c.label}</span>
                      </button>
                    );
                  })}
                </div>
                <label htmlFor="p-img" className="mb-1.5 mt-4 block text-xs font-semibold text-ink-2">Atau tempel URL gambar sendiri</label>
                <input id="p-img" name="imageUrl" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://... atau /covers/realms.png" className="px-input text-sm" />
                <p className="mt-1 text-xs text-ink-2">Kosongkan untuk memakai cover otomatis sesuai kategori.</p>
              </fieldset>

              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
                <input type="checkbox" name="isFeatured" className="h-5 w-5 accent-[#2D6914]" />
                Tandai sebagai produk unggulan (tampil duluan di beranda)
              </label>

              <button type="submit" disabled={isPending} className="px-btn w-full text-lg">
                {isPending && !busyId ? <><PixelIcon name="refresh" size={16} className="animate-spin" /> Menyimpan...</> : <><PixelIcon name="chest" size={16} /> Simpan produk</>}
              </button>
            </form>
          )}
        </section>

        {/* List */}
        <section className="px-panel p-6" aria-labelledby="list-title">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="list-title" className="flex items-center gap-2 font-pixel text-xl"><PixelIcon name="chest" size={16} /> Daftar produk</h2>
            <span className="px-chip font-sans text-xs font-bold">{products.length} produk</span>
          </div>

          {products.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <Sprite name="chestOpen" size={80} />
              <p className="font-pixel text-xl">Belum ada produk</p>
              <p className="max-w-sm text-sm text-ink-2">Selama kosong, halaman Toko menampilkan etalase layanan yang mengarah ke WhatsApp.</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {products.map((p) => {
                const busy = busyId === p.id;
                return (
                  <li key={p.id} className={`px-flat flex flex-wrap items-center gap-4 p-3 ${p.isActive ? "" : "opacity-70"}`}>
                    <span className="px-slot relative block h-16 w-28 shrink-0 overflow-hidden">
                      {p.imageUrl ? (
                        <Image src={p.imageUrl} alt="" fill sizes="112px" className="object-cover" unoptimized={!p.imageUrl.startsWith("/")} />
                      ) : (
                        <span className="grid h-full place-items-center"><Sprite name="chest" size={32} /></span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{p.title}</p>
                      <p className="text-xs text-ink-2">
                        {p.category.name} · <span className="font-bold text-ink tabular">{formatRupiah(p.price)}</span>
                        {p.isFeatured && <span className="ml-2 px-chip bg-gold font-sans text-[11px] font-bold">Unggulan</span>}
                        {!p.isActive && <span className="ml-2 px-chip bg-slot font-sans text-[11px] font-bold">Disembunyikan</span>}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="sr-only" htmlFor={`stock-${p.id}`}>Stok {p.title}</label>
                      <input
                        id={`stock-${p.id}`}
                        type="number"
                        min={-1}
                        defaultValue={p.stock}
                        className="px-input min-h-10 w-20 py-1 text-sm"
                        onBlur={(e) => {
                          const v = parseInt(e.target.value, 10);
                          if (!Number.isNaN(v) && v !== p.stock) run(() => updateProductStock(p.id, v), `Stok ${p.title} diperbarui.`, p.id);
                        }}
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => toggleProductActive(p.id, !p.isActive), p.isActive ? `${p.title} disembunyikan.` : `${p.title} ditampilkan.`, p.id)}
                        aria-pressed={p.isActive}
                        className={`px-btn px-btn-sm ${p.isActive ? "" : "px-btn-cream"}`}
                      >
                        {p.isActive ? "Aktif" : "Nonaktif"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (confirm(`Hapus "${p.title}"? Tindakan ini tidak bisa dibatalkan.`)) run(() => deleteProduct(p.id), `${p.title} dihapus.`, p.id);
                        }}
                        aria-label={`Hapus ${p.title}`}
                        className="px-btn px-btn-red px-btn-sm h-9 w-9 min-w-0 p-0"
                      >
                        <PixelIcon name="trash" size={14} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
