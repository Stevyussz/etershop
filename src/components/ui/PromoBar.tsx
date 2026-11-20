'use client'

import { useState, useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { PixelIcon, type PixelIconName } from '@/components/pixel/PixelIcon'
import { useNow } from '@/components/product/PromoFx'
import { countdown } from '@/lib/product'

interface PromoBarProps {
  ramadhanMode?: boolean
  customTexts?: string[]
  tone?: string | null
  link?: string | null
  endsAt?: string | Date | null
}

const DISMISS_EVENT = 'etershop-promo-dismiss'
const subscribeDismiss = (cb: () => void) => {
  window.addEventListener(DISMISS_EVENT, cb)
  return () => window.removeEventListener(DISMISS_EVENT, cb)
}
const getDismissed = () => {
  try { return sessionStorage.getItem('promo-dismissed') === '1' } catch { return false }
}
const getDismissedServer = () => true

const TONE: Record<string, { bg: string; fg: string; edge: string; icon: PixelIconName }> = {
  promo: { bg: '#F2B318', fg: '#2E2216', edge: '#C98F0E', icon: 'coin' },
  info: { bg: '#146B75', fg: '#FFFBF0', edge: '#0E4E56', icon: 'info' },
  warning: { bg: '#B8322A', fg: '#FFFBF0', edge: '#8C241E', icon: 'warning' },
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

export function PromoBar({ ramadhanMode, customTexts, tone, link, endsAt }: PromoBarProps) {
  const now = useNow()
  const dismissed = useSyncExternalStore(subscribeDismiss, getDismissed, getDismissedServer)
  const t = TONE[tone ?? 'promo'] ?? TONE.promo
  const left = endsAt && now != null ? new Date(endsAt).getTime() - now : null
  const [paused, setPaused] = useState(false)
  const [index, setIndex] = useState(0)

  const custom = (customTexts ?? []).filter(Boolean)
  const promos = custom.length > 0 ? custom : ramadhanMode ? ramadhanPromos : defaultPromos
  const visible = !dismissed

  useEffect(() => {
    if (!visible || paused || promos.length < 2) return
    const timer = setInterval(() => setIndex(i => (i + 1) % promos.length), 5000)
    return () => clearInterval(timer)
  }, [visible, paused, promos.length])

  const dismiss = () => {
    try { sessionStorage.setItem('promo-dismissed', '1') } catch {}
    window.dispatchEvent(new Event(DISMISS_EVENT))
  }

  if (!visible) return null

  return (
    <div
      className="relative px-12 py-1.5 text-center"
      style={{ background: t.bg, color: t.fg, boxShadow: `inset 0 -3px 0 0 ${t.edge}` }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <p className="flex min-h-8 flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm font-bold" aria-live="off">
        <PixelIcon name={t.icon} size={14} className="shrink-0" />
        {link ? (
          <Link href={link} className="underline decoration-2 underline-offset-4 hover:no-underline">{promos[index % promos.length]}</Link>
        ) : (
          <span>{promos[index % promos.length]}</span>
        )}
        {left != null && left > 0 && (
          <span className="bg-ink px-2 py-0.5 font-sans text-xs font-extrabold tabular text-gold" style={{ boxShadow: '0 0 0 2px rgba(0,0,0,0.25)' }}>{countdown(left)}</span>
        )}
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Tutup promo"
        className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center hover:bg-black/10"
      >
        <PixelIcon name="close" size={12} />
      </button>
    </div>
  )
}
