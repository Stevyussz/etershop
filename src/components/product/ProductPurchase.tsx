'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCartStore } from '@/lib/store'
import { useWishlistStore } from '@/lib/wishlistStore'
import { achievement } from '@/lib/toastStore'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { formatRupiah } from '@/lib/utils'
import { discountPercent, type ProductVariant } from '@/lib/product'
import type { SpriteName } from '@/components/pixel/PixelArt'
import { useMounted } from '@/lib/useMounted'
import { AskDialog } from '@/components/chat/AskDialog'
import { FlashBanner, StockMeter, useNow } from '@/components/product/PromoFx'
import { isFlashActive, LOW_STOCK } from '@/lib/product'
import { track } from '@/lib/track'
import { productPath } from '@/lib/productSlug'
import { absUrl } from '@/lib/site'

const WA = '6285175224481'

interface Props {
  product: {
    id: string
    slug?: string | null
    title: string
    price: number
    originalPrice: number | null
    imageUrl: string | null
    stock: number
    flashSaleEndsAt?: string | null
  }
  variants: ProductVariant[]
  sprite: SpriteName
}

/**
 * Price block, variant picker, quantity stepper and buy buttons.
 * "Beli sekarang" opens WhatsApp with just this item; "Keranjang" adds it to the cart.
 */
export function ProductPurchase({ product, variants, sprite }: Props) {
  const router = useRouter()
  const addItem = useCartStore(s => s.addItem)
  const toggleWish = useWishlistStore(s => s.toggle)
  const mounted = useMounted()
  const storedWish = useWishlistStore(s => s.has(product.id))
  const isWishlisted = mounted && storedWish

  const firstAvailable = variants.findIndex(v => v.stock == null || v.stock !== 0)
  const [vIndex, setVIndex] = useState<number>(variants.length ? Math.max(0, firstAvailable) : -1)
  const [qty, setQty] = useState(1)
  const [shared, setShared] = useState(false)
  const [asking, setAsking] = useState(false)

  const variant = vIndex >= 0 ? variants[vIndex] : null
  const unitPrice = variant ? variant.price : product.price
  const original = variant ? variant.originalPrice ?? null : product.originalPrice
  const discount = discountPercent(unitPrice, original)
  const stock = variant ? (variant.stock == null || variant.stock < 0 ? -1 : variant.stock) : product.stock
  const maxQty = stock < 0 ? 99 : stock
  const soldOut = stock === 0
  const now = useNow()
  const flash = now != null && isFlashActive(product.flashSaleEndsAt, now)

  const cartId = variant ? `${product.id}__${vIndex}` : product.id
  const lineTitle = variant ? `${product.title} (${variant.name})` : product.title
  const total = unitPrice * qty

  const range = useMemo(() => {
    if (!variants.length) return null
    const ps = variants.map(v => v.price)
    return { min: Math.min(...ps), max: Math.max(...ps) }
  }, [variants])

  useEffect(() => { track('product_view', { productId: product.id }) }, [product.id])

  const addToCart = () => {
    if (soldOut) return
    addItem({ id: cartId, title: lineTitle, price: unitPrice, imageUrl: product.imageUrl }, qty)
    track('add_to_cart', { productId: product.id, value: unitPrice * qty })
    achievement({ title: 'Masuk keranjang', detail: `${qty}x ${lineTitle}`, sprite })
  }

  const buyNow = () => {
    if (soldOut) return
    try {
      sessionStorage.setItem('etershop-buynow', JSON.stringify({ productId: product.id, variantIndex: vIndex >= 0 ? vIndex : null, qty }))
    } catch {}
    track('buy_now', { productId: product.id, value: unitPrice * qty })
    router.push('/checkout?buy=1')
  }

  const askOnWhatsApp = () => {
    const msg =
      `Halo EterShop! Saya mau beli:\n\n- ${lineTitle} (x${qty}): ${formatRupiah(total)}\n\n` +
      `Link: ${absUrl(productPath(product))}\n\nMohon info cara pembayarannya. Terima kasih!`
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener')
  }

  const share = async () => {
    const url = absUrl(productPath(product))
    if (navigator.share) { try { await navigator.share({ title: product.title, url }) } catch {} return }
    try { await navigator.clipboard.writeText(url); setShared(true); setTimeout(() => setShared(false), 2000) } catch {}
  }

  return (
    <div>
      {/* Price block */}
      {flash && !soldOut && <FlashBanner endsAt={product.flashSaleEndsAt!} now={now!} />}
      <div className="px-flat bg-gold-l p-4" aria-live="polite">
        <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
          <p className="text-4xl font-extrabold leading-none text-ink tabular">{formatRupiah(unitPrice)}</p>
          {discount > 0 && (
            <>
              <p className="pb-0.5 text-base text-ink-2 line-through tabular">{formatRupiah(original!)}</p>
              <span className="px-chip mb-1 bg-redstone font-sans text-xs font-bold text-white">-{discount}%</span>
            </>
          )}
        </div>
        {range && range.min !== range.max && (
          <p className="mt-2 text-xs text-ink-2">Harga varian {formatRupiah(range.min)} sampai {formatRupiah(range.max)}</p>
        )}
        {stock > 0 && stock <= LOW_STOCK && <StockMeter left={stock} />}
      </div>

      {/* Variant picker */}
      {variants.length > 0 && (
        <fieldset className="mt-6">
          <legend className="mb-3 text-sm font-semibold">Pilih varian{variant ? <span className="font-normal text-ink-2">: {variant.name}</span> : null}</legend>
          <div className="flex flex-wrap gap-3">
            {variants.map((v, i) => {
              const out = v.stock === 0
              return (
                <button
                  key={`${v.name}-${i}`}
                  type="button"
                  onClick={() => { setVIndex(i); setQty(1) }}
                  disabled={out}
                  aria-pressed={vIndex === i}
                  className="px-slot flex min-h-12 flex-col items-start justify-center px-3.5 py-1.5 text-left"
                >
                  <span className="text-sm font-bold leading-tight">{v.name}</span>
                  <span className="text-xs text-ink-2 tabular">{out ? 'Habis' : formatRupiah(v.price)}</span>
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      {/* Quantity */}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <span className="text-sm font-semibold" id="qty-label">Jumlah</span>
        <div className="flex items-center" role="group" aria-labelledby="qty-label">
          <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))} disabled={qty <= 1 || soldOut} aria-label="Kurangi jumlah" className="px-btn px-btn-cream px-btn-icon">
            <PixelIcon name="minus" size={12} />
          </button>
          <span className="grid h-11 w-14 place-items-center text-lg font-extrabold tabular" aria-live="polite">{soldOut ? 0 : qty}</span>
          <button type="button" onClick={() => setQty(q => Math.min(maxQty, q + 1))} disabled={qty >= maxQty || soldOut} aria-label="Tambah jumlah" className="px-btn px-btn-cream px-btn-icon">
            <PixelIcon name="plus" size={12} />
          </button>
        </div>
        <span className="text-sm text-ink-2">{soldOut ? 'Stok habis' : stock < 0 ? 'Stok tersedia' : `Sisa ${stock}`}</span>
      </div>

      {!soldOut && qty > 1 && (
        <p className="mt-3 text-sm text-ink-2">Subtotal <strong className="text-ink tabular">{formatRupiah(total)}</strong></p>
      )}

      {/* Buttons */}
      <div className="mt-6 hidden gap-4 sm:flex">
        <button type="button" onClick={addToCart} disabled={soldOut} className="px-btn px-btn-cream flex-1 text-lg" style={{ minHeight: 56 }}>
          <PixelIcon name="cart" size={18} /> Masukkan keranjang
        </button>
        <button type="button" onClick={buyNow} disabled={soldOut} className="px-btn flex-1 text-lg" style={{ minHeight: 56 }}>
          <PixelIcon name="qr" size={18} /> Beli sekarang
        </button>
      </div>
      {soldOut && (
        <a href={`https://wa.me/${WA}?text=${encodeURIComponent(`Halo EterShop, ${lineTitle} stoknya habis. Bisa pre-order?`)}`} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-gold mt-4 w-full">
          Tanya pre-order ke admin
        </a>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => setAsking(true)} className="px-btn px-btn-cream px-btn-sm">
          <PixelIcon name="chat" size={14} /> Tanya dulu
        </button>
        <button type="button" onClick={askOnWhatsApp} className="px-btn px-btn-cream px-btn-sm">
          <PixelIcon name="phone" size={14} /> WhatsApp
        </button>
        <button type="button" onClick={() => toggleWish(product.id)} aria-pressed={isWishlisted} className="px-btn px-btn-cream px-btn-sm">
          <PixelIcon name={isWishlisted ? 'heart' : 'heartOutline'} size={14} className={isWishlisted ? 'text-redstone' : ''} />
          {isWishlisted ? 'Di wishlist' : 'Wishlist'}
        </button>
        <button type="button" onClick={share} className="px-btn px-btn-cream px-btn-sm">
          <PixelIcon name={shared ? 'check' : 'share'} size={14} /> <span aria-live="polite">{shared ? 'Link disalin' : 'Bagikan'}</span>
        </button>
      </div>

      {/* Mobile sticky buy bar (sits above the hotbar) */}
      <div className="fixed inset-x-0 bottom-[84px] z-40 flex gap-3 border-y-[3px] border-ink bg-panel px-3 py-2.5 sm:hidden">
        <button type="button" onClick={addToCart} disabled={soldOut} aria-label="Masukkan keranjang" className="px-btn px-btn-cream px-btn-icon">
          <PixelIcon name="cart" size={18} />
        </button>
        <button type="button" onClick={buyNow} disabled={soldOut} className="px-btn flex-1">
          {soldOut ? 'Stok habis' : <>Beli sekarang · <span className="font-sans font-extrabold tabular">{formatRupiah(total)}</span></>}
        </button>
      </div>
      <AskDialog open={asking} onClose={() => setAsking(false)} subject={lineTitle} productId={product.id} variantIndex={vIndex >= 0 ? vIndex : null} />
    </div>
  )
}
