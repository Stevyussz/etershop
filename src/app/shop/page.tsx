import Link from 'next/link'
import type { Metadata } from 'next'
import prisma from '@/lib/prisma'
import { ProductCard, type CardProduct } from '@/components/product/ProductCard'
import { ratingsFor } from '@/lib/reviews'
import { ADMIN_WA_CATALOG, SITE_URL, waLink } from '@/lib/site'
import { productPath } from '@/lib/productSlug'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite, spriteForCategory } from '@/components/pixel/PixelArt'
import { PageHero } from '@/components/pixel/PageHero'
import { ServiceShowcase } from '@/components/pixel/ServiceShowcase'
import { AskButton } from '@/components/chat/AskDialog'

export const revalidate = 60

export async function generateMetadata(props: { searchParams: Promise<{ category?: string; q?: string; sort?: string }> }): Promise<Metadata> {
  const { category, q, sort } = await props.searchParams
  let catName: string | null = null
  if (category) {
    try { catName = (await prisma.category.findUnique({ where: { slug: category }, select: { name: true } }))?.name ?? null } catch {}
  }
  const title = catName ? `${catName} Minecraft Murah` : 'Toko Minecraft: Hosting, Skin, Addon, Realms & Jasa Website'
  return {
    title,
    description: catName
      ? `Beli ${catName.toLowerCase()} Minecraft di EterShop. Harga jelas, bayar QRIS langsung di web, jasa bisa DP 50%, dan hasil dikirim lewat halaman pesanan.`
      : 'Toko Minecraft EterShop: hosting server Minecraft, skin custom, addon, Realms, jasa setup server, website komunitas dan desain logo. Bayar QRIS, jasa bisa DP 50%.',
    alternates: { canonical: catName ? `/shop?category=${encodeURIComponent(category!)}` : '/shop' },
    // Search results and sorted copies of the catalog should not compete with the main pages
    ...(q || sort ? { robots: { index: false, follow: true } } : {}),
  }
}

type SortKey = 'newest' | 'sold' | 'price_asc' | 'price_desc'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'sold', label: 'Terlaris' },
  { value: 'price_asc', label: 'Harga terendah' },
  { value: 'price_desc', label: 'Harga tertinggi' },
]

export default async function ShopPage(props: {
  searchParams: Promise<{ category?: string; sort?: string; min?: string; max?: string; q?: string }>
}) {
  const searchParams = await props.searchParams
  const category = searchParams.category
  const sort = (SORT_OPTIONS.some(o => o.value === searchParams.sort) ? searchParams.sort : 'newest') as SortKey
  const minPrice = searchParams.min ? parseFloat(searchParams.min) : undefined
  const maxPrice = searchParams.max ? parseFloat(searchParams.max) : undefined
  const q = searchParams.q?.trim() || ''

  const orderBy =
    sort === 'price_asc' ? [{ price: 'asc' as const }] :
    sort === 'price_desc' ? [{ price: 'desc' as const }] :
    sort === 'sold' ? [{ soldCount: 'desc' as const }, { isFeatured: 'desc' as const }] :
    [{ isFeatured: 'desc' as const }, { createdAt: 'desc' as const }]

  let categories: { id: string; name: string; slug: string; _count: { products: number } }[] = []
  let products: CardProduct[] = []
  let loadFailed = false
  try {
    const [c, p] = await Promise.all([
      prisma.category.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { products: { where: { isActive: true } } } } },
      }),
      prisma.product.findMany({
        where: {
          isActive: true,
          ...(category ? { category: { slug: category } } : {}),
          ...(q ? { OR: [{ title: { contains: q, mode: 'insensitive' as const } }, { description: { contains: q, mode: 'insensitive' as const } }] } : {}),
          ...(minPrice !== undefined || maxPrice !== undefined
            ? { price: { ...(minPrice !== undefined ? { gte: minPrice } : {}), ...(maxPrice !== undefined ? { lte: maxPrice } : {}) } }
            : {}),
        },
        include: { category: true },
        orderBy,
      }),
    ])
    categories = c
    const ratings = await ratingsFor(p.map((x) => x.id))
    products = p.map((x) => ({ ...x, stock: x.stock ?? -1, rating: ratings[x.id] }))
  } catch {
    loadFailed = true
  }
  const activeCategory = categories.find(c => c.slug === category)
  const totalActive = categories.reduce((n, c) => n + c._count.products, 0)
  const isFiltered = !!(category || searchParams.min || searchParams.max || q)
  const shopIsEmpty = !loadFailed && totalActive === 0 && !isFiltered

  function buildHref(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams()
    const base = { category, sort: sort === 'newest' ? undefined : sort, min: searchParams.min, max: searchParams.max, q: q || undefined, ...overrides }
    Object.entries(base).forEach(([k, v]) => { if (v !== undefined && v !== '') params.set(k, v) })
    const qs = params.toString()
    return qs ? `/shop?${qs}` : '/shop'
  }

  const shopJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: activeCategory ? `${activeCategory.name} Minecraft` : 'Toko Minecraft EterShop',
    url: `${SITE_URL}${activeCategory ? `/shop?category=${encodeURIComponent(activeCategory.slug)}` : '/shop'}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.slice(0, 24).map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: p.title,
        url: `${SITE_URL}${productPath(p)}`,
      })),
    },
  }

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(shopJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <PageHero kicker="Produk & jasa Minecraft" icon="pickaxe" title={activeCategory ? activeCategory.name : 'Toko Minecraft'} sprites={['server', 'shirt', 'potion', 'monitor']}>
        Hosting server, skin custom, addon, Realms, sampai website komunitas. Checkout dan bayar QRIS langsung di sini, jasa bisa DP 50% atau konsultasi dulu.
      </PageHero>

      <div className="container mx-auto mt-10 px-4">
        {shopIsEmpty ? (
          <ServiceShowcase heading="Pesan langsung ke admin" sub="Katalog produk sedang diperbarui. Semua layanan ini tetap bisa dipesan sekarang: chat admin lewat Tanya dulu atau WhatsApp." />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[15rem_1fr]">
            {/* ── Sidebar filters (desktop) ── */}
            <aside className="hidden lg:block" aria-label="Filter produk">
              <div className="sticky top-24 space-y-6">
                <nav className="px-panel p-4" aria-labelledby="kat-title">
                  <h2 id="kat-title" className="mb-3 flex items-center gap-2 font-pixel text-lg"><PixelIcon name="grid" size={14} /> Kategori</h2>
                  <ul className="space-y-1.5">
                    <li>
                      <Link href={buildHref({ category: undefined })} aria-current={!category ? 'page' : undefined} className={`flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 text-sm font-semibold transition-colors ${!category ? 'bg-grass-d text-white' : 'text-ink-2 hover:bg-panel-2 hover:text-ink'}`}>
                        Semua produk <span className={`text-xs tabular ${!category ? 'text-white/80' : 'text-ink-3'}`}>{totalActive}</span>
                      </Link>
                    </li>
                    {categories.map(c => (
                      <li key={c.id}>
                        <Link href={buildHref({ category: c.slug })} aria-current={category === c.slug ? 'page' : undefined} className={`flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors ${category === c.slug ? 'bg-grass-d text-white' : 'text-ink-2 hover:bg-panel-2 hover:text-ink'}`}>
                          <Sprite name={spriteForCategory(c.name)} size={18} />
                          <span className="flex-1 truncate">{c.name}</span>
                          <span className={`text-xs tabular ${category === c.slug ? 'text-white/80' : 'text-ink-3'}`}>{c._count.products}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>

                <form action="/shop" className="px-panel space-y-3 p-4">
                  <h2 className="flex items-center gap-2 font-pixel text-lg"><PixelIcon name="coin" size={14} /> Rentang harga</h2>
                  {category && <input type="hidden" name="category" value={category} />}
                  {sort !== 'newest' && <input type="hidden" name="sort" value={sort} />}
                  {q && <input type="hidden" name="q" value={q} />}
                  <div>
                    <label htmlFor="min" className="mb-1 block text-xs font-semibold text-ink-2">Minimum (Rp)</label>
                    <input id="min" name="min" type="number" inputMode="numeric" min={0} defaultValue={searchParams.min} placeholder="0" className="px-input min-h-10 py-1.5 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="max" className="mb-1 block text-xs font-semibold text-ink-2">Maksimum (Rp)</label>
                    <input id="max" name="max" type="number" inputMode="numeric" min={0} defaultValue={searchParams.max} placeholder="500000" className="px-input min-h-10 py-1.5 text-sm" />
                  </div>
                  <button type="submit" className="px-btn px-btn-sm w-full">Terapkan</button>
                  {(searchParams.min || searchParams.max) && (
                    <Link href={buildHref({ min: undefined, max: undefined })} className="block text-center text-sm text-ink-2 underline underline-offset-4 hover:text-ink">Reset harga</Link>
                  )}
                </form>

                <div className="px-panel bg-gold-l p-4">
                  <Sprite name="brush" size={36} />
                  <p className="mt-2 font-pixel text-lg leading-tight">Butuh yang custom?</p>
                  <p className="mt-1 text-xs text-ink-2">Ceritakan idenya, admin kirim estimasi harga.</p>
                  <AskButton subject="Pesanan custom" label="Tanya admin" className="px-btn px-btn-sm mt-3 w-full" />
                  <a href={waLink("Halo EterShop, saya mau pesan custom: ")} target="_blank" rel="noopener noreferrer" className="mt-2 block text-center text-xs font-semibold text-ink-2 underline underline-offset-4 hover:text-ink">atau lewat WhatsApp</a>
                </div>
              </div>
            </aside>

            {/* ── Main ── */}
            <div className="min-w-0">
              {/* Mobile categories */}
              <nav aria-label="Kategori produk" className="-mx-1 mb-5 lg:hidden">
                <ul className="no-scrollbar flex gap-3 overflow-x-auto px-1 py-1">
                  <li><Link href={buildHref({ category: undefined })} aria-current={!category ? 'page' : undefined} className="px-slot flex min-h-11 items-center whitespace-nowrap px-3.5 text-sm font-bold">Semua</Link></li>
                  {categories.map(c => (
                    <li key={c.id}>
                      <Link href={buildHref({ category: c.slug })} aria-current={category === c.slug ? 'page' : undefined} className="px-slot flex min-h-11 items-center gap-2 whitespace-nowrap px-3.5 text-sm font-bold">
                        <Sprite name={spriteForCategory(c.name)} size={18} /> {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              {/* Search + sort bar */}
              <div className="px-flat flex flex-col gap-4 bg-panel-2 p-3 md:flex-row md:items-center md:justify-between">
                <form action="/shop" role="search" className="relative md:w-72">
                  {category && <input type="hidden" name="category" value={category} />}
                  {sort !== 'newest' && <input type="hidden" name="sort" value={sort} />}
                  <label htmlFor="shop-q" className="sr-only">Cari di toko</label>
                  <input id="shop-q" name="q" defaultValue={q} placeholder="Cari di Toko Minecraft" className="px-input min-h-10 py-1.5 pl-10 text-sm" />
                  <PixelIcon name="search" size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2" />
                </form>
                <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
                  <span className="shrink-0 text-sm font-semibold text-ink-2" id="sort-label">Urutkan</span>
                  <ul className="flex gap-2" aria-labelledby="sort-label">
                    {SORT_OPTIONS.map(opt => (
                      <li key={opt.value}>
                        <Link href={buildHref({ sort: opt.value === 'newest' ? undefined : opt.value })} aria-current={sort === opt.value ? 'true' : undefined} className={`px-btn px-btn-sm whitespace-nowrap ${sort === opt.value ? 'px-btn-gold' : 'px-btn-cream'}`}>
                          {opt.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-ink-2" aria-live="polite">
                {!loadFailed && <span><strong className="text-ink">{products.length}</strong> produk{q ? <> untuk &ldquo;{q}&rdquo;</> : null}</span>}
                {isFiltered && <Link href="/shop" className="px-chip bg-panel font-sans text-xs font-bold hover:bg-slot">Hapus semua filter <PixelIcon name="close" size={8} /></Link>}
              </div>

              {loadFailed ? (
                <div className="px-flat mt-4 flex flex-col items-center gap-4 bg-redstone-l px-6 py-14 text-center">
                  <PixelIcon name="warning" size={40} className="text-redstone" />
                  <p className="font-pixel text-xl">Gagal memuat produk</p>
                  <p className="max-w-md text-sm text-ink-2">Server sedang sibuk. Muat ulang halaman sebentar lagi, atau tanya stok langsung ke admin.</p>
                  <a href={ADMIN_WA_CATALOG} target="_blank" rel="noopener noreferrer" className="px-btn">Tanya admin</a>
                </div>
              ) : products.length === 0 ? (
                <div className="px-flat mt-4 flex flex-col items-center gap-4 px-6 py-14 text-center">
                  <Sprite name="chestOpen" size={96} />
                  <p className="font-pixel text-xl">Tidak ada yang cocok</p>
                  <p className="max-w-md text-sm text-ink-2">Coba kata kunci lain, kategori lain, atau hapus filter harga.</p>
                  <Link href="/shop" className="px-btn">Lihat semua produk</Link>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 xl:grid-cols-4">
                  {products.map((p) => (
                    <ProductCard key={p.id} product={{ ...p, stock: p.stock ?? -1 }} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
