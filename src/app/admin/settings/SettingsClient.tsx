"use client";

import { useState, useRef, useTransition } from "react";
import {
  Settings, Bell, Save, Moon, Zap, Clock, Info, ToggleRight,
  Image as ImageIcon, Link as LinkIcon, Plus, Trash2, GripVertical,
  CheckCircle2, AlertCircle, Monitor, Sparkles, Tag, Eye, EyeOff,
  ChevronUp, ChevronDown, ExternalLink, Megaphone,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ── Types ──────────────────────────────────────────────
interface BannerItem {
  id: string;
  image: string;
  label: string;
  title: string;
  subtitle: string;
  link: string;
  gradient: string;
}

const GRADIENT_OPTIONS = [
  { label: "Biru — Indigo", value: " " },
  { label: "Merah — Mawar", value: " " },
  { label: "Oranye — Kuning", value: " " },
  { label: "Ungu — Violet", value: " " },
  { label: "Tosca — Hijau", value: " " },
  { label: "Hitam — Abu", value: " " },
];

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

// ── Toast ──────────────────────────────────────────────
function SaveToast({ type, msg }: { type: "success" | "error"; msg: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 50, scale: 0.9 }}
      className={`fixed bottom-6 right-6 z-[200] flex items-center gap-3 px-5 py-4 rounded-2xl border text-sm font-bold ${
        type === "success"
          ? "bg-[#E8F5DF] border-grass text-grass-d"
          : "bg-redstone-l border-redstone text-redstone"
      } `}
    >
      {type === "success" ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
      {msg}
    </motion.div>
  );
}

// ── Section Wrapper ────────────────────────────────────
function Section({
  icon: Icon,
  iconColor,
  iconBg,
  title,
  subtitle,
  badge,
  children,
}: {
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  title: string;
  subtitle: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-panel px-flat rounded-3xl p-6 md:p-8 ">
      <div className="flex items-center gap-3 mb-6 pb-5 border-b border-ink/20">
        <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold text-ink">{title}</h2>
          <p className="text-xs text-ink-2 mt-0.5">{subtitle}</p>
        </div>
        {badge}
      </div>
      {children}
    </section>
  );
}

// ── Input Component ────────────────────────────────────
function FieldInput({
  label, name, type = "text", placeholder, value, onChange, hint,
}: {
  label: string; name?: string; type?: string; placeholder?: string;
  value: string; onChange: (v: string) => void; hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-bold text-ink-2 uppercase tracking-widest">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-cream border border-ink/20 rounded-xl h-10 px-4 text-ink text-sm focus:outline-none focus:border-grass-d focus:ring-2 focus:ring-gold/50 transition-all placeholder:text-ink-3"
      />
      {hint && <p className="text-[10px] text-ink-2">{hint}</p>}
    </div>
  );
}

// ── Banner Card Editor ─────────────────────────────────
function BannerCard({
  item, index, total,
  onChange, onRemove, onMoveUp, onMoveDown,
}: {
  item: BannerItem; index: number; total: number;
  onChange: (updated: BannerItem) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const u = (key: keyof BannerItem, val: string) => onChange({ ...item, [key]: val });

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className="bg-cream border border-ink/20 rounded-2xl overflow-hidden"
    >
      {/* Card Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-ink/20">
        <GripVertical className="w-4 h-4 text-ink-2 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-gold-d">Banner {index + 1}</span>
            {item.label && (
              <span className="text-[10px] font-bold text-ink-2 bg-panel-2 px-2 py-0.5 rounded-full border border-ink/20">
                {item.label}
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-ink truncate mt-0.5">{item.title || "Tanpa judul"}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onMoveUp} disabled={index === 0} className="w-7 h-7 rounded-lg hover:bg-slot flex items-center justify-center text-ink-2 hover:text-ink disabled:opacity-30 transition-all">
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button onClick={onMoveDown} disabled={index === total - 1} className="w-7 h-7 rounded-lg hover:bg-slot flex items-center justify-center text-ink-2 hover:text-ink disabled:opacity-30 transition-all">
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => setCollapsed(!collapsed)} className="w-7 h-7 rounded-lg hover:bg-slot flex items-center justify-center text-ink-2 hover:text-ink transition-all">
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button onClick={onRemove} className="w-7 h-7 rounded-lg hover:bg-redstone-l flex items-center justify-center text-ink-2 hover:text-redstone transition-all">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Card Body */}
      {!collapsed && (
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldInput label="URL Gambar" value={item.image} onChange={v => u("image", v)}
            placeholder="https://example.com/banner.jpg"
            hint="Link gambar langsung (CDN, Imgur, dll)" />
          <FieldInput label="Link Tujuan (Opsional)" value={item.link} onChange={v => u("link", v)}
            placeholder="https://etershop.com/topup/mobile-legends"
            hint="Halaman yang dibuka saat banner diklik" />
          <FieldInput label="Badge Label" value={item.label} onChange={v => u("label", v)}
            placeholder="Hot Promo / Flash Sale" />
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-ink-2 uppercase tracking-widest">Warna Gradien</label>
            <select
              value={item.gradient}
              onChange={e => u("gradient", e.target.value)}
              className="w-full bg-cream border border-ink/20 rounded-xl h-10 px-4 text-ink text-sm focus:outline-none focus:border-grass-d transition-all"
            >
              {GRADIENT_OPTIONS.map(g => (
                <option key={g.value} value={g.value}>{g.label}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <FieldInput label="Judul Banner" value={item.title} onChange={v => u("title", v)}
              placeholder="Mobile Legends Diamond" />
          </div>
          <div className="md:col-span-2">
            <FieldInput label="Subtitel / Deskripsi" value={item.subtitle} onChange={v => u("subtitle", v)}
              placeholder="Diamond terlengkap, proses kilat 1 detik!" />
          </div>
        </div>
      )}

      {/* Preview strip */}
      {item.image && !collapsed && (
        <div className="mx-4 mb-4 rounded-xl overflow-hidden h-20 relative border border-ink/20">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${item.image})`, filter: "brightness(0.4)" }}
          />
          <div className={`absolute inset-0 ${item.gradient} opacity-60`} />
          <div className="relative z-10 p-3 h-full flex flex-col justify-end">
            {item.label && <span className="text-[9px] font-bold text-ink-2 uppercase tracking-widest">{item.label}</span>}
            <span className="text-ink font-black text-sm leading-tight">{item.title || "Preview Judul"}</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ── Promo Text Editor ──────────────────────────────────
function PromoTextEditor({
  texts, onChange,
}: { texts: string[]; onChange: (t: string[]) => void }) {
  const add = () => onChange([...texts, ""]);
  const remove = (i: number) => onChange(texts.filter((_, idx) => idx !== i));
  const update = (i: number, v: string) => {
    const copy = [...texts];
    copy[i] = v;
    onChange(copy);
  };

  return (
    <div className="space-y-2.5">
      <AnimatePresence>
        {texts.map((t, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-2"
          >
            <span className="text-xs text-ink-2 w-5 text-right shrink-0">{i + 1}.</span>
            <input
              type="text"
              value={t}
              onChange={e => update(i, e.target.value)}
              placeholder="Contoh: Diskon 50% untuk semua produk!"
              className="flex-1 bg-cream border border-ink/20 rounded-xl h-10 px-4 text-ink text-sm focus:outline-none focus:border-grass-d transition-all placeholder:text-ink-3"
            />
            <button
              type="button"
              onClick={() => remove(i)}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-redstone-l text-ink-2 hover:text-redstone transition-all border border-transparent hover:border-redstone"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
      <button
        type="button"
        onClick={add}
        className="flex items-center gap-2 text-xs font-bold text-gold-d hover:text-ink border border-dashed border-gold-d hover:border-gold-d rounded-xl px-4 py-2.5 transition-all w-full justify-center hover:bg-gold-l"
      >
        <Plus className="w-3.5 h-3.5" /> Tambah Teks Promo
      </button>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────
export default function SettingsClient({
  settings,
  action,
}: {
  settings: any;
  action: (formData: FormData) => Promise<{ ok: boolean; message?: string }>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  // Popup state
  const [popupImageUrl, setPopupImageUrl] = useState(settings?.popupImageUrl ?? "");
  const [popupLink, setPopupLink] = useState(settings?.popupLink ?? "");
  const [popupActive, setPopupActive] = useState(settings?.popupActive ?? false);

  // Banner items state
  const parsedBanners: BannerItem[] = (() => {
    try { return JSON.parse(settings?.bannerItemsJson || "[]"); } catch { return []; }
  })();
  const [banners, setBanners] = useState<BannerItem[]>(parsedBanners);

  // Promo bar texts state
  const parsedPromos: string[] = (() => {
    try { return JSON.parse(settings?.promoBarTextsJson || "[]"); } catch { return []; }
  })();
  const [promoTexts, setPromoTexts] = useState<string[]>(parsedPromos);
  const [promoTone, setPromoTone] = useState<string>(settings?.promoBarTone ?? "promo");
  const [promoLink, setPromoLink] = useState<string>(settings?.promoBarLink ?? "");
  const [promoEnds, setPromoEnds] = useState<string>(settings?.promoBarEndsAt ? new Date(settings.promoBarEndsAt).toISOString() : "");
  const localDT = (v: string) => {
    if (!v) return "";
    const d = new Date(v);
    const p2 = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
  };

  // Other toggles
  const [ramadhanMode, setRamadhanMode] = useState(settings?.ramadhanMode ?? false);
  const [showLiveSales, setShowLiveSales] = useState(settings?.showLiveSales ?? false);

  // Countdown
  const countdownFormatted = settings?.countdownEnd
    ? new Date(settings.countdownEnd.getTime?.() - new Date().getTimezoneOffset() * 60000)
        ?.toISOString()?.slice(0, 16) ?? ""
    : "";
  const [countdownEnd, setCountdownEnd] = useState(countdownFormatted);

  const addBanner = () => {
    setBanners(prev => [
      ...prev,
      {
        id: uid(),
        image: "",
        label: "Promo Baru",
        title: "",
        subtitle: "",
        link: "",
        gradient: GRADIENT_OPTIONS[0].value,
      },
    ]);
  };

  const moveBanner = (from: number, to: number) => {
    setBanners(prev => {
      const copy = [...prev];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(formRef.current!);
    // Inject JSON data for banners & promo texts
    formData.set("bannerItemsJson", JSON.stringify(banners));
    formData.set("promoBarTextsJson", JSON.stringify(promoTexts.filter(Boolean)));
    // Inject checkboxes manually (since they only appear in FormData when "on")
    if (popupActive) formData.set("popupActive", "on"); else formData.delete("popupActive");
    if (ramadhanMode) formData.set("ramadhanMode", "on"); else formData.delete("ramadhanMode");
    if (showLiveSales) formData.set("showLiveSales", "on"); else formData.delete("showLiveSales");

    startTransition(async () => {
      try {
        const res = await action(formData);
        if (res.ok) setToast({ type: "success", msg: "Pengaturan berhasil disimpan." });
        else setToast({ type: "error", msg: res.message ?? "Gagal menyimpan. Coba lagi." });
      } catch {
        setToast({ type: "error", msg: "Gagal menghubungi server. Kalau halaman ini lama terbuka, sesi admin mungkin berakhir: muat ulang lalu login lagi." });
      } finally {
        setTimeout(() => setToast(null), 3500);
      }
    });
  };

  return (
    <div className="max-w-5xl">
      {/* ── Page Header ── */}
      <div className="flex items-center gap-4 mb-8">
        <div className="h-12 w-12 rounded-2xl bg-gold-l border border-gold-d flex items-center justify-center ">
          <Settings className="h-6 w-6 text-gold-d" />
        </div>
        <div>
          <h1 className="px-title px-title-shadow text-3xl md:text-4xl text-ink">Pengaturan Situs</h1>
          <p className="text-ink-2 text-sm mt-0.5">Kelola banner, popup, promo bar, dan fitur storefront.</p>
        </div>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
        {/* ── Hidden JSON fields ── */}
        <input type="hidden" name="bannerItemsJson" value={JSON.stringify(banners)} readOnly />
        <input type="hidden" name="promoBarTextsJson" value={JSON.stringify(promoTexts.filter(Boolean))} readOnly />
        <input type="hidden" name="promoBarTone" value={promoTone} readOnly />
        <input type="hidden" name="promoBarLink" value={promoLink} readOnly />
        <input type="hidden" name="promoBarEndsAt" value={promoEnds} readOnly />

        {/* ── SECTION 1: Hero Banner Slider ── */}
        <Section
          icon={Monitor}
          iconColor="text-gold-d"
          iconBg="bg-gold-l"
          title="Banner Hero (Slider)"
          subtitle="Banner gambar besar yang tampil di halaman katalog Top Up. Bisa ditambah, diedit, dan diurutkan bebas."
          badge={
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gold-l border border-gold-d text-gold-d text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              {banners.length} banner
            </div>
          }
        >
          <AnimatePresence>
            {banners.map((banner, idx) => (
              <div key={banner.id} className="mb-3">
                <BannerCard
                  item={banner}
                  index={idx}
                  total={banners.length}
                  onChange={updated => setBanners(prev => prev.map(b => b.id === updated.id ? updated : b))}
                  onRemove={() => setBanners(prev => prev.filter(b => b.id !== banner.id))}
                  onMoveUp={() => moveBanner(idx, idx - 1)}
                  onMoveDown={() => moveBanner(idx, idx + 1)}
                />
              </div>
            ))}
          </AnimatePresence>

          {banners.length === 0 && (
            <div className="text-center py-10 border border-dashed border-ink/20 rounded-2xl text-ink-2 text-sm mb-4">
              <Monitor className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-bold">Belum ada banner</p>
              <p className="text-xs mt-1">Klik "Tambah Banner" untuk memulai</p>
            </div>
          )}

          <button
            type="button"
            onClick={addBanner}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-dashed border-gold-d text-gold-d hover:text-ink hover:border-gold-d hover:bg-gold-l text-sm font-bold transition-all"
          >
            <Plus className="w-4 h-4" /> Tambah Banner Baru
          </button>

          <p className="text-[11px] text-ink-2 mt-3 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" />
            Banner hanya tampil jika URL gambar diisi. Banner tanpa gambar akan otomatis disembunyikan.
          </p>
        </Section>

        {/* ── SECTION 2: Popup Promo ── */}
        <Section
          icon={Zap}
          iconColor="text-gold-d"
          iconBg="bg-gold-l"
          title="Popup Promo"
          subtitle="Popup gambar lama (dipakai hanya jika belum ada popup di menu Popup & Pengumuman). Untuk flash sale, voucher, dan pengumuman bertemplate, buka menu Popup & Pengumuman."
          badge={
            <div
              onClick={() => setPopupActive(!popupActive)}
              className={`cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                popupActive
                  ? "bg-[#E8F5DF] border-grass text-grass-d"
                  : "bg-panel-2 border-ink/20 text-ink-2 hover:border-ink/20"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${popupActive ? "bg-grass-d animate-pulse" : "bg-slot"}`} />
              {popupActive ? "Aktif" : "Nonaktif"} — klik untuk toggle
            </div>
          }
        >
          <div className="grid gap-5 md:grid-cols-2">
            <FieldInput
              label="URL Gambar Popup"
              name="popupImageUrl"
              type="url"
              placeholder="https://example.com/promo.jpg"
              value={popupImageUrl}
              onChange={setPopupImageUrl}
              hint="Gunakan link gambar langsung (CDN, Discord, Imgur). Aspek rasio 4:5 direkomendasikan."
            />
            <FieldInput
              label="Link Tujuan Popup"
              name="popupLink"
              type="url"
              placeholder="https://wa.me/6281234567890"
              value={popupLink}
              onChange={setPopupLink}
              hint="Halaman yang dibuka saat gambar popup diklik. Kosongkan jika tidak ada link."
            />
          </div>

          {/* Preview area */}
          {popupImageUrl && (
            <div className="mt-4 bg-cream rounded-2xl p-4 border border-ink/20">
              <p className="text-[10px] font-bold text-ink-2 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" /> Preview Popup
              </p>
              <div className="max-w-[200px] mx-auto">
                <div className="aspect-[4/5] rounded-xl overflow-hidden border border-ink/20 relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={popupImageUrl} alt="Popup Preview" className="w-full h-full object-cover" onError={e => (e.currentTarget.style.opacity = "0.2")} />
                  <div className="absolute inset-0 from-black/60 to-transparent" />
                  {popupLink && (
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 text-[9px] font-bold text-ink bg-gold-l px-2.5 py-1 rounded-full">
                      <ExternalLink className="w-2.5 h-2.5" /> Klik untuk membuka
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </Section>

        {/* ── SECTION 3: Promo Bar ── */}
        <Section
          icon={Megaphone}
          iconColor="text-gold-d"
          iconBg="bg-gold-l"
          title="Teks Promo Bar"
          subtitle="Teks yang bergantian tampil di strip promo bagian atas halaman. Jika kosong, akan menggunakan teks default."
        >
          <PromoTextEditor texts={promoTexts} onChange={setPromoTexts} />
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pb-tone" className="mb-1 block text-xs font-semibold">Tipe & warna</label>
              <select id="pb-tone" value={promoTone} onChange={(e) => setPromoTone(e.target.value)} className="px-input">
                <option value="promo">Promo (emas)</option>
                <option value="info">Info (teal)</option>
                <option value="warning">Penting (merah)</option>
              </select>
            </div>
            <div>
              <label htmlFor="pb-link" className="mb-1 block text-xs font-semibold">Link (opsional)</label>
              <input id="pb-link" value={promoLink} onChange={(e) => setPromoLink(e.target.value)} placeholder="/shop atau https://..." className="px-input" />
            </div>
            <div>
              <label htmlFor="pb-ends" className="mb-1 block text-xs font-semibold">Hitung mundur sampai (opsional)</label>
              <input id="pb-ends" type="datetime-local" value={localDT(promoEnds)} onChange={(e) => setPromoEnds(e.target.value ? new Date(e.target.value).toISOString() : "")} className="px-input" />
            </div>
          </div>
          <p className="text-[11px] text-ink-2 mt-3 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" />
            Teks berganti setiap 4 detik. Kosongkan semua untuk menggunakan teks default bawaan sistem.
          </p>
        </Section>

        {/* ── SECTION 4: Flash Sale ── */}
        <Section
          icon={Clock}
          iconColor="text-redstone"
          iconBg="bg-redstone-l"
          title="Flash Sale Countdown"
          subtitle="Timer hitung mundur yang tampil di storefront. Produk dengan Flash Sale Price akan aktif hingga waktu ini."
        >
          <div className="max-w-sm space-y-2">
            <label className="text-xs font-bold text-ink-2 uppercase tracking-widest">Waktu Selesai Flash Sale</label>
            <input
              type="datetime-local"
              name="countdownEnd"
              value={countdownEnd}
              onChange={e => setCountdownEnd(e.target.value)}
              className="w-full bg-cream border border-ink/20 rounded-xl h-10 px-4 text-ink text-sm focus:outline-none focus:border-grass-d focus:ring-2 focus:ring-gold/50 transition-all"
            />
            <p className="text-[11px] text-ink-2">
              Kosongkan untuk menyembunyikan timer. Timer otomatis menghilang saat waktu habis.
            </p>
          </div>
        </Section>

        {/* ── SECTION 5: Feature Toggles ── */}
        <Section
          icon={ToggleRight}
          iconColor="text-gold-d"
          iconBg="bg-gold-l"
          title="Fitur & Tampilan"
          subtitle="Aktifkan atau nonaktifkan fitur storefront secara real-time."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                id: "popupActive", label: "Popup Aktif", desc: "Tampilkan banner promo popup",
                icon: Zap, color: "emerald",
                checked: popupActive, onChange: () => setPopupActive(!popupActive),
              },
              {
                id: "ramadhanMode", label: "Ramadhan Mode", desc: "Dekorasi islami di PromoBar",
                icon: Moon, color: "emerald",
                checked: ramadhanMode, onChange: () => setRamadhanMode(!ramadhanMode),
              },
              {
                id: "showLiveSales", label: "Live Sales Toast", desc: "Notifikasi pembelian simulasi",
                icon: Bell, color: "violet",
                checked: showLiveSales, onChange: () => setShowLiveSales(!showLiveSales),
              },
            ].map(({ id, label, desc, icon: Icon, color, checked, onChange }) => (
              <label
                key={id}
                className={`flex items-center gap-4 p-4 bg-cream border rounded-2xl cursor-pointer transition-all ${
 checked
 ? `border-${color}-500/30 bg-${color}-500/5`
 : "border-ink/20 hover:border-ink/20"
 }`}
                onClick={onChange}
              >
                <div className={`w-10 h-6 rounded-full relative flex-shrink-0 transition-colors ${checked ? "bg-gold" : "bg-panel-2"}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${checked ? "left-5" : "left-1"}`} />
                </div>
                <div>
                  <span className="text-sm font-bold text-ink flex items-center gap-1.5 mb-0.5">
                    <Icon className={`h-3.5 w-3.5 text-${color === "emerald" ? "emerald" : "violet"}-400`} />
                    {label}
                  </span>
                  <span className="text-[11px] text-ink-2">{desc}</span>
                </div>
              </label>
            ))}
          </div>
        </Section>

        {/* ── Info box ── */}
        <div className="bg-gold-l border border-gold-d rounded-2xl p-4 flex gap-3">
          <Info className="h-4 w-4 text-gold-d shrink-0 mt-0.5" />
          <p className="text-ink-2 text-xs leading-relaxed">
            <strong className="text-ink">Tips:</strong> Popup tampil sekali per sesi browser. Banner hero mendukung image eksternal dari URL apapun. Live Sales Toast adalah data simulasi untuk meningkatkan konversi, bukan data transaksi riil.
          </p>
        </div>

        {/* ── Save Button ── */}
        <div className="flex justify-end pt-2 pb-4">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 h-12 px-8 rounded-2xl bg-gold text-ink font-bold hover:-translate-y-0.5 transition-all active:scale-95 text-sm disabled:opacity-60 disabled:pointer-events-none"
          >
            {isPending ? (
              <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <Save className="h-5 w-5" />
            )}
            {isPending ? "Menyimpan..." : "Simpan Semua Perubahan"}
          </button>
        </div>
      </form>

      {/* ── Toast ── */}
      <AnimatePresence>
        {toast && <SaveToast type={toast.type} msg={toast.msg} />}
      </AnimatePresence>
    </div>
  );
}
