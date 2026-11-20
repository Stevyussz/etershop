'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useCartStore } from '@/lib/store'
import { PixelDrawer } from '@/components/pixel/PixelDrawer'
import { CrossSellShelf } from '@/components/cart/CrossSellShelf'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite } from '@/components/pixel/PixelArt'
import { formatRupiah } from '@/lib/utils'
import { useMounted } from '@/lib/useMounted'
import { waLink } from '@/lib/site'

export function CartSheet() {
  const { items, removeItem, updateQuantity, clearCart, totalPrice } = useCartStore()
  const [isOpen, setIsOpen] = useState(false)
  const mounted = useMounted()

  const itemCount = mounted ? items.reduce((total, item) => total + item.quantity, 0) : 0
  const subtotal = totalPrice()

  const handleCheckout = () => {
    if (items.length === 0) return
    const orderLines = items
      .map((item) => `- ${item.title} (x${item.quantity}): ${formatRupiah(item.price * item.quantity)}`)
      .join('\n')
    const message =
      `Halo EterShop! Saya ingin memesan:\n\n${orderLines}\n\n` +
      `*Total: ${formatRupiah(subtotal)}*\n\n` +
      `Mohon info metode pembayarannya. Terima kasih!`
    window.open(waLink(message), '_blank', 'noopener')
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Keranjang, ${itemCount} item`}
        aria-expanded={isOpen}
        className="px-btn px-btn-gold px-btn-icon relative"
      >
        <PixelIcon name="cart" size={20} />
        {itemCount > 0 && (
          <span
            className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center bg-redstone px-1 font-sans text-xs font-bold text-white"
            style={{ boxShadow: '0 0 0 2px #2E2216' }}
          >
            {itemCount}
          </span>
        )}
      </button>

      <PixelDrawer
        open={isOpen}
        onClose={() => setIsOpen(false)}
        labelledBy="cart-title"
        describedBy="cart-desc"
      >
        <div className="grass-top flex items-center justify-between gap-3 px-5 py-3 text-white">
          <div className="flex items-center gap-3">
            <Sprite name="chest" size={28} />
            <h2 id="cart-title" className="font-pixel text-xl text-white">Keranjang</h2>
            {itemCount > 0 && (
              <span className="px-chip bg-gold-l font-sans font-bold text-ink">{itemCount} item</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Tutup keranjang"
            className="grid h-11 w-11 place-items-center text-white hover:text-gold"
          >
            <PixelIcon name="close" size={14} />
          </button>
        </div>
        <p id="cart-desc" className="sr-only">
          Daftar produk Minecraft dan jasa di keranjang kamu. Checkout QRIS langsung di web atau lewat WhatsApp.
        </p>

        <div className="flex-1 overflow-y-auto px-5 pb-4 pt-8">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-10 text-center">
              <Sprite name="chestOpen" size={96} />
              <div>
                <p className="font-pixel text-xl">Keranjang masih kosong</p>
                <p className="mt-1 text-sm text-ink-2">Isi dengan skin, hosting, atau addon dari Toko Minecraft.</p>
              </div>
              <Link href="/shop" onClick={() => setIsOpen(false)} className="px-btn mt-2">
                <PixelIcon name="pickaxe" size={16} /> Buka Toko Minecraft
              </Link>
            </div>
          ) : (
            <ul className="space-y-6">
              {items.map((item) => (
                <li key={item.id} className="px-flat flex gap-3 p-3">
                  <div className="px-slot relative h-16 w-16 shrink-0 overflow-hidden">
                    {item.imageUrl ? (
                      <Image src={item.imageUrl} alt="" fill sizes="64px" className="object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center"><Sprite name="chest" size={36} /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug">{item.title}</p>
                    <p className="mt-0.5 font-sans font-extrabold text-base text-gold-d">{formatRupiah(item.price)}</p>
                    <div className="mt-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label={`Kurangi jumlah ${item.title}`}
                        className="px-btn px-btn-cream px-btn-sm h-9 w-9 min-w-0 p-0"
                      >
                        <PixelIcon name="minus" size={12} />
                      </button>
                      <span className="w-6 text-center font-sans font-extrabold text-lg tabular" aria-label={`Jumlah ${item.quantity}`}>
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        aria-label={`Tambah jumlah ${item.title}`}
                        className="px-btn px-btn-cream px-btn-sm h-9 w-9 min-w-0 p-0"
                      >
                        <PixelIcon name="plus" size={12} />
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Hapus ${item.title}`}
                    className="grid h-11 w-11 shrink-0 place-items-center text-ink-2 hover:text-redstone"
                  >
                    <PixelIcon name="trash" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {items.length > 0 && (
            <CrossSellShelf
              excludeIds={items.map((i) => i.id.split('__')[0])}
              onNavigate={() => setIsOpen(false)}
              compact
            />
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-4 border-t-[3px] border-ink bg-panel-2 px-5 py-5">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-2"><dt>{itemCount} item</dt><dd className="tabular">{formatRupiah(subtotal)}</dd></div>
              <div className="flex justify-between text-ink-2"><dt>Biaya layanan</dt><dd className="font-semibold text-grass-d">Gratis</dd></div>
              <div className="flex items-end justify-between pt-2">
                <dt className="font-pixel text-lg">Total</dt>
                <dd className="font-sans font-extrabold text-2xl text-ink tabular">{formatRupiah(subtotal)}</dd>
              </div>
            </dl>
            <Link href="/checkout" onClick={() => setIsOpen(false)} className="px-btn w-full text-lg">
              <PixelIcon name="qr" size={18} /> Checkout
            </Link>
            <p className="text-center text-xs text-ink-2">
              Bayar QRIS di website. Untuk jasa bisa DP 50% atau konsultasi dulu.
            </p>
            <button type="button" onClick={handleCheckout} className="px-btn px-btn-cream w-full">
              <PixelIcon name="chat" size={16} /> Pesan via WhatsApp saja
            </button>
            <button type="button" onClick={() => clearCart()} className="mx-auto flex min-h-10 items-center gap-2 text-sm text-ink-2 underline underline-offset-4 hover:text-redstone">
              <PixelIcon name="trash" size={12} /> Kosongkan keranjang
            </button>
          </div>
        )}
      </PixelDrawer>
    </>
  )
}
