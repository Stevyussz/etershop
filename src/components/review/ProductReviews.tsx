/** Reviews section on the product page (server-rendered, real verified-buyer reviews only). */
import { Stars } from "@/components/review/Stars";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import type { PublicReview, RatingSummary } from "@/lib/reviews";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export function ProductReviews({ reviews, summary }: { reviews: PublicReview[]; summary: RatingSummary }) {
  return (
    <section className="mt-16" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="px-title mb-6 text-3xl">Ulasan pembeli</h2>
      {summary.count === 0 ? (
        <div className="px-flat flex flex-col items-center gap-3 px-6 py-10 text-center">
          <Sprite name="chest" size={56} />
          <p className="font-pixel text-xl">Belum ada ulasan</p>
          <p className="max-w-md text-sm text-ink-2">Ulasan hanya bisa ditulis oleh pembeli asli dari halaman pesanannya, setelah pesanan selesai.</p>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
          <div className="px-panel h-fit p-5">
            <p className="font-sans text-6xl font-extrabold leading-none tabular">{summary.avg.toFixed(1).replace(".", ",")}</p>
            <div className="mt-2"><Stars value={summary.avg} size={24} /></div>
            <p className="mt-1 text-sm text-ink-2">{summary.count} ulasan dari pembeli terverifikasi</p>
            <ul className="mt-4 space-y-1.5" aria-label="Sebaran bintang">
              {[5, 4, 3, 2, 1].map((n, i) => {
                const c = summary.dist[n - 1];
                const pct = summary.count ? (c / summary.count) * 100 : 0;
                return (
                  <li key={n} className="flex items-center gap-2 text-xs">
                    <span className="w-3 font-bold tabular">{n}</span>
                    <span className="relative h-3 flex-1 bg-slot" style={{ boxShadow: "0 0 0 2px #2E2216" }}>
                      <span className="px-grow-x absolute inset-y-0 left-0 bg-gold" style={{ width: `${pct}%`, animationDelay: `${i * 90}ms` }} />
                    </span>
                    <span className="w-6 text-right tabular text-ink-2">{c}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <ul className="space-y-4">
            {reviews.map((r) => (
              <li key={r.id} className="px-flat bg-panel p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="grid h-9 w-9 place-items-center bg-gold-l font-pixel text-lg" style={{ boxShadow: "0 0 0 2px #2E2216" }}>{r.name[0]}</span>
                  <span className="font-bold">{r.name}</span>
                  <span className="px-chip bg-[#E8F5DF] font-sans text-[11px] font-bold text-grass-d"><PixelIcon name="check" size={9} /> Pembeli terverifikasi</span>
                  <span className="ml-auto text-xs text-ink-2">{fmtDate(r.createdAt)}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Stars value={r.rating} size={16} />
                  {r.variant && <span className="text-xs text-ink-2">Varian {r.variant}</span>}
                </div>
                {r.comment && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{r.comment}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
