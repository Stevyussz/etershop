import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import prisma from '@/lib/prisma'
import { latestPublicReviews, ratingsFor, type HomepageReview } from '@/lib/reviews'
import { formatRupiah } from '@/lib/utils'
import { type CardProduct } from '@/components/product/ProductCard'
import { HeroBannerSlider } from '@/components/shop/HeroBannerSlider'
import { HomeCatalogGrid, type HomeCategory } from '@/components/shop/HomeCatalogGrid'
import { Stars } from '@/components/review/Stars'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite } from '@/components/pixel/PixelArt'
import { ADMIN_WA_CATALOG, DISCORD_URL, ETERHOST_REALM_MABAR_URL, WA_GROUP_URL } from '@/lib/site'

export const revalidate = 60

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default async function Home() {
  let allProducts: CardProduct[] = []
  let categories: HomeCategory[] = []
  let minTopup: number | null = null
  let homeReviews: HomepageReview[] = []
  let reviewSummary = { avg: 0, count: 0 }

  try {
    const [prods, cats, cheapest, rv] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true },
        include: { category: true },
        orderBy: [{ soldCount: 'desc' }, { isFeatured: 'desc' }, { createdAt: 'desc' }],
        take: 24,
      }),
      prisma.category.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { products: { where: { isActive: true } } } } },
      }),
      prisma.topupProduct.findFirst({ where: { isActive: true }, orderBy: { price: 'asc' }, select: { price: true } }),
      latestPublicReviews(6),
    ])

    const ratings = await ratingsFor(prods.map((x) => x.id))
    allProducts = prods.map((x) => ({
      ...x,
      stock: x.stock ?? -1,
      rating: ratings[x.id],
    }))
    categories = cats
      .filter((c) => c._count.products > 0)
      .map((c) => ({ id: c.id, name: c.name, slug: c.slug, count: c._count.products }))
    minTopup = cheapest?.price ?? null
    homeReviews = rv.reviews
    reviewSummary = rv.summary
  } catch {
    // DB unavailable during prerender fallback
  }

  return (
    <div className="container mx-auto space-y-12 px-4 pb-6 pt-5 sm:space-y-14 sm:pt-6">
      {/* ── ABOVE-THE-FOLD: Visual Banner Slide (8 cols) + 2 Stacked Visual Mini Banners (4 cols) ── */}
      <section aria-label="Promo utama EterShop" className="grid gap-4 lg:grid-cols-12">
        <HeroBannerSlider />

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:h-[372px] lg:grid-cols-1 lg:grid-rows-2">
          {/* Mini Banner 1: EterHost Official Storefront */}
          <a
            href={ETERHOST_REALM_MABAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-[#111827] p-5 text-white lg:min-h-0"
          >
            <Image
              src="/covers/hosting-minecraft.png"
              alt="Pre-Order Batch 1 Hosting Minecraft EterHost"
              fill
              priority
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover object-right transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              style={{ imageRendering: 'pixelated' }}
            />
            <span
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, #111827 0%, #111827 46%, rgba(17, 24, 39, 0.72) 74%, rgba(17, 24, 39, 0.35) 100%)',
              }}
              aria-hidden="true"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <Image src="/eterhost-logo.svg" alt="" width={26} height={26} className="shrink-0" />
                <span className="font-display text-sm font-extrabold text-white">EterHost</span>
              </span>
              <span className="text-xs font-extrabold text-[#FBBF24]">Pre-Order Batch 1</span>
            </div>

            <div className="relative z-10 mt-4">
              <p className="font-display text-lg font-extrabold leading-snug text-white">
                Hosting MC mulai Rp 12rb
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#E5E7EB]">
                Pesan langsung di eterhost.my.id, aktif cepat &amp; bebas ribet!
              </p>
            </div>
          </a>

          {/* Mini Banner 2: Konsultasi Custom Addon, Website & Desain */}
          <a
            href={ADMIN_WA_CATALOG}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-[#111827] p-5 text-white lg:min-h-0"
          >
            <Image
              src="/covers/jasa-website.png"
              alt="Konsultasi jasa custom Addon dan Website EterShop"
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover object-right transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              style={{ imageRendering: 'pixelated' }}
            />
            <span
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, #111827 0%, #111827 46%, rgba(17, 24, 39, 0.72) 74%, rgba(17, 24, 39, 0.35) 100%)',
              }}
              aria-hidden="true"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#7DD3FC]">Konsultasi Gratis</span>
              <PixelIcon name="chat" size={14} className="text-white/80" />
            </div>

            <div className="relative z-10 mt-4">
              <p className="font-display text-lg font-extrabold leading-snug text-white">
                Request Addon, Web &amp; Logo
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#E5E7EB]">
                Bingung pilih paket? Diskusi konsep dulu via WA Admin.
              </p>
            </div>
          </a>
        </div>
      </section>

      {/* ── DIRECT INTERACTIVE MINECRAFT CATALOG ── */}
      <HomeCatalogGrid categories={categories} products={allProducts} />

      {/* ── FLAT STOREFRONT TRUST STRIP (directly on canvas, zero nested cards) ── */}
      <section aria-label="Keunggulan belanja di EterShop" className="border-y border-border py-7">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-border">
          <div className="lg:pr-6">
            <p className="font-display text-base font-extrabold text-ink">530+ Order Sukses</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">
              Testimoni pembeli asli bisa dicek langsung di Discord, Grup WA, dan IG @Etershop.eu.
            </p>
          </div>
          <div className="lg:px-6">
            <p className="font-display text-base font-extrabold text-ink">QRIS Instan &amp; DP 50%</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">
              Produk instan langsung lunas via QRIS, jasa custom cukup DP 50% atau konsultasi dulu.
            </p>
          </div>
          <div className="lg:px-6">
            <p className="font-display text-base font-extrabold text-ink">Bergaransi (S&amp;K)</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">
              Setiap pesanan didampingi admin sampai siap dipakai dan file hasil diterima rapi.
            </p>
          </div>
          <div className="lg:pl-6">
            <p className="font-display text-base font-extrabold text-ink">Lacak Pesanan Real-Time</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">
              Pantau progres pengerjaan dan chat admin langsung dari{' '}
              <Link href="/lacak" className="font-semibold text-grass-d hover:underline underline-offset-4">
                halaman lacak
              </Link>.
            </p>
          </div>
        </div>
      </section>

      {/* ── VERIFIED BUYER REVIEWS (Real DB reviews only) ── */}
      {homeReviews.length > 0 && (
        <section aria-labelledby="ulasan-title">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="ulasan-title" className="px-title text-2xl text-ink sm:text-[26px]">Kata Pembeli</h2>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-2">
                <Stars value={reviewSummary.avg} size={15} />
                <span className="font-bold text-ink">{reviewSummary.avg.toFixed(1).replace('.', ',')}/5</span>
                <span>dari {reviewSummary.count} ulasan terverifikasi.</span>
              </p>
            </div>
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-grass-d hover:underline underline-offset-4">
              Lihat testimoni di Discord &rarr;
            </a>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {homeReviews.map((r) => (
              <article key={r.id} className="px-panel flex flex-col justify-between gap-3 p-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Stars value={r.rating} size={14} />
                    <span className="text-xs font-medium text-ink-3">{r.name}</span>
                  </div>
                  <p className="line-clamp-3 text-sm leading-relaxed text-ink">
                    &ldquo;{r.comment}&rdquo;
                  </p>
                </div>
                <Link href={r.productHref} className="border-t border-border pt-2.5 text-xs font-bold text-grass-d hover:underline underline-offset-4">
                  {r.productTitle}{r.variant ? ` (${r.variant})` : ''} &rarr;
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ── COMMUNITY + DISCREET SECONDARY TOP-UP (Single flat split surface, zero nested boxes) ── */}
      <section aria-label="Komunitas dan layanan tambahan" className="grid overflow-hidden rounded-2xl border border-border bg-panel lg:grid-cols-12 lg:divide-x lg:divide-border">
        <div className="flex flex-col justify-between gap-5 p-6 sm:p-7 lg:col-span-7">
          <div>
            <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
              Cek Testimoni &amp; Gabung Komunitas
            </h2>
            <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-ink-2">
              Lihat bukti testimoni dari 530+ order sukses, info promo terbaru, dan diskusi bareng pemain Minecraft lain di channel resmi EterShop.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-btn px-btn-dirt px-btn-sm"
            >
              <PixelIcon name="chat" size={13} /> Discord
            </a>
            <a
              href={WA_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-btn px-btn-cream px-btn-sm"
            >
              <PixelIcon name="phone" size={13} /> Grup WhatsApp
            </a>
            <a
              href="https://www.instagram.com/etershop.eu"
              target="_blank"
              rel="noopener noreferrer"
              className="px-btn px-btn-cream px-btn-sm"
            >
              IG @Etershop.eu
            </a>
          </div>
        </div>

        <Link
          href="/topup"
          className="group flex flex-col justify-between gap-4 border-t border-border bg-cream/60 p-6 transition-colors hover:bg-panel-2/70 sm:p-7 lg:col-span-5 lg:border-t-0"
        >
          <div className="flex items-start gap-3.5">
            <Sprite name="diamond" size={34} className="mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-ink-3">Layanan Tambahan</p>
              <h2 className="mt-0.5 font-display text-lg font-extrabold text-ink group-hover:text-grass-d">
                Top Up Game &amp; PPOB Otomatis
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">
                Diamond ML, FF, Valorant, pulsa, token PLN, dan e-wallet 24 jam via QRIS.
                {minTopup !== null && <> Mulai {formatRupiah(minTopup)}.</>}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-grass-d group-hover:underline underline-offset-4">
            Buka halaman Top Up <PixelIcon name="arrow" rotate={180} size={10} />
          </span>
        </Link>
      </section>
    </div>
  )
}
