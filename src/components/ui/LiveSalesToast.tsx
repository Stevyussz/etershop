'use client'

import { useEffect, useState } from 'react'
import { Sprite } from '@/components/pixel/PixelArt'
import { PixelIcon } from '@/components/pixel/PixelIcon'

interface RecentOrder { product: string; at: string }

function timeAgo(iso: string) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 60) return `${mins} menit lalu`
  const hours = Math.round(mins / 60)
  return `${hours} jam lalu`
}

/**
 * Shows real successful orders from the last 24 hours (product + time only).
 * If there are none, nothing is shown. Toggle from admin via `showLiveSales`.
 */
export function LiveSalesToast({ active }: { active: boolean }) {
  const [orders, setOrders] = useState<RecentOrder[]>([])
  const [index, setIndex] = useState(-1)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    if (!active) return
    try {
      if (sessionStorage.getItem('sales-toast-off') === '1') { setHidden(true); return }
    } catch {}
    let cancelled = false
    fetch('/api/recent-orders')
      .then(r => (r.ok ? r.json() : { orders: [] }))
      .then(d => { if (!cancelled) setOrders(d.orders ?? []) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [active])

  useEffect(() => {
    if (!active || hidden || orders.length === 0) return
    let i = 0
    const show = () => {
      setIndex(i % orders.length)
      i++
      setTimeout(() => setIndex(-1), 5000)
    }
    const first = setTimeout(show, 6000)
    const loop = setInterval(show, 25000)
    return () => { clearTimeout(first); clearInterval(loop) }
  }, [active, hidden, orders])

  if (!active || hidden || index < 0 || !orders[index]) return null
  const o = orders[index]

  return (
    <div className="fixed bottom-24 left-4 z-[60] md:bottom-6" role="status" aria-live="polite">
      <div className="px-panel px-pop flex max-w-[min(20rem,calc(100vw-2rem))] items-center gap-3 p-3 pr-1">
        <div className="px-slot grid h-11 w-11 shrink-0 place-items-center">
          <Sprite name="diamond" size={28} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-ink-2">Pesanan sukses · {timeAgo(o.at)}</p>
          <p className="text-sm font-bold leading-tight text-ink line-clamp-2">{o.product}</p>
        </div>
        <button
          type="button"
          onClick={() => { setHidden(true); try { sessionStorage.setItem('sales-toast-off', '1') } catch {} }}
          aria-label="Sembunyikan notifikasi pesanan"
          className="grid h-11 w-11 shrink-0 place-items-center text-ink-2 hover:text-ink"
        >
          <PixelIcon name="close" size={12} />
        </button>
      </div>
    </div>
  )
}
