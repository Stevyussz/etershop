import Link from 'next/link'
import prisma from '@/lib/prisma'
import { ProductCard } from '@/components/product/ProductCard'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite } from '@/components/pixel/PixelArt'

export const dynamic = 'force-dynamic'

export default async function SearchPage(props: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await props.searchParams
  const query = q?.trim() ?? ''

  let products: any[] = []
  let failed = false
  if (query) {
    try {
      products = await prisma.product.findMany({
        where: {
          isActive: true,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { category: { name: { contains: query, mode: 'insensitive' } } },
          ],
        },
        include: { category: true },
        orderBy: { isFeatured: 'desc' },
      })
    } catch {
      failed = true
    }
  }

  return (
    <div className="container mx-auto px-4 pt-14">
      <p className="mb-3 flex items-center gap-2 font-pixel text-base text-grass-d">
        <PixelIcon name="search" size={14} /> Pencarian
      </p>
      <h1 className="px-title px-title-shadow text-4xl sm:text-5xl">
        {query ? <>Hasil untuk &ldquo;{query}&rdquo;</> : 'Cari item'}
      </h1>

      <form role="search" className="mt-6 flex max-w-xl items-center gap-4">
        <label htmlFor="q" className="sr-only">Kata kunci</label>
        <input id="q" name="q" defaultValue={query} placeholder="Contoh: skin, hosting, addon" className="px-input" />
        <button type="submit" className="px-btn">Cari</button>
      </form>
      <p className="mt-4 text-sm text-ink-2">
        Mau top up game?{' '}
        <Link href="/topup" className="font-semibold text-grass-d underline underline-offset-4">Cari di halaman Top Up</Link>
      </p>

      <div className="mt-10">
        {!query ? (
          <div className="px-flat flex flex-col items-center gap-3 px-6 py-14 text-center">
            <Sprite name="chest" size={80} />
            <p className="font-pixel text-xl">Ketik nama item</p>
            <p className="text-sm text-ink-2">Cari berdasarkan nama produk, deskripsi, atau kategori.</p>
          </div>
        ) : failed ? (
          <div className="px-flat flex flex-col items-center gap-3 bg-redstone-l px-6 py-14 text-center">
            <PixelIcon name="warning" size={40} className="text-redstone" />
            <p className="font-pixel text-xl">Pencarian gagal</p>
            <p className="text-sm text-ink-2">Server sedang sibuk. Coba lagi sebentar.</p>
          </div>
        ) : products.length === 0 ? (
          <div className="px-flat flex flex-col items-center gap-3 px-6 py-14 text-center">
            <Sprite name="chestOpen" size={80} />
            <p className="font-pixel text-xl">Tidak ketemu</p>
            <p className="text-sm text-ink-2">Coba kata lain, atau tanya admin kalau itemnya bisa dipesan custom.</p>
            <Link href="/shop" className="px-btn mt-2">Lihat semua produk</Link>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-ink-2" aria-live="polite">{products.length} item ditemukan</p>
            <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((p: any) => <ProductCard key={p.id} product={{ ...p, stock: p.stock ?? -1 }} />)}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
