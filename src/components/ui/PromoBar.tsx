'use client'

import { useState, useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { PixelIcon, type PixelIconName } from '@/components/pixel/PixelIcon'
import { useNow } from '@/components/product/PromoFx'
import { countdown } from '@/lib/product'

interface PromoBarProps {
  ramadhanMode?: boolean
  winterMode?: boolean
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
  promo: { bg: '#111827', fg: '#F9FAFB', edge: '#1F2937', icon: 'coin' },
  info: { bg: '#0284C7', fg: '#FFFFFF', edge: '#0369A1', icon: 'info' },
  warning: { bg: '#DC2626', fg: '#FFFFFF', edge: '#B91C1C', icon: 'warning' },
}

const defaultPromos = [
  '530+ Order Sukses · Produk & Jasa Minecraft Bergaransi (S&K Berlaku)',
  'Promo Spesial Diskon hingga 30% · Bayar QRIS & Jasa Bisa DP 50%',
  'Testimoni Asli Cek di WhatsApp, Discord & Instagram @Etershop.eu',
]

const winterPromos = [
  'Winter Sale Akhir Tahun · Pakai kode WINTER26 untuk ekstra diskon 10% di checkout!',
  '530+ Order Sukses · Produk & Jasa Minecraft Bergaransi (S&K Berlaku)',
  'Libur Mabar Makin Seru · Hosting EterHost mulai Rp 12rb/bln di eterhost.my.id',
]

const ramadhanPromos = [
  'Promo Ramadhan: diskon hingga 78% untuk semua layanan',
  'Bonus konsultasi gratis dan prioritas pengerjaan selama Ramadhan',
  'Paket website Ramadhan mulai Rp 30rb',
]

export function PromoBar({ ramadhanMode, winterMode, customTexts, tone, link, endsAt }: PromoBarProps) {
  const now = useNow()
  const dismissed = useSyncExternalStore(subscribeDismiss, getDismissed, getDismissedServer)
  const baseTone = TONE[tone ?? 'promo'] ?? TONE.promo
  const t = winterMode && (!tone || tone === 'promo')
    ? { bg: '#0E1C2F', fg: '#F0F9FF', edge: '#1E3A5F', icon: 'coin' as PixelIconName }
    : baseTone
  const left = endsAt && now != null ? new Date(endsAt).getTime() - now : null
  const [paused, setPaused] = useState(false)
  const [index, setIndex] = useState(0)

  const custom = (customTexts ?? []).filter(Boolean)
  const promos = custom.length > 0 ? custom : ramadhanMode ? ramadhanPromos : winterMode ? winterPromos : defaultPromos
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
      style={{ background: t.bg, color: t.fg, borderBottom: `2px solid ${t.edge}` }}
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
