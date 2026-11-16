'use client'

import { useState } from 'react'
import { useCartStore } from '@/lib/store'
import { achievement } from '@/lib/toastStore'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { spriteForCategory } from '@/components/pixel/PixelArt'

interface Props {
  product: { id: string; title: string; price: number; imageUrl: string | null }
  disabled?: boolean
}

export function AddToCartButton({ product, disabled }: Props) {
  const [isAdded, setIsAdded] = useState(false)
  const addItem = useCartStore((state) => state.addItem)

  const handleAdd = () => {
    if (disabled) return
    addItem({ id: product.id, title: product.title, price: product.price, imageUrl: product.imageUrl })
    setIsAdded(true)
    achievement({ title: 'Masuk keranjang', detail: product.title, sprite: spriteForCategory(product.title) })
    setTimeout(() => setIsAdded(false), 2000)
  }

  return (
    <button type="button" onClick={handleAdd} disabled={disabled} className={`px-btn w-full text-xl ${isAdded ? 'px-btn-gold' : ''}`} style={{ minHeight: 56 }}>
      {disabled ? 'Stok habis' : isAdded ? (<><PixelIcon name="check" size={18} /> Sudah di keranjang</>) : (<><PixelIcon name="cart" size={20} /> Tambah ke keranjang</>)}
    </button>
  )
}
