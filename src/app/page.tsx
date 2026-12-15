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
import { ADMIN_WA_CATALOG, DISCORD_URL, ETERHOST_REALM_MABAR_URL, SITE_URL, WA_GROUP_URL, eterhostProductUrl } from '@/lib/site'
import { productPath } from '@/lib/productSlug'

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
  let winterMode = true

  try {
    const [prods, cats, cheapest, rv, siteCfg] = await Promise.all([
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
      prisma.siteSettings.findUnique({ where: { id: 'main' }, select: { winterMode: true } }),
    ])
    winterMode = siteCfg?.winterMode !== false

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

  const catalogJsonLd = allProducts.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Katalog Produk & Jasa Minecraft EterShop',
    numberOfItems: allProducts.length,
    itemListElement: allProducts.slice(0, 12).map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: p.title,
      url: eterhostProductUrl(p) ?? `${SITE_URL}${productPath(p)}`,
    })),
  } : null

  return (
    <div className="container mx-auto space-y-10 px-4 pb-6 pt-5 sm:space-y-12 sm:pt-6">
      {catalogJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(catalogJsonLd) }} />
      )}
      <h1 className="sr-only">EterShop - Toko Produk &amp; Jasa Minecraft Indonesia Terlengkap (Skin Custom, Addon Bedrock, Realms &amp; Hosting)</h1>

      {/* ── ABOVE-THE-FOLD: Pure Image Banner Slide (8 cols) + 2 Pure Image Mini Banners (4 cols) ── */}
      <section aria-label="Promo utama EterShop" className="grid gap-3.5 lg:grid-cols-12 lg:gap-4">
        <HeroBannerSlider winterMode={winterMode} />

        <div className="grid grid-cols-2 gap-3.5 lg:col-span-4 lg:grid-cols-1 lg:gap-4">
          {/* Mini Banner 1: EterHost Official Storefront */}
          <a
            href={ETERHOST_REALM_MABAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="EterHost Pre-Order Batch 1 - Hosting MC Mulai Rp 12rb di eterhost.my.id"
            className="group relative block aspect-[800/360] w-full overflow-hidden rounded-2xl border border-border bg-[#0E0F14]"
          >
            <Image
              src="/banners/mini-1-eterhost.webp"
              alt="EterHost Pre-Order Batch 1 - Hosting MC Mulai Rp 12rb"
              fill
              priority
              sizes="(max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
          </a>

          {/* Mini Banner 2: Konsultasi Custom Gratis */}
          <a
            href={ADMIN_WA_CATALOG}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Konsultasi Gratis - Request Web, Addon & Logo via WhatsApp Admin"
            className="group relative block aspect-[800/360] w-full overflow-hidden rounded-2xl border border-border bg-[#0E131C]"
          >
            <Image
              src="/banners/mini-2-custom.webp"
              alt="Konsultasi Gratis - Request Web, Addon & Logo Mulai Rp 10rb+"
              fill
              priority
              sizes="(max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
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
