'use client'

import { useEffect, useState } from 'react'
import { PixelIcon } from '@/components/pixel/PixelIcon'

export function ScrollToTop() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!show) return null

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Kembali ke atas"
      className="px-btn px-btn-cream px-btn-icon fixed bottom-28 right-4 z-40 md:bottom-6 md:right-6"
    >
      <PixelIcon name="arrow" rotate={90} size={18} />
    </button>
  )
}
