import Link from 'next/link'
import type { Metadata } from 'next'
import prisma from '@/lib/prisma'
import { ProductCard } from '@/components/product/ProductCard'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite, spriteForCategory } from '@/components/pixel/PixelArt'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Toko Minecraft: Hosting, Skin, Addon, Realms & Jasa Website',
  description: 'Hosting server Minecraft, skin custom, addon, Realms, jasa website komunitas dan desain logo. Pesan langsung ke admin EterShop via WhatsApp.',
}

type SortKey = 'newest' | 'price_asc' | 'price_desc' | 'featured'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'featured', label: 'Unggulan' },
  { value: 'price_asc', label: 'Termurah' },
  { value: 'price_desc', label: 'Termahal' },
]

export default async function ShopPage(props: {
  searchParams: Promise<{ category?: string; sort?: string; min?: string; max?: string }>
}) {
  const searchParams = await props.searchParams
  const category = searchParams.category
  const sort = (SORT_OPTIONS.some(o => o.value === searchParams.sort) ? searchParams.sort : 'newest') as SortKey
  const minPrice = searchParams.min ? parseFloat(searchParams.min) : undefined
  const maxPrice = searchParams.max ? parseFloat(searchParams.max) : undefined

  const orderBy =
    sort === 'price_asc' ? { price: 'asc' as const } :
    sort === 'price_desc' ? { price: 'desc' as const } :
    sort === 'featured' ? { isFeatured: 'desc' as const } :
    { createdAt: 'desc' as const }

  let categories: any[] = []
  let products: any[] = []
  let loadFailed = false
  try {
    categories = await prisma.category.findMany({ orderBy: { name: 'asc' } })
    products = await prisma.product.findMany({
      where: {
        isActive: true,
        ...(category ? { category: { slug: category } } : {}),
        ...(minPrice !== undefined || maxPrice !== undefined
          ? { price: { ...(minPrice !== undefined ? { gte: minPrice } : {}), ...(maxPrice !== undefined ? { lte: maxPrice } : {}) } }
          : {}),
      },
      include: { category: true },
      orderBy,
    })
  } catch {
    loadFailed = true
  }
  const activeCategory = categories.find(c => c.slug === category)

  function buildHref(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams()
    const base = { category, sort: sort === 'newest' ? undefined : sort, min: searchParams.min, max: searchParams.max, ...overrides }
    Object.entries(base).forEach(([k, v]) => { if (v !== undefined && v !== '') params.set(k, v) })
    const qs = params.toString()
    return qs ? `/shop?${qs}` : '/shop'
  }

  return (
    <div>
      {/* Header: wooden shop sign */}
      <section className="container mx-auto px-4 pt-14">
        <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="mb-3 flex items-center gap-2 font-pixel text-base text-grass-d">
              <PixelIcon name="pickaxe" size={16} /> Produk & jasa Minecraft
            </p>
            <h1 className="px-title px-title-shadow text-4xl sm:text-5xl">
              {activeCategory ? activeCategory.name : 'Toko Minecraft'}
            </h1>
            <p className="mt-3 max-w-xl text-ink-2">
              Hosting server, skin custom, addon, Realms, sampai website komunitas. Masukkan ke keranjang, lalu pesan lewat WhatsApp. Admin bantu sampai beres.
            </p>
          </div>
          <div className="hidden items-end gap-3 md:flex" aria-hidden="true">
            <Sprite name="server" size={60} />
            <Sprite name="shirt" size={72} />
            <Sprite name="potion" size={60} />
            <Sprite name="monitor" size={72} />
          </div>
        </div>
      </section>

      {/* Category hotbar */}
      <nav aria-label="Kategori produk" className="container mx-auto mt-10 px-4">
        <ul className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1 py-2">
          <li>
            <Link
              href={buildHref({ category: undefined })}
              aria-current={!category ? 'page' : undefined}
              className="px-slot flex min-h-14 items-center gap-2 whitespace-nowrap px-4 font-pixel text-base"
            >
              <PixelIcon name="grid" size={16} /> Semua
            </Link>
          </li>
          {categories.map(cat => (
            <li key={cat.id}>
              <Link
                href={buildHref({ category: cat.slug })}
                aria-current={category === cat.slug ? 'page' : undefined}
                className="px-slot flex min-h-14 items-center gap-2 whitespace-nowrap px-4 font-pixel text-base"
              >
                <Sprite name={spriteForCategory(cat.name)} size={24} /> {cat.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="container mx-auto mt-8 px-4">
        {/* Toolbar */}
        <div className="px-flat flex flex-col gap-4 bg-panel-2 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-ink-2" id="sort-label">Urutkan</span>
            <ul className="flex flex-wrap gap-3" aria-labelledby="sort-label">
              {SORT_OPTIONS.map(opt => (
                <li key={opt.value}>
                  <Link
                    href={buildHref({ sort: opt.value === 'newest' ? undefined : opt.value })}
                    aria-current={sort === opt.value ? 'true' : undefined}
                    className={`px-btn px-btn-sm ${sort === opt.value ? 'px-btn-gold' : 'px-btn-cream'}`}
                  >
                    {opt.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <form action="/shop" className="flex flex-wrap items-end gap-3">
            {category && <input type="hidden" name="category" value={category} />}
            {sort !== 'newest' && <input type="hidden" name="sort" value={sort} />}
            <div>
              <label htmlFor="min" className="mb-1.5 block text-xs font-semibold text-ink-2">Harga min (Rp)</label>
              <input id="min" name="min" type="number" inputMode="numeric" min={0} defaultValue={searchParams.min} placeholder="0" className="px-input min-h-10 w-32 py-1.5 text-sm" />
            </div>
            <div>
              <label htmlFor="max" className="mb-1.5 block text-xs font-semibold text-ink-2">Harga maks (Rp)</label>
              <input id="max" name="max" type="number" inputMode="numeric" min={0} defaultValue={searchParams.max} placeholder="500000" className="px-input min-h-10 w-32 py-1.5 text-sm" />
            </div>
            <button type="submit" className="px-btn px-btn-sm">Terapkan</button>
            {(searchParams.min || searchParams.max) && (
              <Link href={buildHref({ min: undefined, max: undefined })} className="min-h-10 content-center text-sm text-ink-2 underline underline-offset-4 hover:text-ink">
                Reset harga
              </Link>
            )}
          </form>
        </div>

        <p className="mt-6 text-sm text-ink-2" aria-live="polite">
          {loadFailed ? '' : `${products.length} produk`}
        </p>

        {loadFailed ? (
          <div className="px-flat mt-4 flex flex-col items-center gap-4 bg-redstone-l px-6 py-14 text-center">
            <PixelIcon name="warning" size={40} className="text-redstone" />
            <p className="font-pixel text-xl">Gagal memuat produk</p>
            <p className="max-w-md text-sm text-ink-2">Server sedang sibuk. Muat ulang halaman sebentar lagi, atau tanya stok langsung ke admin.</p>
            <a href="https://wa.me/c/6285175224481" target="_blank" rel="noopener noreferrer" className="px-btn">Tanya admin</a>
          </div>
        ) : products.length === 0 ? (
          <div className="px-flat mt-4 flex flex-col items-center gap-4 px-6 py-14 text-center">
            <Sprite name="chestOpen" size={96} />
            <p className="font-pixel text-xl">Peti ini masih kosong</p>
            <p className="max-w-md text-sm text-ink-2">Belum ada produk yang cocok dengan filter ini. Coba kategori lain atau hapus filter harga.</p>
            <Link href="/shop" className="px-btn">Lihat semua produk</Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((p: any) => (
              <ProductCard key={p.id} product={{ ...p, stock: p.stock ?? -1 }} />
            ))}
          </div>
        )}

        {/* Custom order prompt: real channel, no claims */}
        <aside className="px-panel mt-16 grid items-center gap-6 bg-gold-l p-6 md:grid-cols-[auto_1fr_auto]">
          <Sprite name="brush" size={64} />
          <div>
            <h2 className="font-pixel text-2xl">Butuh yang custom?</h2>
            <p className="mt-1 text-sm text-ink-2">Skin remake, addon khusus server, intro 3D, atau website komunitas sesuai tema. Ceritakan idenya, admin kirim estimasi harga.</p>
          </div>
          <a href="https://wa.me/6285175224481?text=Halo%20EterShop%2C%20saya%20mau%20pesan%20custom%3A%20" target="_blank" rel="noopener noreferrer" className="px-btn">
            <PixelIcon name="chat" size={16} /> Chat admin
          </a>
        </aside>
      </div>
    </div>
  )
}
