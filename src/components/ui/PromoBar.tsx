'use client'

import { useState, useEffect } from 'react'
import { PixelIcon } from '@/components/pixel/PixelIcon'

interface PromoBarProps {
  ramadhanMode?: boolean
  customTexts?: string[]
}

const defaultPromos = [
  'Diskon hingga 44% untuk produk digital pilihan',
  'Harga sudah final, tanpa biaya layanan tambahan',
  'Garansi uang kembali, S&K berlaku',
]

const ramadhanPromos = [
  'Promo Ramadhan: diskon hingga 78% untuk semua layanan',
  'Bonus konsultasi gratis dan prioritas pengerjaan selama Ramadhan',
  'Paket website Ramadhan mulai Rp 30rb',
]

export function PromoBar({ ramadhanMode, customTexts }: PromoBarProps) {
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  const [index, setIndex] = useState(0)

  const custom = (customTexts ?? []).filter(Boolean)
  const promos = custom.length > 0 ? custom : ramadhanMode ? ramadhanPromos : defaultPromos

  useEffect(() => {
    let dismissed = false
    try { dismissed = sessionStorage.getItem('promo-dismissed') === '1' } catch {}
    if (!dismissed) setVisible(true)
  }, [])

  useEffect(() => {
    if (!visible || paused || promos.length < 2) return
    const t = setInterval(() => setIndex(i => (i + 1) % promos.length), 5000)
    return () => clearInterval(t)
  }, [visible, paused, promos.length])

  const dismiss = () => {
    try { sessionStorage.setItem('promo-dismissed', '1') } catch {}
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      className="relative bg-gold px-12 py-1.5 text-center text-ink"
      style={{ boxShadow: 'inset 0 -3px 0 0 #C98F0E' }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <p className="flex min-h-8 items-center justify-center gap-2 text-sm font-bold" aria-live="off">
        <PixelIcon name="coin" size={14} className="shrink-0" />
        <span>{promos[index % promos.length]}</span>
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Tutup promo"
        className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center text-ink hover:bg-black/10"
      >
        <PixelIcon name="close" size={12} />
      </button>
    </div>
  )
}
