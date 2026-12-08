import Image from 'next/image'
import Link from 'next/link'
import { ProductCard, type CardProduct } from '@/components/product/ProductCard'
import { ProductGallery } from '@/components/product/ProductGallery'
import { ProductReviews } from '@/components/review/ProductReviews'
import { SITE_URL, SITE_NAME, absUrl, ADMIN_WA_CATALOG, DISCORD_URL, waLink } from '@/lib/site'
import { productPath } from '@/lib/productSlug'
import type { PublicReview, RatingSummary } from '@/lib/reviews'
import { ProductPurchase } from '@/components/product/ProductPurchase'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite, spriteForCategory } from '@/components/pixel/PixelArt'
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
          { '@type': 'ListItem', position: 2, name: 'Toko Minecraft', item: `${SITE_URL}/shop` },
          { '@type': 'ListItem', position: 3, name: product.category.name, item: `${SITE_URL}/shop?category=${encodeURIComponent(product.category.slug)}` },
          { '@type': 'ListItem', position: 4, name: product.title, item: url },
        ],
      },
    ],
  }
}

/** Marketplace-style product detail. Pure view: data comes from the page (or the mockup route). */
export function ProductView({ product, related, complementary = [], reviews = [], summary }: { product: ProductViewData; related: CardProduct[]; complementary?: CardProduct[]; reviews?: PublicReview[]; summary?: RatingSummary }) {
  const sprite = spriteForCategory(product.category.name, product.title)
  const images = galleryOf(product)
  const variants = parseVariants(product.variantsJson)
  const features = parseFeatures(product.features)
  const sold = product.soldCount ?? 0
  const stockLabel = product.stock < 0 ? 'Tersedia' : product.stock === 0 ? 'Habis' : `${product.stock}`

  return (
    <div className="pb-24 sm:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd(product, images, variants, reviews, summary)).replace(/</g, '\\u003c'),
        }}
      />

      <div className="container mx-auto px-4 pt-8">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-2">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" className="hover:text-ink hover:underline underline-offset-4">Beranda</Link></li>
            <li aria-hidden="true"><PixelIcon name="arrow" rotate={180} size={8} /></li>
            <li><Link href="/shop" className="hover:text-ink hover:underline underline-offset-4">Toko Minecraft</Link></li>
            <li aria-hidden="true"><PixelIcon name="arrow" rotate={180} size={8} /></li>
            <li><Link href={`/shop?category=${product.category.slug}`} className="hover:text-ink hover:underline underline-offset-4">{product.category.name}</Link></li>
            <li aria-hidden="true"><PixelIcon name="arrow" rotate={180} size={8} /></li>
            <li aria-current="page" className="line-clamp-1 font-semibold text-ink">{product.title}</li>
          </ol>
        </nav>

        {/* ── Top: gallery + buy box ── */}
        <section className="px-panel grid gap-8 p-4 md:p-6 lg:grid-cols-[minmax(0,32rem)_1fr]" aria-labelledby="product-title">
          <ProductGallery images={images} title={product.title} fallback={sprite} />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {product.isFeatured && <span className="px-chip bg-gold font-sans text-xs font-bold"><PixelIcon name="crown" size={10} /> Unggulan</span>}
              <Link href={`/shop?category=${product.category.slug}`} className="px-chip bg-panel-2 font-sans text-xs font-bold hover:bg-slot">
                <Sprite name={sprite} size={14} /> {product.category.name}
              </Link>
            </div>
            <h1 id="product-title" className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">{product.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
              {sold > 0 && <span><strong className="text-ink">{shortCount(sold)}</strong> terjual</span>}
              <span>Stok: <strong className="text-ink">{variants.length ? 'lihat varian' : stockLabel}</strong></span>
              {product.processTime && <span>Proses: <strong className="text-ink">{product.processTime}</strong></span>}
            </p>

            <div className="mt-5">
              <ProductPurchase
                product={{ id: product.id, title: product.title, price: product.price, originalPrice: product.originalPrice, imageUrl: images[0] ?? null, stock: product.stock, flashSaleEndsAt: product.flashSaleEndsAt ? new Date(product.flashSaleEndsAt).toISOString() : null }}
                variants={variants}
                sprite={sprite}
              />
            </div>

            <dl className="mt-8 grid gap-3 border-t-[3px] border-dashed border-ink/20 pt-6 text-sm sm:grid-cols-[8rem_1fr]">
              <dt className="flex items-center gap-2 text-ink-2"><PixelIcon name="chat" size={12} /> Pengiriman</dt>
              <dd className="font-semibold">Produk digital, hasilnya dikirim di halaman pesananmu (bisa juga lewat WhatsApp atau Discord)</dd>
              <dt className="flex items-center gap-2 text-ink-2"><PixelIcon name="clock" size={12} /> Estimasi</dt>
              <dd className="font-semibold">{product.processTime || 'Dikonfirmasi admin saat pemesanan'}</dd>
              <dt className="flex items-center gap-2 text-ink-2"><PixelIcon name="coin" size={12} /> Pembayaran</dt>
              <dd className="font-semibold">
                {product.paymentMode === 'DP' ? 'QRIS: bayar penuh, DP 50%, atau konsultasi dulu' : product.paymentMode === 'CONSULT' ? 'Konsultasi dulu, harga ditentukan admin lalu bayar QRIS' : 'QRIS (GoPay, OVO, DANA, ShopeePay, m-banking)'}
              </dd>
              <dt className="flex items-center gap-2 text-ink-2"><PixelIcon name="shield" size={12} /> Garansi</dt>
              <dd className="font-semibold"><Link href="/terms#garansi-refund" className="underline underline-offset-4">S&K berlaku</Link></dd>
            </dl>
          </div>
        </section>

        {/* ── Details + store card ── */}
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-8">
            <section className="px-panel p-5 md:p-7" aria-labelledby="spec-title">
              <h2 id="spec-title" className="mb-4 font-pixel text-xl">Spesifikasi</h2>
              <dl className="grid gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
                <dt className="text-ink-2">Kategori</dt>
                <dd><Link href={`/shop?category=${product.category.slug}`} className="font-semibold text-grass-d underline underline-offset-4">{product.category.name}</Link></dd>
                {variants.length > 0 && (<><dt className="text-ink-2">Pilihan varian</dt><dd className="font-semibold">{variants.map(v => v.name).join(', ')}</dd></>)}
                <dt className="text-ink-2">Stok</dt>
                <dd className="font-semibold">{variants.length ? 'Tergantung varian' : stockLabel}</dd>
                <dt className="text-ink-2">Estimasi pengerjaan</dt>
                <dd className="font-semibold">{product.processTime || 'Dikonfirmasi admin'}</dd>
                <dt className="text-ink-2">Dikirim lewat</dt>
                <dd className="font-semibold">Halaman pesanan (atau WhatsApp / Discord)</dd>
              </dl>
            </section>

            <section className="px-panel p-5 md:p-7" aria-labelledby="desc-title">
              <h2 id="desc-title" className="mb-4 font-pixel text-xl">Deskripsi produk</h2>
              <p className="whitespace-pre-line leading-relaxed text-ink-2">{product.description}</p>
              {features.length > 0 && (
                <>
                  <h3 className="mb-3 mt-6 font-pixel text-lg">Yang kamu dapat</h3>
                  <ul className="grid gap-2.5 sm:grid-cols-2">
                    {features.map(f => (
                      <li key={f} className="flex items-start gap-2.5">
                        <span className="px-slot mt-0.5 grid h-6 w-6 shrink-0 place-items-center text-grass-d"><PixelIcon name="check" size={10} /></span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            <section className="px-panel p-5 md:p-7" aria-labelledby="how-title">
              <h2 id="how-title" className="mb-4 font-pixel text-xl">Cara pesan</h2>
              <ol className="grid gap-4 sm:grid-cols-3">
                {[
                  ['Pilih varian & jumlah', 'Tekan Beli sekarang, atau kumpulkan dulu di keranjang lalu Checkout.'],
                  [product.paymentMode === 'CONSULT' ? 'Kirim detail & tunggu harga' : 'Bayar QRIS', product.paymentMode === 'DP' ? 'Bayar penuh atau DP 50%. Bisa juga konsultasi dulu.' : product.paymentMode === 'CONSULT' ? 'Admin menentukan harga, lalu kamu bayar dari halaman pesanan.' : 'Scan QRIS dari e-wallet atau m-banking apa saja.'],
                  ['Pantau & terima hasil', 'Status, pelunasan, dan hasil ada di halaman pesananmu.'],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-3">
                    <span className="px-slot grid h-9 w-9 shrink-0 place-items-center font-pixel text-lg">{i + 1}</span>
                    <span><span className="block text-sm font-bold">{t}</span><span className="text-sm text-ink-2">{d}</span></span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* Store card */}
          <aside className="space-y-6" aria-label="Info toko">
            <div className="px-panel overflow-hidden">
              <div className="grass-top flex items-center gap-3 px-4 py-4 text-white">
                <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-xl ring-1 ring-white/25">
                  <Image src="/logo.jpg" alt="" fill sizes="48px" className="object-cover" />
                </span>
                <div>
                  <p className="font-display text-xl font-extrabold text-white">Eter<span className="text-[#7DD3FC]">Shop</span></p>
                  <p className="text-xs text-[#D5EEFB]">Toko produk &amp; jasa Minecraft</p>
                </div>
              </div>
              <div className="space-y-3 p-4 pt-7">
                <p className="flex items-center gap-2 text-sm"><Sprite name="chestGold" size={20} /> 530+ order sukses</p>
                <a href={ADMIN_WA_CATALOG} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-sm w-full"><PixelIcon name="chat" size={12} /> Chat admin</a>
                <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-cream px-btn-sm w-full">Discord komunitas</a>
                <Link href="/shop" className="block text-center text-sm font-semibold text-grass-d underline underline-offset-4">Lihat semua produk toko</Link>
              </div>
            </div>
            {product.category.slug === 'hosting' && (
              <div className="px-panel bg-gold-l p-4 text-sm space-y-2.5">
                <div className="flex items-center gap-2">
                  <Sprite name="server" size={24} />
                  <p className="font-pixel text-lg leading-tight">Waitlist Pre-Order Batch 1</p>
                </div>
                <p className="text-ink-2">
                  Daftar waitlist <strong>GRATIS tanpa bayar di awal</strong>. Kamu cukup amankan slot harga perdana Hemat 25%, bayar nanti saat server siap aktif!
                </p>
                <a
                  href={waLink(`Halo min EterShop, saya mau daftar Waitlist Pre-Order Batch 1 EterHost untuk paket ${product.title}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-btn px-btn-sm w-full"
                >
                  <PixelIcon name="chat" size={12} /> Daftar Waitlist via WA
                </a>
              </div>
            )}
            <div className="px-flat bg-gold-l p-4 text-sm">
              <p className="font-pixel text-lg">Ada pertanyaan?</p>
              <p className="mt-1 text-ink-2">Tanya spesifikasi atau minta versi custom sebelum beli. Pakai tombol &ldquo;Tanya dulu&rdquo;, admin balas di chat.</p>
            </div>
          </aside>
        </div>

        {summary && <ProductReviews reviews={reviews} summary={summary} />}

        {related.length > 0 && (
          <section className="mt-16" aria-labelledby="related-title">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 id="related-title" className="px-title text-3xl">Produk serupa</h2>
              <Link href={`/shop?category=${product.category.slug}`} className="px-btn px-btn-cream px-btn-sm">Lihat semua <PixelIcon name="arrow" rotate={180} size={10} /></Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 xl:grid-cols-4">
              {related.map((p) => <ProductCard key={p.id} product={{ ...p, stock: p.stock ?? -1 }} />)}
            </div>
          </section>
        )}

        {complementary.length > 0 && (
          <section className="mt-16" aria-labelledby="complementary-title">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <h2 id="complementary-title" className="px-title text-3xl">Lengkapi pesananmu</h2>
                <p className="mt-1 text-sm text-ink-2">Pilihan kategori lain yang sering dipesan bersamaan.</p>
              </div>
              <Link href="/shop" className="px-btn px-btn-cream px-btn-sm">Buka toko <PixelIcon name="arrow" rotate={180} size={10} /></Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 xl:grid-cols-4">
              {complementary.map((p) => <ProductCard key={p.id} product={{ ...p, stock: p.stock ?? -1 }} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
