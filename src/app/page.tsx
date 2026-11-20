import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import prisma from '@/lib/prisma'
import { latestPublicReviews, ratingsFor, type HomepageReview } from '@/lib/reviews'
import { slugifyBrand, formatRupiah } from '@/lib/utils'
import { ProductCard, type CardProduct } from '@/components/product/ProductCard'
import { Stars } from '@/components/review/Stars'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { PixelWorld, Sprite, spriteForCategory } from '@/components/pixel/PixelArt'
import { PixelCover } from '@/components/pixel/PixelCover'
import { ServiceShowcase } from '@/components/pixel/ServiceShowcase'

export const revalidate = 60

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default async function Home() {
  let featured: CardProduct[] = []
  let categories: { id: string; name: string; slug: string; _count: { products: number } }[] = []
  let popularGames: { brand: string; title: string | null; imageUrl: string | null }[] = []
  let minTopup: number | null = null
  let homeReviews: HomepageReview[] = []
  let reviewSummary = { avg: 0, count: 0 }

  try {
    const [f, c, g, cheapest, rv] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true },
        include: { category: true },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        take: 6,
      }),
      prisma.category.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { products: { where: { isActive: true } } } } },
      }),
      prisma.gameConfig.findMany({ where: { isPopular: true }, take: 8 }),
      prisma.topupProduct.findFirst({ where: { isActive: true }, orderBy: { price: 'asc' }, select: { price: true } }),
      latestPublicReviews(6),
    ])
    const ratings = await ratingsFor(f.map((x) => x.id))
    featured = f.map((x) => ({ ...x, stock: x.stock ?? -1, rating: ratings[x.id] }))
    categories = c
    popularGames = g
    minTopup = cheapest?.price ?? null
    homeReviews = rv.reviews
    reviewSummary = rv.summary
  } catch {
    // DB unavailable: sections below render their empty states
  }

  return (
    <div>
      {/* ── HERO: block world ── */}
      <section className="relative overflow-hidden border-b-[3px] border-ink" aria-labelledby="hero-title">
        <PixelWorld className="absolute inset-0 h-full w-full" />
        <div className="container relative mx-auto px-4 pb-44 pt-12 sm:pb-52 md:pb-56 md:pt-20">
          <div className="max-w-xl">
            <h1 id="hero-title" className="px-title text-5xl text-ink sm:text-6xl" style={{ textShadow: '3px 3px 0 #FFFBF0' }}>
              Semua kebutuhan servermu, satu peti.
            </h1>
            <p className="mt-5 max-w-md bg-panel/85 p-3 text-base leading-relaxed text-ink" style={{ boxShadow: '0 0 0 3px rgb(46 34 22 / 0.15)' }}>
              EterShop, toko digital pelajar dan gamer: hosting Minecraft, skin custom, addon, Realms, dan website komunitas. Plus top up game dan PPOB otomatis pakai QRIS.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <Link href="/shop" className="px-btn text-lg">
                <PixelIcon name="pickaxe" size={18} /> Buka Toko Minecraft
              </Link>
              <Link href="/topup" className="px-btn px-btn-gold text-lg">
                <PixelIcon name="bolt" size={18} /> Top Up Game
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Two doors: the two ways to buy ── */}
      <section className="container mx-auto -mt-16 px-4 relative z-10" aria-label="Pilih layanan">
        <div className="grid gap-8 md:grid-cols-2">
          <Link href="/shop" className="px-panel hover-bob group grid grid-cols-[auto_1fr] items-center gap-5 p-5 sm:p-6">
            <span className="px-slot bob-target grid h-20 w-20 place-items-center"><Sprite name="chestGold" size={56} /></span>
            <span>
              <span className="block font-pixel text-2xl">Toko Minecraft</span>
              <span className="mt-1 block text-sm text-ink-2">Hosting, skin, addon, Realms, website, desain. Checkout & bayar QRIS di web, jasa bisa DP 50%.</span>
              <span className="mt-3 inline-flex items-center gap-2 font-pixel text-base text-grass-d group-hover:underline underline-offset-4">
                Lihat produk <PixelIcon name="arrow" rotate={180} size={12} />
              </span>
            </span>
          </Link>
          <Link href="/topup" className="px-panel hover-bob group grid grid-cols-[auto_1fr] items-center gap-5 bg-gold-l p-5 sm:p-6">
            <span className="px-slot bob-target grid h-20 w-20 place-items-center"><Sprite name="diamond" size={56} /></span>
            <span>
              <span className="block font-pixel text-2xl">Top Up & PPOB</span>
              <span className="mt-1 block text-sm text-ink-2">
                Diamond, voucher, pulsa, token PLN, e-wallet. Bayar QRIS, terkirim otomatis.
                {minTopup !== null && <> Mulai {formatRupiah(minTopup)}.</>}
              </span>
              <span className="mt-3 inline-flex items-center gap-2 font-pixel text-base text-grass-d group-hover:underline underline-offset-4">
                Pilih game <PixelIcon name="arrow" rotate={180} size={12} />
              </span>
            </span>
          </Link>
        </div>
      </section>

      {/* ── Category hotbar (real categories with real counts) ── */}
      {categories.length > 0 && (
        <section className="container mx-auto mt-20 px-4" aria-labelledby="kategori-title">
          <h2 id="kategori-title" className="px-title text-3xl">Isi inventory</h2>
          <p className="mt-2 text-ink-2">Pilih kategori produk Minecraft dan jasa.</p>
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map(cat => (
              <li key={cat.id}>
                <Link href={`/shop?category=${cat.slug}`} className="px-slot hover-bob flex h-full flex-col items-center gap-2 p-4 text-center">
                  <span className="bob-target"><Sprite name={spriteForCategory(cat.name)} size={44} /></span>
                  <span className="font-pixel text-base leading-tight">{cat.name}</span>
                  <span className="text-xs text-ink-2">{cat._count.products} item</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Services (always available via WhatsApp) ── */}
      <div className="container mx-auto mt-20 px-4">
        <ServiceShowcase />
      </div>

      {/* ── Featured products (only once the shop has products) ── */}
      {featured.length > 0 && (
        <section className="container mx-auto mt-20 px-4" aria-labelledby="unggulan-title">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="unggulan-title" className="px-title text-3xl">Item pilihan</h2>
              <p className="mt-2 text-ink-2">Produk unggulan dan yang terbaru masuk toko.</p>
            </div>
            <Link href="/shop" className="px-btn px-btn-cream px-btn-sm">Semua produk <PixelIcon name="arrow" rotate={180} size={10} /></Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 xl:grid-cols-4">
            {featured.map(p => <ProductCard key={p.id} product={{ ...p, stock: p.stock ?? -1 }} />)}
          </div>
        </section>
      )}

      {/* ── Popular top-up games ── */}
      {popularGames.length > 0 && (
        <section className="mt-20 border-y-[3px] border-ink bg-panel-2 py-14" aria-labelledby="game-title">
          <div className="container mx-auto px-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="game-title" className="px-title text-3xl">Top up yang paling sering dicari</h2>
                <p className="mt-2 text-ink-2">Masukkan ID, pilih nominal, scan QRIS.</p>
              </div>
              <Link href="/topup" className="px-btn px-btn-cream px-btn-sm">Semua game <PixelIcon name="arrow" rotate={180} size={10} /></Link>
            </div>
            <ul className="mt-8 grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-8">
              {popularGames.map(g => (
                <li key={g.brand}>
                  <Link href={`/topup/${slugifyBrand(g.brand)}`} className="group block">
                    <span className="px-slot relative block aspect-square overflow-hidden">
                      {g.imageUrl ? (
                        <Image src={g.imageUrl} alt="" fill sizes="(max-width: 640px) 33vw, 12vw" className="object-cover transition-transform duration-200 group-hover:scale-105" />
                      ) : (
                        <PixelCover kind="diamond" ratio="1/1" className="h-full w-full" />
                      )}
                    </span>
                    <span className="mt-2 block text-center font-pixel text-sm leading-tight group-hover:underline underline-offset-4">{g.title || g.brand}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── How buying works: the two flows differ, so show both honestly ── */}
      <section className="container mx-auto mt-20 px-4" aria-labelledby="cara-title">
        <h2 id="cara-title" className="px-title text-3xl">Cara belinya beda, ini bedanya</h2>
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div className="px-panel p-6">
            <div className="flex items-center gap-3">
              <Sprite name="diamond" size={36} />
              <h3 className="font-pixel text-2xl">Top Up & PPOB</h3>
            </div>
            <ol className="mt-5 space-y-4">
              {[
                ['Masukkan ID game atau nomor tujuan', 'Untuk game tertentu, nickname bisa dicek dulu supaya tidak salah kirim.'],
                ['Pilih nominal dan bayar QRIS', 'Bisa pakai GoPay, OVO, DANA, ShopeePay, atau m-banking. QR berlaku 15 menit.'],
                ['Terkirim otomatis', 'Umumnya 5 detik sampai 5 menit. Status bisa dicek di Lacak Pesanan.'],
              ].map(([t, d], i) => (
                <li key={t} className="grid grid-cols-[auto_1fr] gap-3">
                  <span className="px-slot grid h-10 w-10 place-items-center font-pixel text-lg">{i + 1}</span>
                  <span><span className="block font-semibold">{t}</span><span className="text-sm text-ink-2">{d}</span></span>
                </li>
              ))}
            </ol>
          </div>
          <div className="px-panel p-6">
            <div className="flex items-center gap-3">
              <Sprite name="chestGold" size={36} />
              <h3 className="font-pixel text-2xl">Produk Minecraft & jasa</h3>
            </div>
            <ol className="mt-5 space-y-4">
              {[
                ['Pilih produk atau jasa', 'Hosting, skin, addon, Realms, website, atau desain. Bisa tanya dulu sebelum pesan.'],
                ['Checkout & bayar QRIS di web', 'Bayar penuh, DP 50%, atau konsultasi dulu agar admin menentukan harga.'],
                ['Pantau di halaman pesanan', 'Chat admin, pelunasan, dan file hasil dikirim langsung di halaman pesananmu.'],
              ].map(([t, d], i) => (
                <li key={t} className="grid grid-cols-[auto_1fr] gap-3">
                  <span className="px-slot grid h-10 w-10 place-items-center font-pixel text-lg">{i + 1}</span>
                  <span><span className="block font-semibold">{t}</span><span className="text-sm text-ink-2">{d}</span></span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── Buyer Reviews ── */}
      {homeReviews.length > 0 && (
        <section className="container mx-auto mt-20 px-4" aria-labelledby="ulasan-title">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="ulasan-title" className="px-title text-3xl">Kata pembeli</h2>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-ink-2">
                <Stars value={reviewSummary.avg} size={16} />
                <span className="font-semibold text-ink">{reviewSummary.avg.toFixed(1).replace('.', ',')}/5</span>
                <span>dari {reviewSummary.count} ulasan terverifikasi.</span>
              </p>
            </div>
            <Link href="/shop" className="px-btn px-btn-cream px-btn-sm">
              Belanja di toko <PixelIcon name="arrow" rotate={180} size={10} />
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {homeReviews.map((r) => (
              <article key={r.id} className="px-panel flex flex-col justify-between gap-3 p-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Stars value={r.rating} size={14} />
                    <span className="text-xs text-ink-2">{r.name}</span>
                  </div>
                  <p className="line-clamp-3 text-sm leading-relaxed text-ink">
                    &ldquo;{r.comment}&rdquo;
                  </p>
                </div>
                <div className="border-t-2 border-dashed border-ink/20 pt-2.5 text-xs">
                  <Link href={r.productHref} className="font-semibold text-grass-d hover:underline underline-offset-4">
                    {r.productTitle}{r.variant ? ` (${r.variant})` : ''} &rarr;
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ── Community ── */}
      <section className="container mx-auto mt-20 px-4" aria-labelledby="komunitas-title">
        <div className="px-panel grid items-center gap-6 bg-grass-d p-6 text-white md:grid-cols-[1fr_auto] md:p-8">
          <div>
            <h2 id="komunitas-title" className="px-title text-3xl text-white" style={{ textShadow: '3px 3px 0 #1D4A0C' }}>Main bareng komunitas EterShop</h2>
            <p className="mt-2 max-w-xl text-[#E8F5DF]">Info promo, testimoni pembeli, dan tanya jawab seputar server Minecraft ada di Discord dan grup WhatsApp.</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <a href="https://dsc.gg/etershop" target="_blank" rel="noopener noreferrer" className="px-btn px-btn-gold"><PixelIcon name="chat" size={16} /> Gabung Discord</a>
            <a href="https://bit.ly/EterShopGrupWa" target="_blank" rel="noopener noreferrer" className="px-btn px-btn-cream"><PixelIcon name="phone" size={16} /> Grup WhatsApp</a>
          </div>
        </div>
      </section>
    </div>
  )
}
