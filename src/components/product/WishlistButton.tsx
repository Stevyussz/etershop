'use client'

import { useWishlistStore } from '@/lib/wishlistStore'
import { PixelIcon } from '@/components/pixel/PixelIcon'

export function WishlistButton({ productId }: { productId: string }) {
  const toggle = useWishlistStore(s => s.toggle)
  const isWishlisted = useWishlistStore(s => s.has(productId))

  return (
    <button type="button" onClick={() => toggle(productId)} aria-pressed={isWishlisted} className="px-btn px-btn-cream">
      <PixelIcon name={isWishlisted ? 'heart' : 'heartOutline'} size={16} className={isWishlisted ? 'text-redstone' : ''} />
      {isWishlisted ? 'Tersimpan di wishlist' : 'Simpan ke wishlist'}
    </button>
  )
}
