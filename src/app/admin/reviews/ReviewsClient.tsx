"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Stars } from "@/components/review/Stars";
import { setReviewHidden, deleteReview } from "./actions";

export type AdminReview = { id: string; productId: string; productTitle: string; variant: string | null; name: string; rating: number; comment: string | null; isHidden: boolean; createdAt: string; orderCode: string };

export default function ReviewsClient({ reviews, loadFailed }: { reviews: AdminReview[]; loadFailed: boolean }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "shown" | "hidden" | "low">("all");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, start] = useTransition();
  const list = useMemo(() => reviews.filter((r) => filter === "all" || (filter === "shown" && !r.isHidden) || (filter === "hidden" && r.isHidden) || (filter === "low" && r.rating <= 3)), [reviews, filter]);
  const visible = reviews.filter((r) => !r.isHidden);
  const avg = visible.length ? visible.reduce((n, r) => n + r.rating, 0) / visible.length : 0;
  const act = (fn: () => Promise<{ ok: boolean; message: string }>) => start(async () => {
    try { const r = await fn(); setMsg({ ok: r.ok, t: r.message }); if (r.ok) router.refresh(); }
    catch { setMsg({ ok: false, t: "Gagal menghubungi server." }); }
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="px-title px-title-shadow text-3xl md:text-4xl">Ulasan</h1>
        <p className="mt-1 max-w-2xl text-ink-2">Ulasan hanya bisa ditulis pembeli asli dari halaman pesanan yang sudah selesai. Sembunyikan yang tidak pantas; jangan sembunyikan kritik yang jujur, karena itu yang membuat ulasan dipercaya.</p>
      </div>
      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {[{ l: "Total ulasan", v: String(reviews.length) }, { l: "Rata-rata (tampil)", v: avg ? avg.toFixed(1).replace(".", ",") : "-" }, { l: "Bintang ≤ 3", v: String(reviews.filter((r) => r.rating <= 3).length) }, { l: "Disembunyikan", v: String(reviews.filter((r) => r.isHidden).length) }].map((s) => (
          <div key={s.l} className="px-panel p-4"><p className="text-sm text-ink-2">{s.l}</p><p className="mt-1 font-sans text-2xl font-extrabold tabular">{s.v}</p></div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {([["all", "Semua"], ["shown", "Tampil"], ["hidden", "Disembunyikan"], ["low", "Bintang ≤ 3"]] as const).map(([k, t]) => (
          <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className="px-slot min-h-10 px-3.5 text-sm font-bold">{t}</button>
        ))}
      </div>
      <div aria-live="polite">{msg && <p className={`p-3 text-sm font-semibold ${msg.ok ? "bg-[#E8F5DF] text-grass-d" : "bg-redstone-l text-redstone"}`}>{msg.t}</p>}</div>
      {loadFailed && <p className="bg-redstone-l p-3 text-sm font-semibold text-redstone">Gagal memuat ulasan. Muat ulang halaman.</p>}
      {list.length === 0 && !loadFailed ? (
        <div className="px-flat flex flex-col items-center gap-3 px-6 py-14 text-center"><PixelIcon name="crown" size={36} /><p className="font-pixel text-xl">Belum ada ulasan</p><p className="max-w-md text-sm text-ink-2">Setelah kamu menandai pesanan Selesai, pembeli diajak memberi ulasan lewat halaman pesanan dan email.</p></div>
      ) : (
        <ul className="space-y-3">
          {list.map((r) => (
            <li key={r.id} className={`px-panel p-4 ${r.isHidden ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stars value={r.rating} size={16} />
                <span className="font-bold">{r.name}</span>
                <span className="text-sm text-ink-2">· {r.productTitle}{r.variant ? ` (${r.variant})` : ""}</span>
                {r.isHidden && <span className="px-chip bg-slot font-sans text-[11px] font-bold">Disembunyikan</span>}
                <span className="ml-auto text-xs text-ink-2">{new Date(r.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}{r.orderCode && <> · <Link className="underline" href={`/admin/shop-orders?o=${r.orderCode}`}>{r.orderCode}</Link></>}</span>
              </div>
              {r.comment && <p className="mt-2 whitespace-pre-line text-sm">{r.comment}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={() => act(() => setReviewHidden(r.id, !r.isHidden))} className="px-btn px-btn-cream px-btn-sm">{r.isHidden ? "Tampilkan" : "Sembunyikan"}</button>
                <button type="button" disabled={busy} onClick={() => { if (confirm("Hapus ulasan ini permanen?")) act(() => deleteReview(r.id)); }} className="px-btn px-btn-red px-btn-sm"><PixelIcon name="trash" size={12} /> Hapus</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
