import Image from 'next/image'
import Link from 'next/link'
import { ProductCard, type CardProduct } from '@/components/product/ProductCard'
import { ProductGallery } from '@/components/product/ProductGallery'
import { ProductReviews } from '@/components/review/ProductReviews'
import { SITE_URL, SITE_NAME, absUrl, ADMIN_WA_CATALOG, DISCORD_URL } from '@/lib/site'
import { productPath } from '@/lib/productSlug'
import type { PublicReview, RatingSummary } from '@/lib/reviews'
import { ProductPurchase } from '@/components/product/ProductPurchase'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { spriteForCategory } from '@/components/pixel/PixelArt'
import { galleryOf, parseFeatures, parseVariants, shortCount } from '@/lib/product'

export interface ProductViewData {
  id: string
  title: string
  description: string
  price: number
  originalPrice: number | null
  imageUrl: string | null
  images: string[]
  variantsJson: string | null
  features: string | null
  processTime: string | null
  soldCount: number | null
  paymentMode?: string | null
  flashSaleEndsAt?: string | Date | null
  isFeatured: boolean
  stock: number
  category: { name: string; slug: string }
  slug?: string | null
}

/** Product + BreadcrumbList structured data (rich results: price, stock, stars). */
function productJsonLd(product: ProductViewData, images: string[], variants: ReturnType<typeof parseVariants>, reviews: PublicReview[], summary?: RatingSummary) {
  const url = absUrl(productPath(product))
  const prices = variants.length ? variants.map((v) => v.price) : [product.price]
  const low = Math.min(...prices), high = Math.max(...prices)
  const inStock = product.stock !== 0 && (!variants.length || variants.some((v) => v.stock == null || v.stock !== 0))
  const availability = inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
  const seller = { '@id': `${SITE_URL}/#organization` }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        '@id': `${url}#product`,
        name: product.title,
        description: product.description.slice(0, 5000),
        image: (images.length ? images : ['/logo.jpg']).map(absUrl),
        sku: product.id,
        url,
        category: product.category.name,
        brand: { '@type': 'Brand', name: SITE_NAME },
        offers: low === high
          ? { '@type': 'Offer', price: low, priceCurrency: 'IDR', availability, url, seller, itemCondition: 'https://schema.org/NewCondition' }
          : { '@type': 'AggregateOffer', lowPrice: low, highPrice: high, offerCount: prices.length, priceCurrency: 'IDR', availability, url, seller },
        ...(summary && summary.count > 0 ? {
          aggregateRating: { '@type': 'AggregateRating', ratingValue: summary.avg.toFixed(1), reviewCount: summary.count, bestRating: 5, worstRating: 1 },
          review: reviews.slice(0, 5).map((r) => ({
            '@type': 'Review', author: { '@type': 'Person', name: r.name }, datePublished: r.createdAt.slice(0, 10),
            reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5, worstRating: 1 }, ...(r.comment ? { reviewBody: r.comment } : {}),
          })),
        } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Katalog', item: `${SITE_URL}/shop` },
          { '@type': 'ListItem', position: 3, name: product.category.name, item: `${SITE_URL}/shop?category=${encodeURIComponent(product.category.slug)}` },
          { '@type': 'ListItem', position: 4, name: product.title, item: url },
        ],
      },
    ],
  }
}

/**
 * Clean, flat, compact product page: zero nested cards/pills, zero redundant Spec/Steps bloat.
 */
export function ProductView({
  product,
  related,
  complementary = [],
  reviews = [],
  summary,
}: {
  product: ProductViewData
  related: CardProduct[]
  complementary?: CardProduct[]
  reviews?: PublicReview[]
  summary?: RatingSummary
}) {
  const sprite = spriteForCategory(product.category.name, product.title)
  const images = galleryOf(product)
  const variants = parseVariants(product.variantsJson)
  const features = parseFeatures(product.features)
  const sold = product.soldCount ?? 0

  const paymentSummary =
    product.paymentMode === 'DP'
      ? 'QRIS lunas, DP 50%, atau konsultasi dulu'
      : product.paymentMode === 'CONSULT'
        ? 'Konsultasi brief dulu, bayar QRIS setelah deal'
        : 'QRIS (GoPay, OVO, DANA, ShopeePay, m-banking)'

  // Combine into 1 crisp row (max 4 items) to eliminate unnecessary long scroll
  const suggestions = [...related, ...complementary]
    .filter((item, idx, arr) => item.id !== product.id && arr.findIndex(x => x.id === item.id) === idx)
    .slice(0, 4)

  return (
    <div className="pb-28 sm:pb-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd(product, images, variants, reviews, summary)).replace(/</g, '\\u003c'),
        }}
      />

      <div className="container mx-auto px-4 pt-5 sm:pt-6">
        {/* Compact Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-5 text-xs font-medium text-ink-3 sm:text-sm">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-ink">Beranda</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/shop" className="hover:text-ink">Katalog</Link></li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={`/shop?category=${product.category.slug}`} className="hover:text-ink">
                {product.category.name}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="line-clamp-1 font-semibold text-ink">{product.title}</li>
          </ol>
        </nav>

        {/* ── TOP: Flat 2-Column Gallery + Buy Box directly on canvas (no outer nested card) ── */}
        <section className="grid gap-7 lg:grid-cols-[minmax(0,25rem)_1fr] lg:items-start lg:gap-10" aria-labelledby="product-title">
          <ProductGallery images={images} title={product.title} fallback={sprite} />

          <div className="min-w-0 space-y-4">
            <div>
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-ink-3">
                <Link href={`/shop?category=${product.category.slug}`} className="font-bold text-grass-d hover:underline underline-offset-4">
                  {product.category.name}
                </Link>
                {product.isFeatured && <><span>·</span><span className="text-[#B45309]">Best Seller</span></>}
                {sold > 0 && <><span>·</span><span>{shortCount(sold)} terjual</span></>}
                {product.processTime && <><span>·</span><span>{product.processTime}</span></>}
              </p>
              <h1 id="product-title" className="mt-1.5 font-display text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-3xl">
                {product.title}
              </h1>
            </div>

            <ProductPurchase
              product={{
                id: product.id,
                slug: product.slug,
                title: product.title,
                price: product.price,
                originalPrice: product.originalPrice,
                imageUrl: images[0] ?? null,
                stock: product.stock,
                flashSaleEndsAt: product.flashSaleEndsAt ? new Date(product.flashSaleEndsAt).toISOString() : null,
              }}
              variants={variants}
              sprite={sprite}
            />

            {/* Compact Delivery & Payment Info (clean hairline rows, zero nested boxes) */}
            <dl className="grid gap-y-2 border-t border-border pt-4 text-xs sm:grid-cols-[7.5rem_1fr] sm:text-sm">
              <dt className="text-ink-3">Pembayaran</dt>
              <dd className="font-medium text-ink">{paymentSummary}</dd>
              <dt className="text-ink-3">Pengiriman</dt>
              <dd className="font-medium text-ink">Halaman pesanan web, WhatsApp, atau Discord</dd>
              <dt className="text-ink-3">Garansi</dt>
              <dd className="font-medium text-ink">
                Bergaransi (<Link href="/terms#garansi-refund" className="text-grass-d hover:underline underline-offset-4">S&amp;K berlaku</Link>)
              </dd>
            </dl>
          </div>
        </section>

        {/* ── MIDDLE: Flat Description + Highlights + Single Clean Store Trust Panel (no Spec / Steps bloat) ── */}
        <section className="mt-9 grid gap-8 border-t border-border pt-7 lg:grid-cols-[1.45fr_0.55fr] lg:items-start" aria-labelledby="desc-title">
          <div className="space-y-5">
            <div>
              <h2 id="desc-title" className="font-display text-lg font-extrabold text-ink sm:text-xl">
                Deskripsi produk
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-2 sm:text-[15px]">
                {product.description}
              </p>
            </div>

            {features.length > 0 && (
              <div>
                <h3 className="font-display text-base font-bold text-ink">Yang kamu dapatkan</h3>
                <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {features.map(f => (
                    <li key={f} className="flex items-start gap-2 text-sm leading-relaxed text-ink-2">
                      <PixelIcon name="check" size={11} className="mt-1 shrink-0 text-[#059669]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Single Flat Store Info Card (zero nested inner headers or double cards) */}
          <aside className="px-panel space-y-4 p-5" aria-label="Info toko EterShop">
            <div className="flex items-center gap-3">
              <span className="relative block h-10 w-10 shrink-0 overflow-hidden rounded-xl ring-1 ring-border">
                <Image src="/logo.jpg" alt="" fill sizes="40px" className="object-cover" />
              </span>
              <div>
                <p className="font-display text-base font-extrabold leading-tight text-ink">
                  Eter<span className="text-grass-d">Shop</span>
                </p>
                <p className="text-xs text-ink-3">530+ order sukses · Bergaransi</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-ink-2">
              Butuh revisi khusus atau bingung pilih paket? Chat admin langsung sebelum bayar, gratis konsultasi.
            </p>
            <div className="flex flex-wrap gap-2">
              <a href={ADMIN_WA_CATALOG} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-sm flex-1">
                <PixelIcon name="chat" size={12} /> Chat WA
              </a>
              <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-cream px-btn-sm flex-1">
                Discord
              </a>
            </div>
          </aside>
        </section>

        {/* ── REVIEWS (Compact when empty) ── */}
        {summary && <ProductReviews reviews={reviews} summary={summary} />}

        {/* ── SINGLE COMPACT SUGGESTION ROW (max 4 items, prevents long scroll) ── */}
        {suggestions.length > 0 && (
          <section className="mt-9 border-t border-border pt-7" aria-labelledby="suggestions-title">
            <div className="mb-4 flex items-end justify-between gap-4">
              <h2 id="suggestions-title" className="font-display text-xl font-extrabold text-ink">
                Produk lainnya
              </h2>
              <Link href="/shop" className="text-sm font-bold text-grass-d hover:underline underline-offset-4">
                Lihat katalog &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-4">
              {suggestions.map((p) => (
                <ProductCard key={p.id} product={{ ...p, stock: p.stock ?? -1 }} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
