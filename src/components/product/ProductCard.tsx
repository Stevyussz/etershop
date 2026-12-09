'use client'

import Image from 'next/image'
import Link from 'next/link'
import { productPath } from '@/lib/productSlug'
import { eterhostProductUrl } from '@/lib/site'
import { useWishlistStore } from '@/lib/wishlistStore'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { PixelStar } from '@/components/review/Stars'
import { spriteForCategory } from '@/components/pixel/PixelArt'
import { PixelCover } from '@/components/pixel/PixelCover'
import { formatRupiah } from '@/lib/utils'
import {
  parseVariants,
  priceRange,
  discountPercent,
  shortCount,
  stockLeft,
  isFlashActive,
  LOW_STOCK,
  HOT_DISCOUNT,
} from '@/lib/product'
import { FlameStrip, FlashChip, useNow } from '@/components/product/PromoFx'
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
  paymentMode?: string | null
  processTime?: string | null
  variantsJson?: string | null
  flashSaleEndsAt?: string | Date | null
  createdAt?: string | Date | null
  rating?: { avg: number; count: number }
  slug?: string | null
  category: { name: string; slug: string }
}

function paymentLabel(mode?: string | null, processTime?: string | null) {
  if (processTime?.toLowerCase().includes('pre-order')) return { label: 'Pre-Order', cls: 'text-[#B45309]' }
  if (mode === 'DP') return { label: 'Bisa DP 50%', cls: 'text-grass-d' }
  if (mode === 'CONSULT') return { label: 'Konsultasi', cls: 'text-ink-2' }
  return { label: 'QRIS Instan', cls: 'text-[#059669]' }
}

/** Clean single-level product card: crisp artwork, minimal overlays, clear price & meta. */
export function ProductCard({ product }: { product: CardProduct }) {
  const toggle = useWishlistStore(s => s.toggle)
  const mounted = useMounted()
  const storedWish = useWishlistStore(s => s.has(product.id))
  const isWishlisted = mounted && storedWish

  const variants = parseVariants(product.variantsJson)
  const range = priceRange(product)
  const cheapestVariant = variants.length
    ? variants.reduce((min, v) => (v.price < min.price ? v : min), variants[0])
    : null
  const displayPrice = range.min
  const displayOriginal = cheapestVariant?.originalPrice ?? product.originalPrice ?? null
  const discount = discountPercent(displayPrice, displayOriginal)

  const isOutOfStock = product.stock === 0
  const sold = product.soldCount ?? 0
  const externalHref = eterhostProductUrl(product)
  const href = externalHref ?? productPath(product)
  const now = useNow()
  const left = stockLeft(product)
  const low = left > 0 && left <= LOW_STOCK
  const flash = now != null && isFlashActive(product.flashSaleEndsAt, now)
  const hot = discount >= HOT_DISCOUNT
  const pay = paymentLabel(product.paymentMode, product.processTime)

  return (
    <article
      className={`px-panel hover-bob group relative flex flex-col overflow-hidden ${isOutOfStock ? 'opacity-75' : ''} ${
        flash && !isOutOfStock ? 'px-on-fire' : ''
      }`}
    >
      {/* 1:1 Square Artwork Stage */}
      {(() => {
        const artworkContent = (
          <>
            {product.imageUrl && !product.imageUrl.startsWith('/covers/') ? (
              <Image
                src={product.imageUrl}
                alt=""
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                unoptimized={!product.imageUrl.startsWith('/')}
              />
            ) : (
              <PixelCover
                kind={spriteForCategory(product.category.name, product.title)}
                ratio="1/1"
                className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              />
            )}

            {flash && !isOutOfStock && <FlameStrip count={11} size={14} />}

            {/* Top-left: Max 1 crisp promo tag so artwork stays clean */}
            <span className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
              {flash && !isOutOfStock ? (
                <FlashChip endsAt={product.flashSaleEndsAt!} now={now!} />
              ) : discount > 0 ? (
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold text-white ${
                    hot ? 'bg-[#EA580C]' : 'bg-redstone'
                  }`}
                >
                  -{discount}%
                </span>
              ) : low && !isOutOfStock ? (
                <span className="px-urgent rounded-md bg-redstone px-2 py-0.5 text-[11px] font-bold text-white">
                  Sisa {left}
                </span>
              ) : null}
            </span>

            {isOutOfStock && (
              <span className="absolute inset-x-0 bottom-0 bg-ink/85 py-1.5 text-center text-xs font-bold text-white">
                Stok habis
              </span>
            )}
            <span className="sr-only">{product.title}</span>
          </>
        )
        return externalHref ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="relative block aspect-square overflow-hidden border-b border-border bg-slot">
            {artworkContent}
          </a>
        ) : (
          <Link href={href} className="relative block aspect-square overflow-hidden border-b border-border bg-slot">
            {artworkContent}
          </Link>
        )
      })()}

      {/* Wishlist Button */}
      <button
        type="button"
        onClick={() => toggle(product.id)}
        aria-pressed={isWishlisted}
        aria-label={isWishlisted ? `Hapus ${product.title} dari wishlist` : `Simpan ${product.title} ke wishlist`}
        className="absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full border border-border bg-panel/95 text-ink transition hover:scale-105"
      >
        <PixelIcon name={isWishlisted ? 'heart' : 'heartOutline'} size={15} className={isWishlisted ? 'text-redstone' : 'text-ink-2'} />
      </button>

      {/* Flat Card Body (zero nested boxes) */}
      {(() => {
        const bodyContent = (
          <>
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="truncate text-ink-3">{product.category.name}</span>
              <span className={`shrink-0 ${pay.cls}`}>{pay.label}</span>
            </div>

            <h3 className="line-clamp-2 min-h-[2.6em] font-display text-[15px] font-bold leading-snug text-ink transition-colors group-hover:text-grass-d sm:text-base">
              {product.title}
            </h3>

            <div className="mt-auto pt-1.5">
              {discount > 0 && displayOriginal ? (
                <p className="text-xs font-medium text-ink-3 line-through tabular">{formatRupiah(displayOriginal)}</p>
              ) : (
                <p className="text-xs text-transparent select-none" aria-hidden="true">-</p>
              )}
              <p className="mt-0.5 flex flex-wrap items-baseline gap-1.5 leading-none">
                {variants.length > 1 && range.min !== range.max && (
                  <span className="text-[11px] font-medium text-ink-3">mulai</span>
                )}
                <span className="text-lg font-extrabold tracking-tight text-grass-d tabular sm:text-[19px]">
                  {formatRupiah(displayPrice)}
                </span>
              </p>
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-ink-3">
              <span className="flex items-center gap-1.5 truncate">
                {product.rating && product.rating.count > 0 ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    <PixelStar size={12} /> {product.rating.avg.toFixed(1).replace('.', ',')}
                  </span>
                ) : null}
                {sold > 0 ? (
                  <span className="truncate">{shortCount(sold)} terjual</span>
                ) : (
                  <span className="truncate">{product.processTime || 'Siap dipesan'}</span>
                )}
              </span>
              {externalHref ? (
                <span className="shrink-0 font-semibold text-grass-d">eterhost.my.id</span>
              ) : variants.length > 1 ? (
                <span className="shrink-0 font-semibold text-ink-2">{variants.length} paket</span>
              ) : (
                <span className="shrink-0 font-semibold text-ink-2">Detail</span>
              )}
            </div>

            {low && (
              <div className="mt-1">
                <p className="mb-1 text-[11px] font-bold text-redstone">
                  {left <= 1 ? 'Tinggal 1, siapa cepat!' : `Stok menipis · sisa ${left}`}
                </p>
                <div className="px-bar px-urgent-bar h-2" aria-hidden="true">
                  <span style={{ width: `${Math.max(12, (left / 10) * 100)}%`, background: '#DC2626' }} />
                </div>
              </div>
            )}
          </>
        )
        return externalHref ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="flex flex-1 flex-col gap-1.5 p-3.5 sm:p-4" tabIndex={-1} aria-hidden="true">
            {bodyContent}
          </a>
        ) : (
          <Link href={href} className="flex flex-1 flex-col gap-1.5 p-3.5 sm:p-4" tabIndex={-1} aria-hidden="true">
            {bodyContent}
          </Link>
        )
      })()}
    </article>
  )
}
