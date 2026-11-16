'use client'

import { useState } from 'react'
import { PixelIcon } from '@/components/pixel/PixelIcon'

export function ShareButton({ title, id }: { title: string; id: string }) {
  const [copied, setCopied] = useState(false)

  const share = async () => {
    const url = `${window.location.origin}/product/${id}`
    if (navigator.share) {
      try { await navigator.share({ title, url }) } catch {}
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <button type="button" onClick={share} className="px-btn px-btn-cream">
      <PixelIcon name={copied ? 'check' : 'share'} size={16} />
      <span aria-live="polite">{copied ? 'Link disalin' : 'Bagikan'}</span>
    </button>
  )
}
