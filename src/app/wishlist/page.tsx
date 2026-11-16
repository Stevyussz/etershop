'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useWishlistStore } from '@/lib/wishlistStore'
import { ProductCard } from '@/components/product/ProductCard'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite } from '@/components/pixel/PixelArt'
import { getWishlistProducts } from './actions'
import { PageHero } from '@/components/pixel/PageHero'
import { useMounted } from '@/lib/useMounted'

type WishProduct = NonNullable<Awaited<ReturnType<typeof getWishlistProducts>>>[number]

export default function WishlistPage() {
  const mounted = useMounted()
  const storedIds = useWishlistStore(s => s.ids)
  const ids = mounted ? storedIds : []
  const clear = useWishlistStore(s => s.clear)
  const [products, setProducts] = useState<WishProduct[] | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const key = ids.join(',')

  useEffect(() => {
    let cancelled = false
    if (!mounted) return
    if (ids.length === 0) { setProducts([]); setState('ready'); return }
    setState('loading')
    getWishlistProducts(ids).then(res => {
      if (cancelled) return
      if (res === null) { setState('error'); return }
      setProducts(res)
      setState('ready')
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, mounted])

  const missing = state === 'ready' && products ? ids.length - products.length : 0

  return (
    <div>
    <PageHero kicker="Wishlist" icon="heart" title="Item incaranmu" sprites={["chestGold", "diamond", "gold"]}>
      Tersimpan di browser ini. Belum perlu login.
    </PageHero>
    <div className="container mx-auto px-4 pt-10">
      <div className="flex flex-wrap items-end justify-end gap-6">
        {ids.length > 0 && (
          <button type="button" onClick={clear} className="px-btn px-btn-cream px-btn-sm">
            <PixelIcon name="trash" size={12} /> Hapus semua
          </button>
        )}
      </div>

      <div className="mt-10" aria-live="polite">
        {state === 'loading' && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 xl:grid-cols-4" aria-busy="true">
            {Array.from({ length: Math.min(ids.length || 3, 6) }).map((_, i) => (
              <div key={i} className="px-flat"><div className="aspect-video animate-pulse bg-slot" /><div className="h-40 animate-pulse border-t-[3px] border-ink bg-panel-2" /></div>
            ))}
            <span className="sr-only">Memuat wishlist...</span>
          </div>
        )}

        {state === 'error' && (
          <div className="px-flat flex flex-col items-center gap-4 bg-redstone-l px-6 py-14 text-center">
            <PixelIcon name="warning" size={40} className="text-redstone" />
            <p className="font-pixel text-xl">Wishlist gagal dimuat</p>
            <p className="text-sm text-ink-2">Coba muat ulang halaman. Item yang kamu simpan tidak hilang.</p>
            <button type="button" onClick={() => location.reload()} className="px-btn"><PixelIcon name="refresh" size={14} /> Muat ulang</button>
          </div>
        )}

        {state === 'ready' && products && products.length === 0 && (
          <div className="px-flat flex flex-col items-center gap-4 px-6 py-14 text-center">
            <Sprite name="chestOpen" size={96} />
            <p className="font-pixel text-xl">{ids.length > 0 ? 'Item yang disimpan sudah tidak dijual' : 'Wishlist masih kosong'}</p>
            <p className="max-w-md text-sm text-ink-2">Tekan ikon hati di kartu produk untuk menyimpan item yang ingin kamu beli nanti.</p>
            <Link href="/shop" className="px-btn"><PixelIcon name="pickaxe" size={16} /> Buka Toko Minecraft</Link>
          </div>
        )}

        {state === 'ready' && products && products.length > 0 && (
          <>
            <p className="mb-4 text-sm text-ink-2">
              {products.length} item tersimpan{missing > 0 ? `, ${missing} sudah tidak tersedia` : ''}
            </p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 xl:grid-cols-4">
              {products.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </>
        )}
      </div>
    </div>
    </div>
  )
}
