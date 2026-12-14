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
const getDismissedServer = () => false

const TONE: Record<string, { bg: string; fg: string; edge: string; icon: PixelIconName }> = {
  promo: { bg: '#111827', fg: '#F9FAFB', edge: '#1F2937', icon: 'coin' },
  info: { bg: '#0284C7', fg: '#FFFFFF', edge: '#0369A1', icon: 'info' },
  warning: { bg: '#DC2626', fg: '#FFFFFF', edge: '#B91C1C', icon: 'warning' },
}

const defaultPromos = [
  '530+ Order Sukses · Produk & Jasa MC Bergaransi',
  'Diskon s/d 40% · Bayar QRIS Instan & Jasa DP 50%',
  'Testimoni Asli di WhatsApp, Discord & IG @Etershop.eu',
]

const winterPromos = [
  'Winter Sale · Kode WINTER26 diskon ekstra 10%!',
  '530+ Order Sukses · Produk & Jasa MC Bergaransi',
  'Hosting EterHost mulai Rp 12rb/bln · eterhost.my.id',
]

const ramadhanPromos = [
  'Promo Ramadhan: diskon hingga 78% semua layanan',
  'Bonus konsultasi gratis & prioritas pengerjaan',
  'Paket website Ramadhan mulai Rp 30rb',
]

export function PromoBar({ ramadhanMode, winterMode, customTexts, tone, link, endsAt }: PromoBarProps) {
  const now = useNow()
  const dismissed = useSyncExternalStore(subscribeDismiss, getDismissed, getDismissedServer)
  const baseTone = TONE[tone ?? 'promo'] ?? TONE.promo
  const t = winterMode && (!tone || tone === 'promo')
    ? { bg: '#1E3A5F', fg: '#F8FAFC', edge: '#2C4E78', icon: 'coin' as PixelIconName }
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

  const activeText = promos[index % promos.length]

  return (
    <div
      className="relative z-[51] w-full"
      style={{ background: t.bg, color: t.fg, borderBottom: `1px solid ${t.edge}` }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="container mx-auto flex min-h-10 items-center justify-between gap-2 px-3 py-1.5 sm:px-4">
        <span className="hidden w-7 shrink-0 sm:block" aria-hidden="true" />
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 text-left sm:text-center">
          <PixelIcon name={t.icon} size={13} className="shrink-0 opacity-90" />
          <p className="min-w-0 line-clamp-2 text-xs font-semibold leading-snug sm:truncate sm:text-[13px]" aria-live="off">
            {link ? (
              <Link href={link} className="underline decoration-2 underline-offset-4 hover:no-underline">
                {activeText}
              </Link>
            ) : (
              activeText
            )}
          </p>
          {left != null && left > 0 && (
            <span className="shrink-0 rounded bg-[#0F172A]/85 px-1.5 py-0.5 font-sans text-[11px] font-extrabold tabular text-[#FDE047]">
              {countdown(left)}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup promo"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-md opacity-80 transition hover:bg-white/15 hover:opacity-100"
        >
          <PixelIcon name="close" size={11} />
        </button>
      </div>
    </div>
  )
}
