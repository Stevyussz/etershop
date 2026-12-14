"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createProduct, updateProduct, deleteProduct, toggleProductActive, toggleProductFeatured,
} from "../actions";
import type { ActionResult } from "@/lib/adminAction";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite, spriteForCategory } from "@/components/pixel/PixelArt";
import { PixelCover } from "@/components/pixel/PixelCover";
import { PixelDialog } from "@/components/pixel/PixelDialog";
import { formatRupiah } from "@/lib/utils";
import { parseVariants, priceRange, galleryOf, isSafeImageUrl } from "@/lib/product";
import { PAYMENT_MODE_INFO, type PaymentMode } from "@/lib/shopOrderStatus";
import { useNow } from "@/components/product/PromoFx";

export interface AdminProduct {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice: number | null;
  imageUrl: string | null;
  images: string[];
  variantsJson: string | null;
  features: string | null;
  processTime: string | null;
  soldCount: number;
  paymentMode: string;
  isFeatured: boolean;
  isActive: boolean;
  stock: number;
  categoryId: string;
  categoryName: string;
  createdAt: string;
  flashSaleEndsAt?: string | null;
}

const COVERS = [
  { slug: "hosting-minecraft", label: "Hosting" },
  { slug: "skin-minecraft", label: "Skin" },
  { slug: "addon-minecraft", label: "Addon" },
  { slug: "realms", label: "Realms" },
  { slug: "jasa-website", label: "Website" },
  { slug: "desain-logo-banner", label: "Desain" },
  { slug: "intro-animasi-3d", label: "Intro 3D" },
  { slug: "jasa-setup-server", label: "Setup" },
  { slug: "produk-digital", label: "Lainnya" },
];

type StatusFilter = "all" | "active" | "hidden" | "featured" | "out";
type SortKey = "newest" | "sold" | "price_asc" | "price_desc" | "name";

interface VariantRow { name: string; price: string; originalPrice: string; stock: string }

/** Flash sale end time. Sent as ISO so the server never guesses the admin's timezone. */
const futureIso = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString();

function FlashSaleField({ initial }: { initial: string | null }) {
  const [iso, setIso] = useState<string>(initial ?? "");
  const now = useNow(30000);
  const toLocal = (v: string) => {
    if (!v) return "";
    const d = new Date(v);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  const add = (hours: number) => setIso(futureIso(hours));
  const active = Boolean(iso && now != null && new Date(iso).getTime() > now);
  return (
    <fieldset className="space-y-2 border-t-[3px] border-dashed border-ink/20 pt-3">
      <legend className="mb-1 flex items-center gap-2 text-sm font-semibold"><PixelIcon name="fire" size={14} className="text-redstone" /> Flash sale</legend>
      <input type="hidden" name="flashSaleEndsAt" value={iso} />
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="e-flash" className="sr-only">Berakhir pada</label>
        <input id="e-flash" type="datetime-local" value={toLocal(iso)} onChange={(e) => setIso(e.target.value ? new Date(e.target.value).toISOString() : "")} className="px-input min-h-10 max-w-[15rem] py-1.5 text-sm" />
        {[{ h: 6, t: "+6 jam" }, { h: 24, t: "+1 hari" }, { h: 72, t: "+3 hari" }].map((b) => (
          <button key={b.h} type="button" onClick={() => add(b.h)} className="px-btn px-btn-cream px-btn-sm">{b.t}</button>
        ))}
        {iso && <button type="button" onClick={() => setIso("")} className="px-btn px-btn-red px-btn-sm">Matikan</button>}
      </div>
      <p className={`text-xs ${active ? "font-semibold text-redstone" : "text-ink-2"}`}>
        {active ? `Aktif: api dan hitung mundur tampil sampai ${new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}.` : iso ? "Waktunya sudah lewat, efek flash sale tidak tampil." : "Kosong = tidak ada flash sale."}
        {" "}Isi juga harga coret supaya diskonnya terlihat. Saat waktu habis efeknya hilang otomatis, tapi harga tidak berubah sendiri.
      </p>
    </fieldset>
  );
}

function Thumb({ p, className = "" }: { p: Pick<AdminProduct, "imageUrl" | "categoryName" | "title">; className?: string }) {
  const validCustom = isSafeImageUrl(p.imageUrl) && !p.imageUrl!.startsWith("/covers/");
  return (
    <span className={`px-slot relative block overflow-hidden ${className}`}>
      {validCustom ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.imageUrl!} alt="" className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <PixelCover kind={spriteForCategory(p.categoryName, p.title)} ratio="1/1" className="h-full w-full" />
      )}
    </span>
  );
}

// ─────────────────────────────────────────────
// EDITOR
// ─────────────────────────────────────────────
function ProductEditor({
  product, categories, onClose, onSaved,
}: {
  product: AdminProduct | null;
  categories: { id: string; name: string }[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const isEdit = !!product;
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [previewFailed, setPreviewFailed] = useState(false);
  const [gallery, setGallery] = useState((product?.images ?? []).join("\n"));
  const [variants, setVariants] = useState<VariantRow[]>(
    parseVariants(product?.variantsJson).map((v) => ({
      name: v.name, price: String(v.price), originalPrice: v.originalPrice != null ? String(v.originalPrice) : "", stock: v.stock != null ? String(v.stock) : "",
    }))
  );
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);

  const setVariant = (i: number, key: keyof VariantRow, value: string) =>
    setVariants((rows) => rows.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));

  const cleanVariants = variants.filter((v) => v.name.trim());

  const submit = (formData: FormData) => {
    setError(null);
    // With variants, the base price mirrors the cheapest variant so sorting and "mulai dari" stay correct
    if (cleanVariants.length) {
      const missing = cleanVariants.findIndex((v) => v.price.trim() === "" || !Number.isFinite(Number(v.price)) || Number(v.price) < 0);
      if (missing >= 0) { setError(`Harga varian "${cleanVariants[missing].name}" belum diisi.`); document.getElementById(`v-price-${variants.indexOf(cleanVariants[missing])}`)?.focus(); return; }
      const cheapest = cleanVariants.reduce((a, b) => (Number(b.price) < Number(a.price) ? b : a));
      formData.set("price", cheapest.price);
      formData.set("originalPrice", cheapest.originalPrice);
    }
    const trimmedImg = imageUrl.trim();
    if (trimmedImg && !isSafeImageUrl(trimmedImg)) {
      setError("URL gambar utama tidak valid. Pastikan diawali https://... atau /covers/...");
      return;
    }
    const rawGalleryLines = gallery.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 8);
    const badGallery = rawGalleryLines.find((u) => !isSafeImageUrl(u));
    if (badGallery) {
      setError(`URL galeri tidak valid: "${badGallery.slice(0, 45)}". Pastikan diawali https://... atau /...`);
      return;
    }

    formData.set("variantsJson", cleanVariants.length ? JSON.stringify(cleanVariants) : "");
    formData.set("imageUrl", trimmedImg);
    formData.set("images", rawGalleryLines.join("\n"));
    formData.set("isActive", isActive ? "on" : "off");
    if (isFeatured) formData.set("isFeatured", "on"); else formData.delete("isFeatured");

    startTransition(async () => {
      try {
        const res = product ? await updateProduct(product.id, formData) : await createProduct(formData);
        if (res.ok) onSaved(res.message ?? "Tersimpan.");
        else setError(res.message);
      } catch {
        setError("Gagal menghubungi server. Kalau halaman ini lama terbuka, sesi admin mungkin berakhir: muat ulang lalu login lagi.");
      }
    });
  };

  const galleryList = gallery.split("\n").map((s) => s.trim()).filter(Boolean);

  return (
    <PixelDialog open onClose={onClose} labelledBy="editor-title" className="w-full max-w-4xl" closeOnEscape={!isPending}>
      <div className="px-panel flex max-h-[92vh] flex-col">
        <div className="grass-top flex items-center justify-between gap-3 px-5 py-3 text-white">
          <h2 id="editor-title" className="font-pixel text-xl">{isEdit ? "Edit produk" : "Tambah produk"}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup editor" className="grid h-11 w-11 place-items-center hover:text-gold">
            <PixelIcon name="close" size={14} />
          </button>
        </div>

        <form action={submit} className="overflow-y-auto p-5 pt-8 md:p-7 md:pt-9">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
            {/* Left: info */}
            <div className="space-y-5">
              <div>
                <label htmlFor="e-title" className="mb-1.5 block text-sm font-semibold">Nama produk</label>
                <input id="e-title" name="title" required defaultValue={product?.title} placeholder="Hosting Minecraft Performance" className="px-input" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="e-cat" className="mb-1.5 block text-sm font-semibold">Kategori</label>
                  <select id="e-cat" name="categoryId" required defaultValue={product?.categoryId ?? ""} className="px-input">
                    <option value="" disabled>Pilih kategori</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="e-process" className="mb-1.5 block text-sm font-semibold">Estimasi pengerjaan</label>
                  <input id="e-process" name="processTime" defaultValue={product?.processTime ?? ""} placeholder="1-2 hari kerja" className="px-input" />
                </div>
              </div>
              <div>
                <label htmlFor="e-desc" className="mb-1.5 block text-sm font-semibold">Deskripsi</label>
                <textarea id="e-desc" name="description" required rows={5} defaultValue={product?.description} placeholder="Jelaskan produknya: untuk siapa, spesifikasi, syarat." className="px-input min-h-32" />
              </div>
              <div>
                <label htmlFor="e-feat" className="mb-1.5 block text-sm font-semibold">Yang didapat pembeli</label>
                <textarea id="e-feat" name="features" rows={4} defaultValue={product?.features ?? ""} placeholder={"Satu poin per baris, misalnya:\nRAM 4GB, slot 20 pemain\nPanel Pterodactyl\nBackup harian"} className="px-input min-h-28 text-sm" />
              </div>

              {/* Pricing */}
              <fieldset className="px-flat space-y-4 bg-panel-2 p-4">
                <legend className="sr-only">Harga dan stok</legend>
                <p className="font-pixel text-lg">Harga & stok</p>
                <div className="grid grid-cols-2 gap-4">
                  {cleanVariants.length > 0 ? (
                    <div className="col-span-2 flex flex-wrap items-center justify-between gap-3 bg-gold-l p-3" style={{ boxShadow: "0 0 0 2px #2E2216" }}>
                      <div className="min-w-0 text-sm">
                        <p className="font-bold">Harga diatur per varian</p>
                        <p className="text-xs text-ink-2">
                          {cleanVariants.length} varian · mulai {formatRupiah(Math.min(...cleanVariants.map((v) => Number(v.price) || 0)))}. Harga dan harga coret diubah di daftar varian.
                        </p>
                      </div>
                      <button type="button" onClick={() => { const el = document.getElementById("v-price-0") as HTMLInputElement | null; el?.scrollIntoView({ behavior: "smooth", block: "center" }); el?.focus(); el?.select(); }} className="px-btn px-btn-sm shrink-0">
                        <PixelIcon name="tag" size={12} /> Ubah harga varian
                      </button>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label htmlFor="e-price" className="mb-1.5 block text-xs font-semibold">Harga (Rp)</label>
                        <input id="e-price" name="price" type="number" min={0} inputMode="numeric" required defaultValue={product?.price} className="px-input" />
                      </div>
                      <div>
                        <label htmlFor="e-orig" className="mb-1.5 block text-xs font-semibold">Harga coret</label>
                        <input id="e-orig" name="originalPrice" type="number" min={0} inputMode="numeric" defaultValue={product?.originalPrice ?? ""} className="px-input" />
                      </div>
                    </>
                  )}
                  <div>
                    <label htmlFor="e-stock" className="mb-1.5 block text-xs font-semibold">Stok (-1 = ∞)</label>
                    <input id="e-stock" name="stock" type="number" min={-1} defaultValue={product?.stock ?? -1} className="px-input" />
                  </div>
                  <div>
                    <label htmlFor="e-sold" className="mb-1.5 block text-xs font-semibold">Terjual</label>
                    <input id="e-sold" name="soldCount" type="number" min={0} defaultValue={product?.soldCount ?? 0} aria-describedby="e-sold-hint" className="px-input" />
                  </div>
                </div>
                <p id="e-sold-hint" className="text-xs text-ink-2">Terjual tampil di halaman produk. Isi sesuai jumlah penjualan nyata. Stok 1–3 otomatis tampil &ldquo;Sisa N!&rdquo; dengan efek menyala.</p>
                <FlashSaleField initial={product?.flashSaleEndsAt ?? null} />

                {/* Payment mode */}
                <fieldset className="space-y-2 pt-2">
                  <legend className="mb-1 text-sm font-semibold">Cara bayar di checkout</legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(Object.keys(PAYMENT_MODE_INFO) as PaymentMode[]).map((m) => (
                      <label key={m} className="px-slot flex cursor-pointer flex-col gap-0.5 p-2.5 has-[:checked]:bg-gold-l">
                        <span className="flex items-center gap-2 text-sm font-bold">
                          <input type="radio" name="paymentMode" value={m} defaultChecked={(product?.paymentMode ?? "FULL") === m} className="accent-[#2D6914]" />
                          {PAYMENT_MODE_INFO[m].label}
                        </span>
                        <span className="text-[11px] leading-snug text-ink-2">{PAYMENT_MODE_INFO[m].hint}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {/* Variants */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Varian (opsional)</p>
                    <button type="button" onClick={() => setVariants((r) => [...r, { name: "", price: "", originalPrice: "", stock: "" }])} className="px-btn px-btn-cream px-btn-sm">
                      <PixelIcon name="plus" size={10} /> Varian
                    </button>
                  </div>
                  {variants.length === 0 && <p className="text-xs text-ink-2">Contoh: Hosting 2GB / 4GB / 8GB, atau Skin Basic / Premium.</p>}
                  {variants.map((v, i) => (
                    <div key={i} className="grid grid-cols-[1.4fr_1fr_1fr_0.7fr_auto] items-end gap-2">
                      <div>
                        <label htmlFor={`v-name-${i}`} className="mb-1 block text-[11px] font-semibold">Nama</label>
                        <input id={`v-name-${i}`} value={v.name} onChange={(e) => setVariant(i, "name", e.target.value)} placeholder="4GB" className="px-input min-h-10 py-1.5 text-sm" />
                      </div>
                      <div>
                        <label htmlFor={`v-price-${i}`} className="mb-1 block text-[11px] font-semibold">Harga</label>
                        <input id={`v-price-${i}`} type="number" min={0} value={v.price} onChange={(e) => setVariant(i, "price", e.target.value)} className="px-input min-h-10 py-1.5 text-sm" />
                      </div>
                      <div>
                        <label htmlFor={`v-orig-${i}`} className="mb-1 block text-[11px] font-semibold">Coret</label>
                        <input id={`v-orig-${i}`} type="number" min={0} value={v.originalPrice} onChange={(e) => setVariant(i, "originalPrice", e.target.value)} className="px-input min-h-10 py-1.5 text-sm" />
                      </div>
                      <div>
                        <label htmlFor={`v-stock-${i}`} className="mb-1 block text-[11px] font-semibold">Stok</label>
                        <input id={`v-stock-${i}`} type="number" min={-1} value={v.stock} onChange={(e) => setVariant(i, "stock", e.target.value)} placeholder="∞" className="px-input min-h-10 py-1.5 text-sm" />
                      </div>
                      <button type="button" onClick={() => setVariants((r) => r.filter((_, idx) => idx !== i))} aria-label={`Hapus varian ${v.name || i + 1}`} className="grid h-10 w-10 place-items-center text-redstone hover:bg-redstone-l">
                        <PixelIcon name="trash" size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </fieldset>
            </div>

            {/* Right: media + flags */}
            <div className="space-y-6">
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Gambar utama (rasio 1:1 di katalog)</legend>
                <div className="px-slot relative mb-3 aspect-square max-w-[16rem] overflow-hidden">
                  {isSafeImageUrl(imageUrl) && !previewFailed ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageUrl.trim()}
                      alt="Pratinjau gambar utama"
                      onError={() => setPreviewFailed(true)}
                      className="h-full w-full object-cover"
                      style={imageUrl.trim().startsWith("/covers/") ? { imageRendering: "pixelated" } : undefined}
                    />
                  ) : (
                    <span className="grid h-full place-items-center px-4 text-center text-xs text-ink-2">
                      {imageUrl.trim()
                        ? previewFailed
                          ? "Pratinjau gagal dimuat. Pastikan link mengarah langsung ke file gambar (.png/.jpg/.webp)."
                          : "URL belum lengkap (wajib diawali https:// atau /)."
                        : "Kosong: cover pixel 1:1 otomatis sesuai kategori"}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {COVERS.map((c) => {
                    const url = `/covers/${c.slug}.png`;
                    const selected = imageUrl === url;
                    return (
                      <button key={c.slug} type="button" onClick={() => { setPreviewFailed(false); setImageUrl(selected ? "" : url); }} aria-pressed={selected} className="px-slot block p-1 text-left">
                        <span className="relative block aspect-video overflow-hidden">
                          <Image src={url} alt="" fill sizes="100px" className="object-cover" style={{ imageRendering: "pixelated" }} />
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] font-semibold">{c.label}</span>
                      </button>
                    );
                  })}
                </div>
                <label htmlFor="e-img" className="mb-1 mt-3 block text-xs font-semibold text-ink-2">Atau URL gambar sendiri (rekomendasi rasio 1:1)</label>
                <input id="e-img" value={imageUrl} onChange={(e) => { setPreviewFailed(false); setImageUrl(e.target.value); }} placeholder="https://..." className="px-input min-h-10 py-1.5 text-sm" />
                {/cdn\.discordapp\.com|media\.discordapp\.net/i.test(imageUrl) && (
                  <p className="mt-1.5 text-xs font-semibold text-[#B45309]">
                    Peringatan: link gambar Discord kedaluwarsa otomatis dalam 24 jam. Pakai host permanen seperti ImgBB (i.ibb.co), Cloudinary, atau file di folder public/.
                  </p>
                )}
              </fieldset>

              <div>
                <label htmlFor="e-gallery" className="mb-1.5 block text-sm font-semibold">Galeri tambahan</label>
                <textarea id="e-gallery" value={gallery} onChange={(e) => setGallery(e.target.value)} rows={3} placeholder={"Satu URL per baris (maks 8)\nhttps://.../screenshot-1.png"} className="px-input min-h-24 text-sm" />
                {galleryList.filter(isSafeImageUrl).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {galleryList.filter(isSafeImageUrl).slice(0, 8).map((u, idx) => (
                      <span key={`${u}-${idx}`} className="px-slot relative block h-14 w-14 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u} alt="" className="h-full w-full object-cover" loading="lazy" />
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-5 w-5 accent-[#2D6914]" />
                  Tampilkan di toko
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="h-5 w-5 accent-[#2D6914]" />
                  Produk unggulan (tampil duluan di beranda)
                </label>
              </div>
            </div>
          </div>

          <div aria-live="polite">
            {error && (
              <p className="mt-6 flex items-start gap-2 bg-redstone-l p-3 text-sm font-semibold text-redstone" style={{ boxShadow: "0 0 0 2px #B8322A" }}>
                <PixelIcon name="alert" size={14} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}
          </div>

          <div className="mt-8 flex flex-wrap justify-end gap-4 border-t-[3px] border-dashed border-ink/20 pt-6">
            <button type="button" onClick={onClose} className="px-btn px-btn-cream">Batal</button>
            <button type="submit" disabled={isPending} className="px-btn">
              {isPending ? (<><PixelIcon name="refresh" size={14} className="animate-spin" /> Menyimpan...</>) : (<><PixelIcon name="check" size={14} /> {isEdit ? "Simpan perubahan" : "Tambah produk"}</>)}
            </button>
          </div>
        </form>
      </div>
    </PixelDialog>
  );
}

// ─────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────
export default function ShopProductsClient({
  categories, products, loadFailed,
}: {
  categories: { id: string; name: string }[];
  products: AdminProduct[];
  loadFailed: boolean;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [editing, setEditing] = useState<AdminProduct | null | "new">(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("newest");

  const run = (id: string, fn: () => Promise<ActionResult>, ok: string) => {
    setMessage(null);
    setBusyId(id);
    startTransition(async () => {
      try {
        const res = await fn();
        if (res.ok) {
          setMessage({ tone: "ok", text: ok });
          router.refresh();
        } else {
          setMessage({ tone: "error", text: res.message });
        }
      } catch {
        setMessage({ tone: "error", text: "Gagal menghubungi server. Kalau halaman ini lama terbuka, sesi admin mungkin berakhir: muat ulang lalu login lagi." });
      } finally {
        setBusyId(null);
      }
    });
  };

  const stats = useMemo(() => ({
    total: products.length,
    active: products.filter((p) => p.isActive).length,
    featured: products.filter((p) => p.isFeatured).length,
    out: products.filter((p) => p.stock === 0).length,
    sold: products.reduce((n, p) => n + (p.soldCount || 0), 0),
  }), [products]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = products.filter((p) =>
      (cat === "all" || p.categoryId === cat) &&
      (status === "all" || (status === "active" && p.isActive) || (status === "hidden" && !p.isActive) || (status === "featured" && p.isFeatured) || (status === "out" && p.stock === 0)) &&
      (!term || p.title.toLowerCase().includes(term) || p.categoryName.toLowerCase().includes(term))
    );
    list = [...list].sort((a, b) =>
      sort === "sold" ? b.soldCount - a.soldCount :
      sort === "price_asc" ? priceRange(a).min - priceRange(b).min :
      sort === "price_desc" ? priceRange(b).min - priceRange(a).min :
      sort === "name" ? a.title.localeCompare(b.title) :
      b.createdAt.localeCompare(a.createdAt)
    );
    return list;
  }, [products, q, cat, status, sort]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="px-title px-title-shadow text-3xl md:text-4xl">Produk Toko Minecraft</h1>
          <p className="mt-1 max-w-2xl text-ink-2">Katalog yang tampil di beranda, halaman Katalog, dan detail produk (checkout QRIS, DP 50%, atau konsultasi).</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/categories" className="px-btn px-btn-cream"><PixelIcon name="grid" size={14} /> Kategori</Link>
          <button type="button" onClick={() => setEditing("new")} disabled={categories.length === 0} className="px-btn"><PixelIcon name="plus" size={14} /> Tambah produk</button>
        </div>
      </div>

      <div aria-live="polite">
        {message && (
          <p className={`flex items-start gap-2 p-3 text-sm font-semibold ${message.tone === "ok" ? "bg-[#E8F5DF] text-grass-d" : "bg-redstone-l text-redstone"}`} style={{ boxShadow: `0 0 0 2px ${message.tone === "ok" ? "#2D6914" : "#B8322A"}` }}>
            <PixelIcon name={message.tone === "ok" ? "check" : "alert"} size={14} className="mt-0.5 shrink-0" /> {message.text}
          </p>
        )}
      </div>
      {loadFailed && <p className="px-flat bg-redstone-l p-4 text-sm text-redstone">Gagal memuat data dari database. Muat ulang halaman.</p>}
      {categories.length === 0 && !loadFailed && (
        <div className="px-flat flex flex-wrap items-center justify-between gap-4 bg-gold-l p-4">
          <p className="text-sm">Belum ada kategori. Buat dulu (misalnya Hosting, Skin, Addon, Realms, Website, Desain) supaya produk bisa ditambahkan.</p>
          <Link href="/admin/categories" className="px-btn px-btn-sm">Buat kategori</Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-5 md:grid-cols-5">
        {[
          { label: "Total produk", value: stats.total, sprite: "chest" as const },
          { label: "Aktif di toko", value: stats.active, sprite: "grassBlock" as const },
          { label: "Unggulan", value: stats.featured, sprite: "chestGold" as const },
          { label: "Stok habis", value: stats.out, sprite: "chestOpen" as const },
          { label: "Total terjual", value: stats.sold, sprite: "gold" as const },
        ].map((s) => (
          <div key={s.label} className="px-panel flex items-center gap-3 p-4">
            <span className="px-slot grid h-11 w-11 shrink-0 place-items-center"><Sprite name={s.sprite} size={28} /></span>
            <div>
              <p className="text-xs text-ink-2">{s.label}</p>
              <p className="text-2xl font-extrabold tabular">{s.value.toLocaleString("id-ID")}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="px-flat flex flex-col gap-4 bg-panel-2 p-4 lg:flex-row lg:items-end">
        <div className="relative flex-1">
          <label htmlFor="f-q" className="mb-1 block text-xs font-semibold">Cari</label>
          <input id="f-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nama produk atau kategori" className="px-input min-h-10 py-1.5 pl-10 text-sm" />
          <PixelIcon name="search" size={14} className="pointer-events-none absolute bottom-3 left-3.5 text-ink-2" />
        </div>
        <div>
          <label htmlFor="f-cat" className="mb-1 block text-xs font-semibold">Kategori</label>
          <select id="f-cat" value={cat} onChange={(e) => setCat(e.target.value)} className="px-input min-h-10 py-1.5 text-sm">
            <option value="all">Semua kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-status" className="mb-1 block text-xs font-semibold">Status</label>
          <select id="f-status" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className="px-input min-h-10 py-1.5 text-sm">
            <option value="all">Semua</option>
            <option value="active">Aktif</option>
            <option value="hidden">Disembunyikan</option>
            <option value="featured">Unggulan</option>
            <option value="out">Stok habis</option>
          </select>
        </div>
        <div>
          <label htmlFor="f-sort" className="mb-1 block text-xs font-semibold">Urutkan</label>
          <select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="px-input min-h-10 py-1.5 text-sm">
            <option value="newest">Terbaru</option>
            <option value="sold">Terlaris</option>
            <option value="price_asc">Harga terendah</option>
            <option value="price_desc">Harga tertinggi</option>
            <option value="name">Nama A-Z</option>
          </select>
        </div>
      </div>

      {/* List */}
      {products.length === 0 ? (
        <div className="px-panel flex flex-col items-center gap-3 px-6 py-14 text-center">
          <Sprite name="chestOpen" size={80} />
          <p className="font-pixel text-xl">Belum ada produk</p>
          <p className="max-w-sm text-sm text-ink-2">Selama kosong, halaman Toko menampilkan etalase layanan yang mengarah ke WhatsApp.</p>
          {categories.length > 0 && <button type="button" onClick={() => setEditing("new")} className="px-btn mt-2"><PixelIcon name="plus" size={14} /> Tambah produk pertama</button>}
        </div>
      ) : visible.length === 0 ? (
        <p className="px-flat p-6 text-center text-sm text-ink-2">Tidak ada produk yang cocok dengan filter ini.</p>
      ) : (
        <ul className="space-y-4">
          {visible.map((p) => {
            const busy = busyId === p.id;
            const range = priceRange(p);
            const variants = parseVariants(p.variantsJson);
            const pics = galleryOf(p).length;
            return (
              <li key={p.id} className={`px-panel grid gap-4 p-4 md:grid-cols-[6rem_1fr_auto] md:items-center ${p.isActive ? "" : "bg-panel-2"}`}>
                <Thumb p={p} className="aspect-square w-24 shrink-0" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-extrabold leading-snug">{p.title}</p>
                    {p.isFeatured && <span className="px-chip bg-gold font-sans text-[11px] font-bold">Unggulan</span>}
                    {p.flashSaleEndsAt && new Date(p.flashSaleEndsAt).getTime() > Date.now() && <span className="px-chip bg-redstone font-sans text-[11px] font-bold text-white">Flash sale</span>}
                    {!p.isActive && <span className="px-chip bg-slot font-sans text-[11px] font-bold">Disembunyikan</span>}
                    {p.stock === 0 && <span className="px-chip bg-redstone-l font-sans text-[11px] font-bold text-redstone">Stok habis</span>}
                  </div>
                  <p className="mt-1 text-sm text-ink-2">{p.categoryName}</p>
                  <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    <div className="flex gap-1.5"><dt className="text-ink-2">Harga</dt><dd className="font-extrabold tabular">{range.hasVariants && range.min !== range.max ? `${formatRupiah(range.min)} - ${formatRupiah(range.max)}` : formatRupiah(range.min)}</dd></div>
                    <div className="flex gap-1.5"><dt className="text-ink-2">Stok</dt><dd className="font-bold tabular">{p.stock < 0 ? "∞" : p.stock}</dd></div>
                    <div className="flex gap-1.5"><dt className="text-ink-2">Terjual</dt><dd className="font-bold tabular">{p.soldCount}</dd></div>
                    {variants.length > 0 && <div className="flex gap-1.5"><dt className="text-ink-2">Varian</dt><dd className="font-bold">{variants.length}</dd></div>}
                    <div className="flex gap-1.5"><dt className="text-ink-2">Foto</dt><dd className="font-bold">{pics || "cover otomatis"}</dd></div>
                  </dl>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  <button type="button" onClick={() => setEditing(p)} className="px-btn px-btn-sm"><PixelIcon name="pickaxe" size={12} /> Edit</button>
                  <button type="button" disabled={busy} aria-pressed={p.isFeatured} onClick={() => run(p.id, () => toggleProductFeatured(p.id, !p.isFeatured), p.isFeatured ? "Dihapus dari unggulan." : "Ditandai unggulan.")} className={`px-btn px-btn-sm ${p.isFeatured ? "px-btn-gold" : "px-btn-cream"}`}>
                    <PixelIcon name="crown" size={12} /> <span className="sr-only">Unggulan</span>
                  </button>
                  <button type="button" disabled={busy} aria-pressed={p.isActive} onClick={() => run(p.id, () => toggleProductActive(p.id, !p.isActive), p.isActive ? `${p.title} disembunyikan.` : `${p.title} ditampilkan.`)} className={`px-btn px-btn-sm ${p.isActive ? "px-btn-cream" : "px-btn-dirt"}`}>
                    {p.isActive ? "Aktif" : "Nonaktif"}
                  </button>
                  <a href={`/product/${p.id}`} target="_blank" rel="noopener noreferrer" aria-label={`Lihat ${p.title} di toko`} className="px-btn px-btn-cream px-btn-sm"><PixelIcon name="share" size={12} /></a>
                  <button type="button" disabled={busy} onClick={() => { if (confirm(`Hapus "${p.title}"? Tidak bisa dibatalkan.`)) run(p.id, () => deleteProduct(p.id), `${p.title} dihapus.`); }} aria-label={`Hapus ${p.title}`} className="px-btn px-btn-red px-btn-sm">
                    <PixelIcon name="trash" size={12} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <ProductEditor
          product={editing === "new" ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={(msg) => { setEditing(null); setMessage({ tone: "ok", text: msg }); router.refresh(); }}
        />
      )}
    </div>
  );
}
