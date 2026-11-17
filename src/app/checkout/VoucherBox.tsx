"use client";

/**
 * Shop voucher input with game-like feedback:
 * wrong code -> the field shakes; valid code -> chest bursts open, pixel coins fly, "-Rp X" slams in.
 * The discount shown here is only a preview; the server re-validates it when the order is created.
 */
import { useEffect, useRef, useState } from "react";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { achievement } from "@/lib/toastStore";
import { formatRupiah } from "@/lib/utils";
import { track } from "@/lib/track";

export type AppliedVoucher = { code: string; discount: number };

const COINS = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + (i % 2 ? 0.2 : 0);
  const r = 70 + (i % 4) * 22;
  return { dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r * 0.7 - 30), delay: (i % 5) * 35 };
});

/** Number that counts from `from` to `to` in pixel-ish steps. */
export function CountTo({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current, to = value;
    prev.current = value;
    if (from === to) return;
    const steps = 14;
    let i = 0;
    const t = setInterval(() => {
      i++;
      setShown(Math.round(from + ((to - from) * i) / steps));
      if (i >= steps) clearInterval(t);
    }, 45);
    return () => clearInterval(t);
  }, [value]);
  return <>{formatRupiah(shown)}</>;
}

export function VoucherBox({ items, disabled, disabledHint, applied, onApplied }: {
  items: unknown[];
  disabled?: boolean;
  disabledHint?: string;
  applied: AppliedVoucher | null;
  onApplied: (v: AppliedVoucher | null) => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [burst, setBurst] = useState(0);

  const apply = async () => {
    const c = code.trim();
    if (!c || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/shop/voucher", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: c, items }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setError(d.error || "Voucher tidak bisa dipakai."); setShake((n) => n + 1); return; }
      onApplied({ code: d.code, discount: d.discount });
      setBurst((n) => n + 1);
      track("voucher_apply", { value: d.discount });
      achievement({ title: "Voucher aktif!", detail: `${d.code} · hemat ${formatRupiah(d.discount)}`, sprite: "chestGold" });
    } catch {
      setError("Gagal mengecek voucher. Periksa koneksi lalu coba lagi.");
      setShake((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  if (disabled) {
    return <p className="flex gap-2 text-xs text-ink-2"><PixelIcon name="tag" size={12} className="mt-0.5 shrink-0" /> {disabledHint}</p>;
  }

  if (applied) {
    return (
      <div className="relative">
        {/* loot burst */}
        <div key={burst} aria-hidden="true" className="pointer-events-none absolute left-10 top-1/2 z-20">
          <div className="px-burst-chest absolute -left-8 -top-12"><Sprite name="chestOpen" size={64} /></div>
          {COINS.map((c, i) => (
            <span key={i} className="px-coin absolute" style={{ ["--dx" as string]: `${c.dx}px`, ["--dy" as string]: `${c.dy}px`, animationDelay: `${c.delay}ms` }}>
              <Sprite name="gold" size={22} />
            </span>
          ))}
        </div>
        <div className="flex items-stretch bg-[#E8F5DF]" style={{ boxShadow: "0 0 0 3px #2D6914" }}>
          <div className="flex flex-1 items-center gap-3 border-r-[3px] border-dashed border-grass-d px-3 py-2.5">
            <Sprite name="chestGold" size={30} />
            <div className="min-w-0">
              <p className="font-mono text-base font-bold tracking-wider text-grass-d">{applied.code}</p>
              <p className="text-xs font-semibold text-ink-2">Voucher aktif</p>
            </div>
            <span key={`slam-${burst}`} className="px-slam ml-auto bg-grass-d px-2.5 py-1 font-sans text-sm font-extrabold tabular text-white" style={{ boxShadow: "0 0 0 2px #2E2216" }}>
              -{formatRupiah(applied.discount)}
            </span>
          </div>
          <button type="button" onClick={() => { onApplied(null); setCode(""); }} aria-label={`Hapus voucher ${applied.code}`} className="grid w-12 place-items-center text-ink-2 hover:bg-black/5 hover:text-redstone">
            <PixelIcon name="close" size={12} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor="co-voucher" className="flex items-center gap-1.5 text-sm font-semibold"><PixelIcon name="tag" size={12} /> Punya kode voucher?</label>
      <div key={shake} className={`flex gap-2 ${shake ? "px-shake" : ""}`}>
        <input id="co-voucher" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(null); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} placeholder="Contoh: ETER20" autoComplete="off" spellCheck={false}
          aria-invalid={!!error || undefined} aria-describedby={error ? "co-voucher-err" : undefined}
          className="px-input min-h-11 flex-1 py-2 font-mono uppercase tracking-wider placeholder:font-sans placeholder:normal-case placeholder:tracking-normal" />
        <button type="button" onClick={apply} disabled={busy || !code.trim()} className="px-btn px-btn-gold px-btn-sm shrink-0">{busy ? "Cek..." : "Pakai"}</button>
      </div>
      <div aria-live="polite">{error && <p id="co-voucher-err" className="flex gap-1.5 text-xs font-semibold text-redstone"><PixelIcon name="alert" size={12} className="mt-0.5 shrink-0" /> {error}</p>}</div>
    </div>
  );
}
