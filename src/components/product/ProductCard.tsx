'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { useWishlistStore } from '@/lib/wishlistStore'
import { useCartStore } from '@/lib/store'
import { achievement } from '@/lib/toastStore'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite, spriteForCategory } from '@/components/pixel/PixelArt'
import { PixelCover } from '@/components/pixel/PixelCover'
import { formatRupiah } from '@/lib/utils'

interface Product {
  id: string
  title: string
  description: string
  price: number
  originalPrice?: number | null
  imageUrl?: string | null
  isFeatured: boolean
  stock: number
  category: { name: string; slug: string }
}

export function ProductCard({ product, showQuickAdd = true }: { product: Product; showQuickAdd?: boolean }) {
  const toggle = useWishlistStore(s => s.toggle)
  const isWishlisted = useWishlistStore(s => s.has(product.id))
  const addItem = useCartStore(s => s.addItem)
  const [added, setAdded] = useState(false)

  const discount = product.originalPrice && product.originalPrice > product.price
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0
  const isOutOfStock = product.stock === 0
  const sprite = spriteForCategory(`${product.category.name} ${product.title}`)
  const href = `/product/${product.id}`

  const handleQuickAdd = () => {
    if (isOutOfStock) return
    addItem({ id: product.id, title: product.title, price: product.price, imageUrl: product.imageUrl ?? null })
    setAdded(true)
    achievement({ title: 'Masuk keranjang', detail: product.title, sprite })
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <article className="px-panel hover-bob group flex flex-col">
      <Link href={href} className="relative block aspect-video w-full overflow-hidden bg-slot" tabIndex={-1} aria-hidden="true">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <PixelCover kind={sprite} ratio="16/9" className="h-full w-full transition-transform duration-300 group-hover:scale-105" />
        )}
        <div className="absolute left-3 top-3 flex flex-col items-start gap-2">
          {product.isFeatured && (
            <span className="px-chip bg-gold"><PixelIcon name="crown" size={12} /> Unggulan</span>
          )}
          {discount > 0 && (
            <span className="px-chip bg-redstone font-sans font-bold text-white">-{discount}%</span>
          )}
          {isOutOfStock && <span className="px-chip bg-slot">Stok habis</span>}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2 border-t-[3px] border-ink p-4">
        <p className="flex items-center gap-2 text-xs font-semibold text-ink-2">
          <Sprite name={sprite} size={16} /> {product.category.name}
        </p>
        <h3 className="text-lg font-extrabold leading-snug">
          <Link href={href} className="hover:underline underline-offset-4">
            {product.title}
          </Link>
        </h3>
        <p className="line-clamp-2 flex-1 text-sm leading-relaxed text-ink-2">{product.description}</p>

        <div className="mt-1 flex items-end justify-between gap-2">
          <div>
            <p className="font-sans font-extrabold text-2xl leading-none text-ink tabular">{formatRupiah(product.price)}</p>
            {discount > 0 && (
              <p className="mt-1 text-xs text-ink-2 line-through tabular">{formatRupiah(product.originalPrice!)}</p>
            )}
          </div>
          {product.stock > 0 && product.stock <= 5 && (
            <span className="px-chip bg-redstone-l font-sans font-bold text-redstone">Sisa {product.stock}</span>
          )}
        </div>

        <div className="mt-3 flex gap-3">
          {showQuickAdd && (
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={isOutOfStock}
              className={`px-btn flex-1 ${added ? 'px-btn-gold' : ''}`}
            >
              {isOutOfStock ? 'Stok habis' : added ? (<><PixelIcon name="check" size={14} /> Masuk!</>) : (<><PixelIcon name="cart" size={16} /> Keranjang</>)}
            </button>
          )}
          <button
            type="button"
            onClick={() => toggle(product.id)}
            aria-pressed={isWishlisted}
            aria-label={isWishlisted ? `Hapus ${product.title} dari wishlist` : `Simpan ${product.title} ke wishlist`}
            className="px-btn px-btn-cream px-btn-icon"
          >
            <PixelIcon name={isWishlisted ? 'heart' : 'heartOutline'} size={18} className={isWishlisted ? 'text-redstone' : ''} />
          </button>
        </div>
      </div>
    </article>
  )
}
