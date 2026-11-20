"use client";

import { useEffect, useId, useState } from "react";
import { track } from "@/lib/track";
import { useRouter } from "next/navigation";
import { PixelDialog } from "@/components/pixel/PixelDialog";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { saveOrderHistory } from "@/lib/orderHistory";

const PROFILE_KEY = "etershop-buyer";

/**
 * "Tanya dulu sebelum beli": sends a question to the admin without buying.
 * Creates a private chat page (/pesanan/CODE) that the admin answers from the panel or Telegram.
 */
export function AskDialog({
  open, onClose, productId, variantIndex, subject,
}: {
  open: boolean;
  onClose: () => void;
  productId?: string;
  variantIndex?: number | null;
  subject: string;
}) {
  const router = useRouter();
  const uid = useId();
  const [name, setName] = useState("");
  const [wa, setWa] = useState("");
  const [email, setEmail] = useState("");
  const [question, setQuestion] = useState("");
  const [honey, setHoney] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    track("ask_open", { productId: productId || undefined });
    try {
      const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
      if (p) { setName((n) => n || p.name || ""); setWa((w) => w || p.wa || ""); setEmail((e) => e || p.email || ""); }
    } catch {}
  }, [open, productId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/shop/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, variantIndex: variantIndex ?? null, name, whatsapp: wa, email, question, website: honey }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setError(d.error || "Gagal mengirim pertanyaan."); return; }
      try {
        const prev = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
        localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...prev, name, wa, ...(email ? { email } : {}) }));
      } catch {}
      saveOrderHistory({ code: d.code, token: d.token, label: `Pertanyaan: ${subject}`, status: "PERTANYAAN" });
      router.push(`/pesanan/${d.code}?t=${d.token}`);
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const titleId = `${uid}-title`;
  return (
    <PixelDialog open={open} onClose={onClose} labelledBy={titleId} className="w-full max-w-lg">
      <form onSubmit={submit} className="px-panel max-h-[92vh] space-y-4 overflow-y-auto p-5 md:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="font-pixel text-2xl">Tanya dulu</h2>
            <p className="mt-1 text-sm text-ink-2">Soal: <span className="font-semibold text-ink">{subject}</span></p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-10 w-10 shrink-0 place-items-center"><PixelIcon name="close" size={14} /></button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-name`} className="mb-1 block text-sm font-semibold">Nama</label>
            <input id={`${uid}-name`} required minLength={2} maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="px-input" />
          </div>
          <div>
            <label htmlFor={`${uid}-wa`} className="mb-1 block text-sm font-semibold">Nomor WhatsApp</label>
            <input id={`${uid}-wa`} required inputMode="tel" autoComplete="tel" placeholder="081234567890" value={wa} onChange={(e) => setWa(e.target.value)} aria-describedby={`${uid}-wa-hint`} className="px-input" />
            <p id={`${uid}-wa-hint`} className="mt-1 text-xs text-ink-2">Hanya dipakai admin kalau perlu menghubungimu.</p>
          </div>
        </div>
        <div>
          <label htmlFor={`${uid}-mail`} className="mb-1 block text-sm font-semibold">Email <span className="font-normal text-ink-2">(opsional, untuk kabar balasan admin)</span></label>
          <input id={`${uid}-mail`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kamu@gmail.com" className="px-input" />
        </div>
        <div>
          <label htmlFor={`${uid}-q`} className="mb-1 block text-sm font-semibold">Pertanyaan</label>
          <textarea id={`${uid}-q`} required minLength={5} maxLength={1000} rows={4} value={question} onChange={(e) => setQuestion(e.target.value)}
            placeholder="Contoh: bisa custom warna? berapa lama pengerjaannya?" className="px-input resize-y" />
        </div>
        {/* Honeypot for bots: hidden from people and assistive tech */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>Website<input tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} name="website" /></label>
        </div>

        <div aria-live="polite">{error && <p role="alert" className="bg-redstone-l p-3 text-sm font-semibold text-redstone" style={{ boxShadow: "0 0 0 2px #B8322A" }}>{error}</p>}</div>

        <p className="flex gap-2 text-xs text-ink-2"><PixelIcon name="info" size={12} className="mt-0.5 shrink-0" /> Kamu akan dibawa ke halaman chat pribadi. Linknya tersimpan di perangkat ini dan bisa dibuka lagi dari Lacak Pesanan.</p>
        <button type="submit" disabled={busy} className="px-btn w-full">{busy ? "Mengirim..." : <><PixelIcon name="chat" size={14} /> Kirim pertanyaan</>}</button>
      </form>
    </PixelDialog>
  );
}

/** Button + dialog, for server-rendered pages. */
export function AskButton({ subject, productId, variantIndex, className = "px-btn px-btn-cream px-btn-sm", label = "Tanya dulu" }: {
  subject: string; productId?: string; variantIndex?: number | null; className?: string; label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}><PixelIcon name="chat" size={14} /> {label}</button>
      <AskDialog open={open} onClose={() => setOpen(false)} subject={subject} productId={productId} variantIndex={variantIndex} />
    </>
  );
}
