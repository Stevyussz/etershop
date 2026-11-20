"use client";

/**
 * Review form on a finished order page. One card per product line.
 * Star picker: stars light up one by one with a sparkle; a reaction label follows the choice.
 */
import { useEffect, useState } from "react";
import { PixelStar } from "@/components/review/Stars";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { achievement } from "@/lib/toastStore";

type Item = { productId: string; title: string; variant: string | null };
type Saved = { productId: string; rating: number; comment: string | null };
const LABELS = ["", "Kurang", "Lumayan", "Bagus", "Keren!", "Mantap banget!"];

function StarPicker({ value, onChange, name }: { value: number; onChange: (v: number) => void; name: string }) {
  const [hover, setHover] = useState(0);
  const [pulse, setPulse] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="radiogroup" aria-label={`Bintang untuk ${name}`} className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} bintang`}
            onMouseEnter={() => setHover(n)} onFocus={() => setHover(n)} onBlur={() => setHover(0)}
            onClick={() => { onChange(n); setPulse((p) => p + 1); }}
            className="relative grid h-12 w-12 place-items-center">
            <span key={`${pulse}-${n}`} className={n <= value && pulse ? "px-star-pop" : ""} style={{ animationDelay: `${(n - 1) * 70}ms` }}>
              <PixelStar size={38} fill={n <= shown ? 1 : 0} empty="#E6DABD" />
            </span>
            {n <= value && pulse > 0 && <span key={`sp-${pulse}-${n}`} aria-hidden="true" className="px-sparkle absolute -right-0.5 -top-0.5 h-2.5 w-2.5 bg-gold-l" style={{ animationDelay: `${(n - 1) * 70 + 120}ms` }} />}
          </button>
        ))}
      </div>
      <span className="min-w-[8rem] font-pixel text-lg text-gold-d" aria-live="polite">{LABELS[shown]}</span>
    </div>
  );
}

function ReviewCard({ code, token, item, saved, onSaved }: { code: string; token: string; item: Item; saved?: Saved; onSaved: (s: Saved) => void }) {
  const [rating, setRating] = useState(saved?.rating ?? 0);
  const [comment, setComment] = useState(saved?.comment ?? "");
  const [editing, setEditing] = useState(!saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!rating) { setError("Pilih bintangnya dulu ya."); return; }
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/shop/orders/${code}/review`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: token, productId: item.productId, rating, comment }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setError(d.error || "Gagal menyimpan ulasan."); return; }
      onSaved({ productId: item.productId, rating, comment: comment.trim() || null });
      setEditing(false);
      if (!d.updated) achievement({ title: "Ulasan terkirim!", detail: "Makasih, ulasanmu bantu pembeli lain", sprite: "chestGold" });
    } catch { setError("Koneksi terputus. Coba lagi."); }
    finally { setBusy(false); }
  };

  return (
    <li className="px-flat bg-panel p-4">
      <p className="font-bold">{item.title}{item.variant && <span className="font-normal text-ink-2"> · {item.variant}</span>}</p>
      {editing ? (
        <div className="mt-3 space-y-3">
          <StarPicker value={rating} onChange={(v) => { setRating(v); setError(null); }} name={item.title} />
          <label htmlFor={`rv-${item.productId}`} className="sr-only">Ceritakan pengalamanmu</label>
          <textarea id={`rv-${item.productId}`} value={comment} maxLength={500} rows={3} onChange={(e) => setComment(e.target.value)} placeholder="Gimana hasilnya? Cepat, rapi, sesuai request?" className="px-input resize-y text-sm" />
          <div aria-live="polite">{error && <p role="alert" className="text-sm font-semibold text-redstone">{error}</p>}</div>
          <button type="button" onClick={submit} disabled={busy} className="px-btn px-btn-gold px-btn-sm">{busy ? "Mengirim..." : saved ? "Simpan perubahan" : "Kirim ulasan"}</button>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => <PixelStar key={n} size={22} fill={n <= rating ? 1 : 0} />)}</span>
          <span className="flex items-center gap-1 text-sm font-semibold text-grass-d"><PixelIcon name="check" size={12} /> Ulasan terkirim</span>
          <button type="button" onClick={() => setEditing(true)} className="text-xs font-semibold text-ink-2 underline underline-offset-4">Ubah</button>
          {comment && <p className="w-full whitespace-pre-line text-sm text-ink-2">“{comment}”</p>}
        </div>
      )}
    </li>
  );
}

export function OrderReviews({ code, token, items }: { code: string; token: string; items: Item[] }) {
  const [saved, setSaved] = useState<Saved[] | null>(() => (token === "preview" ? [] : null));
  useEffect(() => {
    if (token === "preview") return;
    fetch(`/api/shop/orders/${code}/review?t=${token}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { reviews: [] }))
      .then((d) => setSaved(d.reviews ?? []))
      .catch(() => setSaved([]));
  }, [code, token]);
  const done = saved?.length ?? 0;
  return (
    <section className="px-panel overflow-hidden" aria-labelledby="rv-title">
      <div className="flex items-center gap-4 bg-gold-l p-5" style={{ boxShadow: "inset 0 -3px 0 #2E2216" }}>
        <Sprite name="chestGold" size={56} />
        <div>
          <h2 id="rv-title" className="font-pixel text-2xl">Kasih ulasan, yuk!</h2>
          <p className="text-sm text-ink-2">Ulasanmu tampil di halaman produk dengan badge <strong>Pembeli terverifikasi</strong>. {items.length > 1 && `(${done}/${items.length})`}</p>
        </div>
      </div>
      {saved === null ? <p className="p-5 text-sm text-ink-2">Memuat...</p> : (
        <ul className="space-y-3 p-5">
          {items.map((it) => (
            <ReviewCard key={it.productId || it.title} code={code} token={token} item={it} saved={saved.find((s) => s.productId === it.productId)}
              onSaved={(s) => setSaved((prev) => [...(prev ?? []).filter((x) => x.productId !== s.productId), s])} />
          ))}
        </ul>
      )}
    </section>
  );
}
