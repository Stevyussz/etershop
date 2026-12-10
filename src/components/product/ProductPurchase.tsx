'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCartStore } from '@/lib/store'
import { achievement } from '@/lib/toastStore'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { formatRupiah } from '@/lib/utils'
import { discountPercent, type ProductVariant } from '@/lib/product'
import type { SpriteName } from '@/components/pixel/PixelArt'
import { AskDialog } from '@/components/chat/AskDialog'
import { FlashBanner, StockMeter, useNow } from '@/components/product/PromoFx'
import { isFlashActive, LOW_STOCK } from '@/lib/product'
import { track } from '@/lib/track'
import { productPath } from '@/lib/productSlug'
import { absUrl, waLink } from '@/lib/site'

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
 * Clean flat buy box: crisp price (no nested yellow card), variant picker, quantity stepper, and clear CTAs.
 */
export function ProductPurchase({ product, variants, sprite }: Props) {
  const router = useRouter()
  const addItem = useCartStore(s => s.addItem)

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
    window.open(waLink(msg), '_blank', 'noopener')
  }

  const share = async () => {
    const url = absUrl(productPath(product))
    if (navigator.share) { try { await navigator.share({ title: product.title, url }) } catch {} return }
    try { await navigator.clipboard.writeText(url); setShared(true); setTimeout(() => setShared(false), 2000) } catch {}
  }

  return (
    <div className="space-y-5">
      {/* Direct Flat Price Block (zero nested box) */}
      {flash && !soldOut && <FlashBanner endsAt={product.flashSaleEndsAt!} now={now!} />}
      <div className="border-y border-border py-3.5" aria-live="polite">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <p className="text-3xl font-extrabold leading-none tracking-tight text-grass-d tabular sm:text-4xl">
            {formatRupiah(unitPrice)}
          </p>
          {discount > 0 && original && (
            <>
              <p className="text-sm font-medium text-ink-3 line-through tabular">{formatRupiah(original)}</p>
              <span className="rounded-md bg-redstone px-2 py-0.5 text-xs font-extrabold text-white">-{discount}%</span>
            </>
          )}
        </div>
        {range && range.min !== range.max && (
          <p className="mt-1.5 text-xs text-ink-3">
            Rentang paket {formatRupiah(range.min)} sampai {formatRupiah(range.max)}
          </p>
        )}
        {stock > 0 && stock <= LOW_STOCK && <StockMeter left={stock} />}
      </div>

      {/* Variant Picker */}
      {variants.length > 0 && (
        <fieldset>
          <legend className="mb-2.5 text-sm font-bold text-ink">
            Pilih paket{variant ? <span className="font-normal text-ink-2"> · {variant.name}</span> : null}
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {variants.map((v, i) => {
              const out = v.stock === 0
              return (
                <button
                  key={`${v.name}-${i}`}
                  type="button"
                  onClick={() => { setVIndex(i); setQty(1) }}
                  disabled={out}
                  aria-pressed={vIndex === i}
                  className="px-slot flex min-h-12 flex-col items-start justify-center px-3.5 py-2 text-left"
                >
                  <span className="text-sm font-bold leading-snug">{v.name}</span>
                  <span className="mt-0.5 text-xs font-semibold text-ink-2 tabular">
                    {out ? 'Habis' : formatRupiah(v.price)}
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      {/* Quantity + Inline Subtotal */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-ink" id="qty-label">Jumlah</span>
          <div className="inline-flex items-center gap-1" role="group" aria-labelledby="qty-label">
            <button
              type="button"
              onClick={() => setQty(q => Math.max(1, q - 1))}
              disabled={qty <= 1 || soldOut}
              aria-label="Kurangi jumlah"
              className="px-btn px-btn-cream px-btn-icon h-9 min-h-9 w-9 min-w-9"
            >
              <PixelIcon name="minus" size={11} />
            </button>
            <span className="grid h-9 w-11 place-items-center text-base font-extrabold tabular" aria-live="polite">
              {soldOut ? 0 : qty}
            </span>
            <button
              type="button"
              onClick={() => setQty(q => Math.min(maxQty, q + 1))}
              disabled={qty >= maxQty || soldOut}
              aria-label="Tambah jumlah"
              className="px-btn px-btn-cream px-btn-icon h-9 min-h-9 w-9 min-w-9"
            >
              <PixelIcon name="plus" size={11} />
            </button>
          </div>
        </div>

        <span className="text-xs font-semibold text-ink-2">
          {!soldOut && qty > 1 ? (
            <>Subtotal <strong className="text-sm text-ink tabular">{formatRupiah(total)}</strong></>
          ) : soldOut ? (
            'Stok habis'
          ) : stock < 0 ? (
            'Siap dipesan'
          ) : (
            `Sisa ${stock}`
          )}
        </span>
      </div>

      {/* Primary Buy Buttons */}
      <div className="hidden gap-3 sm:flex">
        <button type="button" onClick={buyNow} disabled={soldOut} className="px-btn flex-[1.2] text-base" style={{ minHeight: 50 }}>
          <PixelIcon name="qr" size={16} /> Beli sekarang
        </button>
        <button type="button" onClick={addToCart} disabled={soldOut} className="px-btn px-btn-cream flex-1 text-base" style={{ minHeight: 50 }}>
          <PixelIcon name="cart" size={16} /> Keranjang
        </button>
      </div>

      {soldOut && (
        <a
          href={waLink(`Halo EterShop, ${lineTitle} stoknya habis. Bisa pre-order?`)}
          target="_blank"
          rel="noopener noreferrer"
          className="px-btn px-btn-gold w-full"
        >
          Tanya pre-order ke admin
        </a>
      )}

      {/* Lightweight Secondary Actions (inline text links, no stacked button boxes) */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-ink-2">
        <button type="button" onClick={() => setAsking(true)} className="inline-flex min-h-9 items-center gap-1.5 transition hover:text-grass-d">
          <PixelIcon name="chat" size={13} /> Tanya di web
        </button>
        <button type="button" onClick={askOnWhatsApp} className="inline-flex min-h-9 items-center gap-1.5 transition hover:text-grass-d">
          <PixelIcon name="phone" size={13} /> Chat WhatsApp
        </button>
        <button type="button" onClick={share} className="inline-flex min-h-9 items-center gap-1.5 transition hover:text-grass-d">
          <PixelIcon name={shared ? 'check' : 'share'} size={13} />
          <span aria-live="polite">{shared ? 'Link disalin' : 'Bagikan'}</span>
        </button>
      </div>

      {/* Mobile Sticky Buy Bar */}
      <div className="fixed inset-x-0 bottom-[72px] z-40 flex gap-2.5 border-t border-border bg-panel px-4 py-2.5 shadow-[0_-2px_10px_rgb(17_24_39/0.06)] sm:hidden">
        <button type="button" onClick={addToCart} disabled={soldOut} aria-label="Masukkan keranjang" className="px-btn px-btn-cream px-btn-icon">
          <PixelIcon name="cart" size={17} />
        </button>
        <button type="button" onClick={buyNow} disabled={soldOut} className="px-btn flex-1">
          {soldOut ? 'Stok habis' : <>Beli sekarang · <span className="font-extrabold tabular">{formatRupiah(total)}</span></>}
        </button>
      </div>

      <AskDialog
        open={asking}
        onClose={() => setAsking(false)}
        subject={lineTitle}
        productId={product.id}
        variantIndex={vIndex >= 0 ? vIndex : null}
      />
    </div>
  )
}
