'use client'

/**
 * Shows at most ONE popup per visit, chosen from the live popups for this page.
 * Never on checkout/order pages (nobody gets interrupted while paying).
 */
import { useCallback, useEffect, useState } from 'react'
import { track } from '@/lib/track'
import { usePathname } from 'next/navigation'
import { PixelDialog } from '@/components/pixel/PixelDialog'
import { useNow } from '@/components/product/PromoFx'
import { PopupCard, type PopupData } from '@/components/popup/PopupCard'

type LivePopup = PopupData & { id: string; version: string; pages: string; frequency: string; delaySec: number }

const BLOCKED = ['/checkout', '/pesanan', '/admin', '/topup/success']
const SESSION_FLAG = 'etershop-popup-shown'

const matchesPage = (pages: string, path: string) =>
  pages === 'all' ||
  (pages === 'home' && path === '/') ||
  (pages === 'shop' && (path.startsWith('/shop') || path.startsWith('/product'))) ||
  (pages === 'topup' && path.startsWith('/topup'))

function seenKey(p: LivePopup) { return `etershop-popup:${p.id}:${p.version}` }

function alreadySeen(p: LivePopup) {
  try {
    if (p.frequency === 'always') return false
    if (p.frequency === 'day') return localStorage.getItem(seenKey(p)) === new Date().toDateString()
    return sessionStorage.getItem(seenKey(p)) === '1'
  } catch { return false }
}

function markSeen(p: LivePopup) {
  try {
    if (p.frequency === 'day') localStorage.setItem(seenKey(p), new Date().toDateString())
    else if (p.frequency === 'session') sessionStorage.setItem(seenKey(p), '1')
    sessionStorage.setItem(SESSION_FLAG, '1')
  } catch {}
}

export function PopupManager() {
  const path = usePathname() || '/'
  const [popup, setPopup] = useState<LivePopup | null>(null)
  const [open, setOpen] = useState(false)
  const now = useNow()

  useEffect(() => {
    if (BLOCKED.some((b) => path.startsWith(b))) return
    let shownThisVisit = false
    try { shownThisVisit = sessionStorage.getItem(SESSION_FLAG) === '1' } catch {}
    let timer: ReturnType<typeof setTimeout> | undefined
    let cancelled = false
    fetch('/api/popups')
      .then((r) => (r.ok ? r.json() : { popups: [] }))
      .then(({ popups }: { popups: LivePopup[] }) => {
        if (cancelled) return
        const pick = popups.find((p) => matchesPage(p.pages, path) && !alreadySeen(p) && (!shownThisVisit || p.frequency === 'always'))
        if (!pick) return
        setPopup(pick)
        timer = setTimeout(() => { setOpen(true); markSeen(pick); track('popup_view', { popupId: pick.id }) }, Math.max(0, Math.min(30, pick.delaySec)) * 1000)
      })
      .catch(() => {})
    return () => { cancelled = true; if (timer) clearTimeout(timer) }
  }, [path])

  const close = useCallback(() => setOpen(false), [])

  if (!popup) return null
  return (
    <PixelDialog open={open} onClose={close} labelledBy="live-popup-title" className="w-full max-w-md">
      <PopupCard data={popup} now={now} onClose={close} onCta={() => { track('popup_click', { popupId: popup.id }); close() }} titleId="live-popup-title" />
    </PixelDialog>
  )
}
