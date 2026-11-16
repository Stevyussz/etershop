'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useWishlistStore } from '@/lib/wishlistStore'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { spriteForCategory } from '@/components/pixel/PixelArt'
import { PixelCover } from '@/components/pixel/PixelCover'
import { formatRupiah } from '@/lib/utils'
import { priceRange, discountPercent, shortCount } from '@/lib/product'
import { useMounted } from '@/lib/useMounted'

export interface CardProduct {
  id: string
  title: string
  description?: string
  price: number
  originalPrice?: number | null
  imageUrl?: string | null
  isFeatured: boolean
  stock: number
  soldCount?: number | null
  variantsJson?: string | null
  category: { name: string; slug: string }
}

/** Marketplace-style product card: square image, two-line title, price, sold count. */
export function ProductCard({ product }: { product: CardProduct }) {
  const toggle = useWishlistStore(s => s.toggle)
  const mounted = useMounted()
  const storedWish = useWishlistStore(s => s.has(product.id))
  const isWishlisted = mounted && storedWish

  const range = priceRange(product)
  const discount = range.hasVariants ? 0 : discountPercent(product.price, product.originalPrice)
  const isOutOfStock = product.stock === 0
  const sold = product.soldCount ?? 0
  const href = `/product/${product.id}`

  return (
    <article className={`px-panel hover-bob group relative flex flex-col ${isOutOfStock ? 'opacity-80' : ''}`}>
      <Link href={href} className="relative block aspect-video overflow-hidden border-b-[3px] border-ink bg-slot">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            style={{ imageRendering: 'pixelated' }}
            unoptimized={!product.imageUrl.startsWith('/')}
          />
        ) : (
          <PixelCover kind={spriteForCategory(`${product.category.name} ${product.title}`)} ratio="16/9" className="h-full w-full transition-transform duration-300 group-hover:scale-105" />
        )}
        <span className="absolute left-2 top-2 flex flex-col items-start gap-1.5">
          {product.isFeatured && <span className="px-chip bg-gold font-sans text-[11px] font-bold"><PixelIcon name="crown" size={10} /> Unggulan</span>}
          {discount > 0 && <span className="px-chip bg-redstone font-sans text-[11px] font-bold text-white">-{discount}%</span>}
        </span>
        {isOutOfStock && (
          <span className="absolute inset-x-0 bottom-0 bg-[#2E2216]/80 py-1.5 text-center text-xs font-bold text-white">Stok habis</span>
        )}
        <span className="sr-only">{product.title}</span>
      </Link>

      <button
        type="button"
        onClick={() => toggle(product.id)}
        aria-pressed={isWishlisted}
        aria-label={isWishlisted ? `Hapus ${product.title} dari wishlist` : `Simpan ${product.title} ke wishlist`}
        className="absolute right-2 top-2 grid h-10 w-10 place-items-center bg-panel/90"
        style={{ boxShadow: '0 0 0 2px #2E2216' }}
      >
        <PixelIcon name={isWishlisted ? 'heart' : 'heartOutline'} size={16} className={isWishlisted ? 'text-redstone' : 'text-ink'} />
      </button>

      <Link href={href} className="flex flex-1 flex-col gap-1.5 p-3" tabIndex={-1} aria-hidden="true">
        <h3 className="line-clamp-2 min-h-[2.5em] text-sm font-bold leading-snug group-hover:underline underline-offset-2">{product.title}</h3>
        <p className="mt-auto leading-none">
          {range.hasVariants && range.min !== range.max && <span className="mr-1 text-xs font-semibold text-ink-2">mulai</span>}
          <span className="text-lg font-extrabold text-ink tabular">{formatRupiah(range.min)}</span>
        </p>
        {discount > 0 && <p className="text-xs text-ink-2 line-through tabular">{formatRupiah(product.originalPrice!)}</p>}
        <p className="flex items-center justify-between gap-2 text-xs text-ink-2">
          <span className="truncate">{product.category.name}</span>
          {sold > 0 && <span className="shrink-0">{shortCount(sold)} terjual</span>}
        </p>
        {product.stock > 0 && product.stock <= 5 && <p className="text-xs font-bold text-redstone">Sisa {product.stock}</p>}
      </Link>
    </article>
  )
}
