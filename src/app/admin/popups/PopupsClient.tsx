"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PixelIcon, type PixelIconName } from "@/components/pixel/PixelIcon";
import { PixelDialog } from "@/components/pixel/PixelDialog";
import { PopupCard, type PopupData } from "@/components/popup/PopupCard";
import { useNow } from "@/components/product/PromoFx";
import { savePopup, togglePopup, deletePopup } from "./actions";

export type AdminPopup = {
  id: string; kind: "FLASH" | "VOUCHER" | "NOTICE" | "IMAGE"; title: string; body: string | null; ctaText: string | null; ctaLink: string | null;
  imageUrl: string | null; productId: string | null; voucherCode: string | null; tone: string; countdownTo: string | null;
  startAt: string | null; endAt: string | null; pages: string; frequency: string; delaySec: number; isActive: boolean; priority: number; updatedAt: string;
};
export type FlashProduct = { id: string; title: string; imageUrl: string | null; price: number; originalPrice: number | null; flashSaleEndsAt: string | null };

const KIND_INFO: Record<AdminPopup["kind"], { label: string; icon: PixelIconName; hint: string }> = {
  FLASH: { label: "Flash Sale", icon: "fire", hint: "Produk + api + hitung mundur" },
  VOUCHER: { label: "Voucher / Loot", icon: "gift", hint: "Kode yang bisa disalin" },
  NOTICE: { label: "Pengumuman", icon: "scroll", hint: "Info, peringatan, jadwal" },
  IMAGE: { label: "Gambar custom", icon: "grid", hint: "Desain sendiri" },
};
const PAGES = [{ v: "all", t: "Semua halaman" }, { v: "home", t: "Beranda" }, { v: "shop", t: "Toko Minecraft" }, { v: "topup", t: "Top Up" }];
const FREQ = [{ v: "session", t: "Sekali per kunjungan" }, { v: "day", t: "Sekali per hari" }, { v: "always", t: "Setiap buka halaman" }];

const toLocal = (v: string | null) => {
  if (!v) return "";
  const d = new Date(v);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : "");
const fmt = (v: string | null) => (v ? new Date(v).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "");

function status(p: AdminPopup, now: number) {
  if (!p.isActive) return { t: "Mati", c: "bg-slot text-ink-2" };
  if (p.startAt && new Date(p.startAt).getTime() > now) return { t: "Terjadwal", c: "bg-[#DDF0F7] text-diamond-d" };
  if (p.endAt && new Date(p.endAt).getTime() <= now) return { t: "Berakhir", c: "bg-redstone-l text-redstone" };
  return { t: "Tayang", c: "bg-[#E8F5DF] text-grass-d" };
}

const EMPTY: AdminPopup = { id: "", kind: "NOTICE", title: "", body: "", ctaText: "", ctaLink: "", imageUrl: "", productId: null, voucherCode: "", tone: "info", countdownTo: null, startAt: null, endAt: null, pages: "all", frequency: "session", delaySec: 3, isActive: true, priority: 0, updatedAt: "" };

function DateField({ id, label, value, onChange, quick }: { id: string; label: string; value: string | null; onChange: (v: string | null) => void; quick?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold">{label}</label>
      <div className="flex flex-wrap items-center gap-2">
        <input id={id} type="datetime-local" value={toLocal(value)} onChange={(e) => onChange(e.target.value ? fromLocal(e.target.value) : null)} className="px-input min-h-10 max-w-[14rem] py-1.5 text-sm" />
        {quick && [{ h: 6, t: "+6 jam" }, { h: 24, t: "+1 hari" }, { h: 72, t: "+3 hari" }].map((b) => (
          <button key={b.h} type="button" onClick={() => onChange(new Date(Date.now() + b.h * 3600000).toISOString())} className="px-btn px-btn-cream px-btn-sm">{b.t}</button>
        ))}
        {value && <button type="button" onClick={() => onChange(null)} className="text-xs font-semibold text-ink-2 underline underline-offset-4">Kosongkan</button>}
      </div>
    </div>
  );
}

function Editor({ initial, products, onClose, onSaved }: { initial: AdminPopup; products: FlashProduct[]; onClose: () => void; onSaved: (m: string) => void }) {
  const [p, setP] = useState<AdminPopup>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const now = useNow();
  const set = <K extends keyof AdminPopup>(k: K, v: AdminPopup[K]) => setP((x) => ({ ...x, [k]: v }));
  const product = products.find((x) => x.id === p.productId) ?? null;

  const preview: PopupData = {
    kind: p.kind, title: p.title || (p.kind === "FLASH" ? "FLASH SALE" : "Judul popup"), body: p.body, ctaText: p.ctaText, ctaLink: p.ctaLink || (p.kind === "FLASH" && product ? `/product/${product.id}` : null),
    imageUrl: p.imageUrl, voucherCode: p.voucherCode, tone: p.tone,
    countdownTo: p.countdownTo ?? (p.kind === "FLASH" ? product?.flashSaleEndsAt ?? null : null),
    product: product ? { id: product.id, title: product.title, imageUrl: product.imageUrl, price: product.price, originalPrice: product.originalPrice } : null,
  };

  const submit = () => {
    setError(null);
    const fd = new FormData();
    Object.entries(p).forEach(([k, v]) => { if (v != null && k !== "isActive" && k !== "updatedAt") fd.set(k, String(v)); });
    if (p.isActive) fd.set("isActive", "on");
    start(async () => {
      try {
        const r = await savePopup(fd);
        if (r.ok) onSaved(r.message); else setError(r.message);
      } catch { setError("Gagal menghubungi server. Muat ulang halaman."); }
    });
  };

  return (
    <PixelDialog open onClose={onClose} labelledBy="popup-editor-title" className="w-full max-w-5xl">
      <div className="px-panel flex max-h-[92vh] flex-col">
        <div className="flex items-center justify-between gap-3 bg-gold px-5 py-2.5">
          <h2 id="popup-editor-title" className="font-pixel text-xl">{initial.id ? "Edit popup" : "Popup baru"}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-11 w-11 place-items-center hover:bg-black/10"><PixelIcon name="close" size={14} /></button>
        </div>
        <div className="grid flex-1 gap-6 overflow-y-auto p-5 lg:grid-cols-[1fr_24rem]">
          <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-5" id="popup-form">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Jenis popup</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(Object.keys(KIND_INFO) as AdminPopup["kind"][]).map((k) => (
                  <button key={k} type="button" aria-pressed={p.kind === k} onClick={() => set("kind", k)} className="px-slot flex flex-col items-start gap-1 p-2.5 text-left">
                    <span className="flex items-center gap-1.5 text-sm font-bold"><PixelIcon name={KIND_INFO[k].icon} size={12} /> {KIND_INFO[k].label}</span>
                    <span className="text-[11px] leading-snug text-ink-2">{KIND_INFO[k].hint}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="pp-title" className="mb-1 block text-xs font-semibold">Judul</label>
                <input id="pp-title" value={p.title} maxLength={80} onChange={(e) => set("title", e.target.value)} placeholder={p.kind === "FLASH" ? "FLASH SALE" : p.kind === "VOUCHER" ? "Diskon 20% buat kamu!" : "Admin libur sampai jam 5"} className="px-input" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="pp-body" className="mb-1 block text-xs font-semibold">Isi (opsional)</label>
                <textarea id="pp-body" value={p.body ?? ""} maxLength={600} rows={3} onChange={(e) => set("body", e.target.value)} className="px-input resize-y" />
              </div>

              {p.kind === "FLASH" && (
                <div className="sm:col-span-2">
                  <label htmlFor="pp-prod" className="mb-1 block text-xs font-semibold">Produk</label>
                  <select id="pp-prod" value={p.productId ?? ""} onChange={(e) => set("productId", e.target.value || null)} className="px-input">
                    <option value="">Pilih produk…</option>
                    {products.map((x) => <option key={x.id} value={x.id}>{x.title}{x.flashSaleEndsAt && now != null && new Date(x.flashSaleEndsAt).getTime() > now ? " · flash sale aktif" : ""}</option>)}
                  </select>
                  <p className="mt-1 text-xs text-ink-2">Hitung mundur otomatis memakai waktu flash sale produk ini (atur di Produk Toko), kecuali kamu isi sendiri di bawah.</p>
                </div>
              )}
              {p.kind === "VOUCHER" && (
                <div>
                  <label htmlFor="pp-code" className="mb-1 block text-xs font-semibold">Kode voucher</label>
                  <input id="pp-code" value={p.voucherCode ?? ""} maxLength={30} onChange={(e) => set("voucherCode", e.target.value.toUpperCase())} placeholder="ETER20" className="px-input font-mono uppercase" />
                  <p className="mt-1 text-xs text-ink-2">Pastikan kodenya sudah dibuat di Voucher Promo.</p>
                </div>
              )}
              {p.kind === "NOTICE" && (
                <div>
                  <label htmlFor="pp-tone" className="mb-1 block text-xs font-semibold">Tipe</label>
                  <select id="pp-tone" value={p.tone} onChange={(e) => set("tone", e.target.value)} className="px-input">
                    <option value="info">Info</option><option value="warning">Penting</option><option value="clock">Jadwal</option>
                  </select>
                </div>
              )}
              {p.kind === "IMAGE" && (
                <div className="sm:col-span-2">
                  <label htmlFor="pp-img" className="mb-1 block text-xs font-semibold">URL gambar (rasio 4:5)</label>
                  <input id="pp-img" value={p.imageUrl ?? ""} onChange={(e) => set("imageUrl", e.target.value)} placeholder="https://..." className="px-input" />
                </div>
              )}

              <div>
                <label htmlFor="pp-cta" className="mb-1 block text-xs font-semibold">Teks tombol (opsional)</label>
                <input id="pp-cta" value={p.ctaText ?? ""} maxLength={40} onChange={(e) => set("ctaText", e.target.value)} placeholder={p.kind === "FLASH" ? "Ambil sekarang" : "Lihat promo"} className="px-input" />
              </div>
              <div>
                <label htmlFor="pp-link" className="mb-1 block text-xs font-semibold">Link tombol</label>
                <input id="pp-link" value={p.ctaLink ?? ""} onChange={(e) => set("ctaLink", e.target.value)} placeholder="/shop atau https://..." className="px-input" />
              </div>
            </div>

            <fieldset className="px-flat space-y-4 bg-panel-2 p-4">
              <legend className="sr-only">Jadwal dan aturan tampil</legend>
              <p className="font-pixel text-lg">Jadwal & aturan tampil</p>
              <DateField id="pp-count" label="Hitung mundur sampai (opsional)" value={p.countdownTo} onChange={(v) => set("countdownTo", v)} quick />
              <div className="grid gap-4 sm:grid-cols-2">
                <DateField id="pp-start" label="Mulai tampil" value={p.startAt} onChange={(v) => set("startAt", v)} />
                <DateField id="pp-end" label="Berhenti tampil" value={p.endAt} onChange={(v) => set("endAt", v)} />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="pp-pages" className="mb-1 block text-xs font-semibold">Halaman</label>
                  <select id="pp-pages" value={p.pages} onChange={(e) => set("pages", e.target.value)} className="px-input">{PAGES.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}</select>
                </div>
                <div>
                  <label htmlFor="pp-freq" className="mb-1 block text-xs font-semibold">Frekuensi</label>
                  <select id="pp-freq" value={p.frequency} onChange={(e) => set("frequency", e.target.value)} className="px-input">{FREQ.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}</select>
                </div>
                <div>
                  <label htmlFor="pp-delay" className="mb-1 block text-xs font-semibold">Muncul setelah (detik)</label>
                  <input id="pp-delay" type="number" min={0} max={30} value={p.delaySec} onChange={(e) => set("delaySec", Number(e.target.value))} className="px-input" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={p.isActive} onChange={(e) => set("isActive", e.target.checked)} className="h-5 w-5 accent-[#2D6914]" /> Aktif</label>
                <label className="flex items-center gap-2 text-sm font-semibold">Prioritas <input type="number" min={0} max={100} value={p.priority} onChange={(e) => set("priority", Number(e.target.value))} className="px-input min-h-10 w-20 py-1.5" /></label>
                <span className="text-xs text-ink-2">Pengunjung hanya melihat 1 popup per kunjungan (prioritas tertinggi). Tidak pernah muncul di checkout & halaman pesanan.</span>
              </div>
            </fieldset>
            <div aria-live="polite">{error && <p role="alert" className="bg-redstone-l p-3 text-sm font-semibold text-redstone" style={{ boxShadow: "0 0 0 2px #B8322A" }}>{error}</p>}</div>
          </form>

          <aside aria-label="Pratinjau" className="space-y-3">
            <p className="flex items-center gap-2 font-pixel text-lg"><PixelIcon name="search" size={14} /> Pratinjau langsung</p>
            <div className="bg-[#2E2216]/70 p-4"><PopupCard data={preview} now={now} titleId="preview-title" onClose={() => {}} /></div>
          </aside>
        </div>
        <div className="flex justify-end gap-3 border-t-[3px] border-ink p-4">
          <button type="button" onClick={onClose} className="px-btn px-btn-cream">Batal</button>
          <button type="submit" form="popup-form" disabled={pending} className="px-btn">{pending ? "Menyimpan..." : "Simpan popup"}</button>
        </div>
      </div>
    </PixelDialog>
  );
}

export default function PopupsClient({ popups, products, loadFailed }: { popups: AdminPopup[]; products: FlashProduct[]; loadFailed: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminPopup | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, start] = useTransition();
  const now = useNow(30000);
  const live = useMemo(() => (now == null ? [] : popups.filter((p) => status(p, now).t === "Tayang")), [popups, now]);

  const act = (fn: () => Promise<{ ok: boolean; message: string }>) => start(async () => {
    try { const r = await fn(); setMsg({ ok: r.ok, t: r.message }); if (r.ok) router.refresh(); }
    catch { setMsg({ ok: false, t: "Gagal menghubungi server." }); }
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="px-title px-title-shadow text-3xl md:text-4xl">Popup & Pengumuman</h1>
          <p className="mt-1 max-w-2xl text-ink-2">Flash sale, voucher, pengumuman, atau gambar sendiri. Atur jadwal, halaman, dan frekuensinya. Yang tayang sekarang: <strong className="text-ink">{live.length}</strong>.</p>
        </div>
        <button type="button" onClick={() => setEditing({ ...EMPTY })} className="px-btn"><PixelIcon name="plus" size={14} /> Popup baru</button>
      </div>
      <div aria-live="polite">{msg && <p className={`p-3 text-sm font-semibold ${msg.ok ? "bg-[#E8F5DF] text-grass-d" : "bg-redstone-l text-redstone"}`}>{msg.t}</p>}</div>
      {loadFailed && <p className="bg-redstone-l p-3 text-sm font-semibold text-redstone">Gagal memuat data. Muat ulang halaman.</p>}

      {popups.length === 0 && !loadFailed ? (
        <div className="px-flat flex flex-col items-center gap-3 px-6 py-14 text-center">
          <PixelIcon name="gift" size={40} />
          <p className="font-pixel text-xl">Belum ada popup</p>
          <p className="max-w-md text-sm text-ink-2">Buat flash sale, bagi kode voucher, atau umumkan info penting ke pembeli.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {popups.map((p) => {
            const st = now != null ? status(p, now) : (p.isActive ? { t: "Aktif", c: "bg-[#E8F5DF] text-grass-d" } : { t: "Mati", c: "bg-slot text-ink-2" });
            return (
              <li key={p.id} className="px-panel flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-2"><PixelIcon name={KIND_INFO[p.kind].icon} size={11} /> {KIND_INFO[p.kind].label}</p>
                    <p className="mt-1 truncate font-pixel text-xl">{p.title}</p>
                  </div>
                  <span className={`px-chip shrink-0 font-sans text-[11px] font-bold ${st.c}`}>{st.t}</span>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-ink-2">
                  <dt>Halaman</dt><dd className="font-semibold text-ink">{PAGES.find((o) => o.v === p.pages)?.t}</dd>
                  <dt>Frekuensi</dt><dd className="font-semibold text-ink">{FREQ.find((o) => o.v === p.frequency)?.t}</dd>
                  {p.startAt && <><dt>Mulai</dt><dd className="font-semibold text-ink">{fmt(p.startAt)}</dd></>}
                  {p.endAt && <><dt>Berhenti</dt><dd className="font-semibold text-ink">{fmt(p.endAt)}</dd></>}
                  {p.voucherCode && <><dt>Kode</dt><dd className="font-mono font-bold text-ink">{p.voucherCode}</dd></>}
                </dl>
                <div className="mt-auto flex flex-wrap gap-2">
                  <button type="button" onClick={() => setEditing(p)} className="px-btn px-btn-cream px-btn-sm"><PixelIcon name="scroll" size={12} /> Edit</button>
                  <button type="button" disabled={busy} aria-pressed={p.isActive} onClick={() => act(() => togglePopup(p.id, !p.isActive))} className={`px-btn px-btn-sm ${p.isActive ? "px-btn-gold" : "px-btn-cream"}`}>{p.isActive ? "Matikan" : "Aktifkan"}</button>
                  <button type="button" disabled={busy} onClick={() => { if (confirm(`Hapus popup "${p.title}"?`)) act(() => deletePopup(p.id)); }} className="px-btn px-btn-red px-btn-sm"><PixelIcon name="trash" size={12} /> Hapus</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <Editor initial={editing} products={products} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); setMsg({ ok: true, t: m }); router.refresh(); }} />}
    </div>
  );
}
