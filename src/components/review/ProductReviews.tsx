/** Reviews section on the product page (server-rendered, real verified-buyer reviews only). */
import { Stars } from "@/components/review/Stars";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import type { PublicReview, RatingSummary } from "@/lib/reviews";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export function ProductReviews({ reviews, summary }: { reviews: PublicReview[]; summary: RatingSummary }) {
  return (
    <section className="mt-9 border-t border-border pt-7" aria-labelledby="reviews-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="reviews-title" className="font-display text-xl font-extrabold text-ink">
          Ulasan pembeli
        </h2>
        {summary.count > 0 && (
          <p className="flex items-center gap-2 text-sm text-ink-2">
            <Stars value={summary.avg} size={15} />
            <strong className="text-ink tabular">{summary.avg.toFixed(1).replace(".", ",")}/5</strong>
            <span>({summary.count} ulasan)</span>
          </p>
        )}
      </div>

      {summary.count === 0 ? (
        <p className="mt-2 text-sm text-ink-2">
          Belum ada ulasan di web untuk produk ini. Ulasan hanya dapat ditulis pembeli asli setelah pesanan selesai; cek bukti testimoni lainnya di Discord &amp; WhatsApp EterShop.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => (
            <article key={r.id} className="px-panel flex flex-col justify-between gap-2.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-ink">{r.name}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669]">
                    <PixelIcon name="check" size={9} /> Terverifikasi
                  </span>
                </div>
                <span className="text-xs text-ink-3">{fmtDate(r.createdAt)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Stars value={r.rating} size={14} />
                {r.variant && <span className="text-xs text-ink-3">{r.variant}</span>}
              </div>
              {r.comment && <p className="whitespace-pre-line text-sm leading-relaxed text-ink-2">{r.comment}</p>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
