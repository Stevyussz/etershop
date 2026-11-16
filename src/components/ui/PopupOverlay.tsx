'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { PixelDialog } from '@/components/pixel/PixelDialog'
import { PixelIcon } from '@/components/pixel/PixelIcon'

interface PopupOverlayProps {
  imageUrl: string | null
  link: string | null
  active: boolean
}

export function PopupOverlay({ imageUrl, link, active }: PopupOverlayProps) {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!active || !imageUrl) return
    let seen = false
    try { seen = sessionStorage.getItem('hasSeenPromoPopup') === 'true' } catch {}
    if (seen) return
    const timer = setTimeout(() => setIsOpen(true), 1500)
    return () => clearTimeout(timer)
  }, [active, imageUrl])

  const closePopup = useCallback(() => {
    setIsOpen(false)
    try { sessionStorage.setItem('hasSeenPromoPopup', 'true') } catch {}
  }, [])

  if (!active || !imageUrl) return null

  return (
    <PixelDialog open={isOpen} onClose={closePopup} labelledBy="promo-title" className="w-full max-w-md">
      <div className="px-panel">
        <div className="flex items-center justify-between gap-3 bg-gold px-4 py-2">
          <h2 id="promo-title" className="font-pixel text-lg text-ink">Pengumuman</h2>
          <button type="button" onClick={closePopup} aria-label="Tutup pengumuman" className="grid h-11 w-11 place-items-center text-ink hover:bg-black/10">
            <PixelIcon name="close" size={14} />
          </button>
        </div>
        <div className="relative aspect-[4/5] w-full bg-slot">
          <Image src={imageUrl} alt="Banner promo EterShop" fill className="object-cover" sizes="448px" />
        </div>
        {link && (
          <div className="p-4">
            <a href={link} target="_blank" rel="noopener noreferrer" onClick={closePopup} className="px-btn w-full">
              Lihat promonya <PixelIcon name="arrow" rotate={180} size={14} />
            </a>
          </div>
        )}
      </div>
    </PixelDialog>
  )
}
