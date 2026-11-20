'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { countdown } from '@/lib/product'

/**
 * Promo visuals for product covers and the product page.
 * Everything here is driven by real data (flash sale end time, real stock), never invented urgency.
 */

interface ClockEntry {
  now: number | null
  subs: Set<() => void>
  timer: ReturnType<typeof setInterval> | null
}

const clocks = new Map<number, ClockEntry>()

function getClock(tickMs: number): ClockEntry {
  let c = clocks.get(tickMs)
  if (!c) {
    c = { now: null, subs: new Set(), timer: null }
    clocks.set(tickMs, c)
  }
  return c
}

const serverNow = () => null

/** Current time, ticking on an interval. null until hydrated so server and client HTML match. */
export function useNow(tickMs = 1000) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const clock = getClock(tickMs)
      clock.now = Date.now()
      clock.subs.add(onStoreChange)
      if (!clock.timer) {
        clock.timer = setInterval(() => {
          clock.now = Date.now()
          clock.subs.forEach((fn) => fn())
        }, tickMs)
      }
      return () => {
        clock.subs.delete(onStoreChange)
        if (clock.subs.size === 0 && clock.timer) {
          clearInterval(clock.timer)
          clock.timer = null
        }
      }
    },
    [tickMs]
  )

  const getSnapshot = useCallback(() => getClock(tickMs).now, [tickMs])
  return useSyncExternalStore(subscribe, getSnapshot, serverNow)
}

const FLAME = [
  '...Y....',
  '..YY..Y.',
  '..YOY.YY',
  '.YOOY.OY',
  '.OOROYOO',
  'YORRROOO',
  'ORRRRRRO',
  'ORRDDRRO',
  '.RDDDDR.',
  '..DDDD..',
]
const FLAME_COLORS: Record<string, string> = { Y: '#FFE27A', O: '#F2B318', R: '#E8762B', D: '#B8322A' }

function Flame({ size = 22, delay = 0 }: { size?: number; delay?: number }) {
  const px = size / 8
  return (
    <svg width={size} height={px * 10} viewBox="0 0 8 10" shapeRendering="crispEdges" className="px-flame" style={{ animationDelay: `${delay}ms` }} aria-hidden="true">
      {FLAME.flatMap((row, y) => [...row].map((c, x) => (FLAME_COLORS[c] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={FLAME_COLORS[c]} /> : null)))}
    </svg>
  )
}

/** A strip of flickering pixel flames along the bottom edge of a cover. */
export function FlameStrip({ count = 9, size = 22 }: { count?: number; size?: number }) {
  return (
    <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-0.5" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <Flame key={i} size={size + ((i * 7) % 3) * 4} delay={(i * 137) % 600} />)}
    </span>
  )
}

/** "FLASH SALE · 02:14:33" chip. */
export function FlashChip({ endsAt, now, compact = false }: { endsAt: string | Date; now: number; compact?: boolean }) {
  const left = new Date(endsAt).getTime() - now
  return (
    <span className="px-chip px-hot-glow bg-redstone font-sans text-[11px] font-bold text-white" title="Flash sale berakhir dalam">
      <PixelIcon name="bolt" size={10} /> {compact ? '' : 'FLASH '}
      <span className="tabular">{countdown(left)}</span>
    </span>
  )
}

/** Big flash-sale banner for the product page price box. */
export function FlashBanner({ endsAt, now }: { endsAt: string | Date; now: number }) {
  const left = new Date(endsAt).getTime() - now
  return (
    <div className="relative mb-3 overflow-hidden bg-redstone px-3 pb-8 pt-2.5 text-white" style={{ boxShadow: '0 0 0 3px #2E2216' }}>
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-pixel text-xl"><PixelIcon name="fire" size={16} /> FLASH SALE</span>
        <span className="text-sm font-semibold">Berakhir dalam <span className="ml-1 bg-ink px-2 py-0.5 font-sans text-base font-extrabold tabular text-gold">{countdown(left)}</span></span>
      </div>
      <FlameStrip count={16} size={13} />
    </div>
  )
}

/** Real-stock meter: "Stok menipis! Tinggal 2". */
export function StockMeter({ left, max = 10 }: { left: number; max?: number }) {
  const pct = Math.max(6, Math.min(100, (left / max) * 100))
  return (
    <div className="mt-3" role="status">
      <p className="mb-1 flex items-center gap-1.5 text-sm font-bold text-redstone">
        {left <= 1 ? <PixelIcon name="fire" size={14} /> : <PixelIcon name="warning" size={14} />}
        {left <= 1 ? 'Tinggal 1! Siapa cepat dia dapat' : `Stok menipis! Tinggal ${left}`}
      </p>
      <div className="px-bar px-urgent-bar h-3" aria-hidden="true"><span style={{ width: `${pct}%`, background: '#B8322A' }} /></div>
    </div>
  )
}
