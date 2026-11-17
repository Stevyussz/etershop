/**
 * Internal preview of the shop catalog with dummy products (for promo videos and design review).
 * Disabled unless ENABLE_MOCKUPS=1; returns 404 in production. Nothing is read from or written to the database.
 *
 * Dummy rules: no fake sold counts and no fake discounts, because these screens appear in public promos.
 */
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProductCard, type CardProduct } from '@/components/product/ProductCard'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite, spriteForCategory } from '@/components/pixel/PixelArt'
import { PageHero } from '@/components/pixel/PageHero'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Pratinjau katalog', robots: { index: false, follow: false } }

const CATEGORIES = [
  { slug: 'hosting', name: 'Hosting' },
  { slug: 'skin', name: 'Skin' },
  { slug: 'addon', name: 'Addon' },
  { slug: 'realms', name: 'Realms' },
  { slug: 'website', name: 'Website' },
  { slug: 'desain', name: 'Desain' },
]

// Preview of promo visuals: d1 flash sale, d3/d4 low stock (dummy data, preview only).
// d2 mirrors the live product (Minecraft Skin Design). Other prices are placeholders: replace with the real price list before publishing anything that shows them.
const PRODUCTS: CardProduct[] = [
  { id: 'd1', title: 'Server Hosting Minecraft Standard', price: 25000, originalPrice: 40000, flashSaleEndsAt: new Date(Date.now() + 5 * 3600000 + 14 * 60000).toISOString(), imageUrl: '/covers/hosting-minecraft.png', isFeatured: true, stock: -1, category: { name: 'Hosting', slug: 'hosting' } },
  { id: 'd2', title: 'Minecraft Skin Design', price: 20000, originalPrice: 30000, imageUrl: '/covers/skin-minecraft.png', isFeatured: true, stock: -1, category: { name: 'Skin', slug: 'skin' } },
  { id: 'd3', title: 'Addon Minecraft Custom', price: 30000, imageUrl: '/covers/addon-minecraft.png', isFeatured: false, stock: 2, category: { name: 'Addon', slug: 'addon' } },
  { id: 'd4', title: 'Minecraft Realms Basic / Plus', price: 45000, imageUrl: '/covers/realms.png', isFeatured: false, stock: 1, category: { name: 'Realms', slug: 'realms' } },
  { id: 'd5', title: 'Jasa Bikin Website Komunitas', price: 150000, imageUrl: '/covers/jasa-website.png', isFeatured: false, stock: -1, category: { name: 'Website', slug: 'website' } },
  { id: 'd6', title: 'Desain Logo & Banner YouTube', price: 20000, imageUrl: '/covers/desain-logo-banner.png', isFeatured: false, stock: -1, category: { name: 'Desain', slug: 'desain' } },
  { id: 'd7', title: 'Intro Animasi 3D Minecraft', price: 35000, imageUrl: '/covers/intro-animasi-3d.png', isFeatured: false, stock: -1, category: { name: 'Desain', slug: 'desain' } },
  { id: 'd8', title: 'Jasa Setup Server Minecraft', price: 25000, imageUrl: '/covers/jasa-setup-server.png', isFeatured: false, stock: -1, category: { name: 'Hosting', slug: 'hosting' } },
]

export default function ShopPreview() {
  if (process.env.ENABLE_MOCKUPS !== '1') notFound()
  return (
    <div>
      <PageHero kicker="Produk & jasa Minecraft" icon="pickaxe" title="Toko Minecraft" sprites={['server', 'shirt', 'potion', 'monitor']}>
        Hosting server, skin custom, addon, Realms, sampai website komunitas. Checkout dan bayar QRIS langsung di web, jasa bisa DP 50%.
      </PageHero>
      <div className="container mx-auto mt-10 px-4">
        <nav aria-label="Kategori produk" className="-mx-1 mb-5">
          <ul className="no-scrollbar flex gap-3 overflow-x-auto px-1 py-1">
            <li><span aria-current="page" className="px-slot flex min-h-11 items-center whitespace-nowrap px-3.5 text-sm font-bold">Semua</span></li>
            {CATEGORIES.map(c => (
              <li key={c.slug}>
                <span className="px-slot flex min-h-11 items-center gap-2 whitespace-nowrap px-3.5 text-sm font-bold">
                  <Sprite name={spriteForCategory(c.name)} size={18} /> {c.name}
                </span>
              </li>
            ))}
          </ul>
        </nav>
        <div className="px-flat flex flex-col gap-4 bg-panel-2 p-3 md:flex-row md:items-center md:justify-between">
          <div className="relative md:w-72">
            <input readOnly placeholder="Cari di Toko Minecraft" className="px-input min-h-10 py-1.5 pl-10 text-sm" />
            <PixelIcon name="search" size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2" />
          </div>
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
            <span className="shrink-0 text-sm font-semibold text-ink-2">Urutkan</span>
            <ul className="flex gap-2">
              {['Terbaru', 'Terlaris', 'Harga terendah'].map((l, i) => (
                <li key={l}><span className={`px-btn px-btn-sm whitespace-nowrap ${i === 0 ? 'px-btn-gold' : 'px-btn-cream'}`}>{l}</span></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-4 text-sm text-ink-2"><strong className="text-ink">{PRODUCTS.length}</strong> produk</div>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 xl:grid-cols-4">
          {PRODUCTS.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </div>
    </div>
  )
}
