'use client'

/**
 * The four popup templates. Pure presentation: used by the storefront PopupManager and by the
 * admin live preview, so what the admin sees is exactly what buyers get.
 */
import Image from 'next/image'
import { useState } from 'react'
import { productPath } from '@/lib/productSlug'
import { PixelIcon, type PixelIconName } from '@/components/pixel/PixelIcon'
import { Sprite } from '@/components/pixel/PixelArt'
import { FlameStrip } from '@/components/product/PromoFx'
import { achievement } from '@/lib/toastStore'
import { countdown, discountPercent } from '@/lib/product'
import { formatRupiah } from '@/lib/utils'

export type PopupData = {
  kind: 'FLASH' | 'VOUCHER' | 'NOTICE' | 'IMAGE'
  title: string
  body?: string | null
  ctaText?: string | null
  ctaLink?: string | null
  imageUrl?: string | null
  voucherCode?: string | null
  tone?: string | null
  countdownTo?: string | null
  product?: { id: string; slug?: string | null; title: string; imageUrl: string | null; price: number; originalPrice: number | null } | null
}

const TONES: Record<string, { icon: PixelIconName; color: string; label: string }> = {
  info: { icon: 'info', color: '#146B75', label: 'Info' },
  warning: { icon: 'warning', color: '#B8322A', label: 'Penting' },
  clock: { icon: 'clock', color: '#8A5A00', label: 'Jadwal' },
}

function Countdown({ to, now, dark }: { to: string; now: number | null; dark?: boolean }) {
  const left = now == null ? null : new Date(to).getTime() - now
  if (left != null && left <= 0) return null
  return (
    <p className={`flex items-center justify-center gap-2 text-sm font-semibold ${dark ? 'text-[#E9DFC6]' : 'text-ink-2'}`}>
      Berakhir dalam
      <span className="bg-ink px-2.5 py-1 font-sans text-lg font-extrabold tabular text-gold" style={{ boxShadow: '0 0 0 2px #F2B318' }}>
        {left == null ? '--:--:--' : countdown(left)}
      </span>
    </p>
  )
}

function Cta({ text, link, onCta, tone = 'default' }: { text?: string | null; link?: string | null; onCta?: () => void; tone?: 'default' | 'gold' | 'red' }) {
  if (!text || !link) return null
  const external = /^https?:\/\//.test(link) && !link.includes('etershop')
  const cls = tone === 'gold' ? 'px-btn px-btn-gold w-full' : tone === 'red' ? 'px-btn px-btn-red w-full' : 'px-btn w-full'
  return (
    <a href={link} onClick={onCta} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {text} <PixelIcon name="arrow" rotate={180} size={14} />
    </a>
  )
}

function CloseBtn({ onClose, light }: { onClose?: () => void; light?: boolean }) {
  if (!onClose) return null
  return (
    <button type="button" onClick={onClose} aria-label="Tutup" className={`absolute right-1.5 top-1.5 z-20 grid h-11 w-11 place-items-center ${light ? 'text-white hover:bg-white/15' : 'text-ink hover:bg-black/10'}`}>
      <PixelIcon name="close" size={14} />
    </button>
  )
}

export function PopupCard({ data, now, onClose, onCta, titleId = 'popup-title' }: { data: PopupData; now: number | null; onClose?: () => void; onCta?: () => void; titleId?: string }) {
  const [copied, setCopied] = useState(false)

  /* 🔥 FLASH SALE */
  if (data.kind === 'FLASH') {
    const p = data.product
    const disc = p ? discountPercent(p.price, p.originalPrice) : 0
    return (
      <div className="px-panel px-pop relative overflow-hidden">
        <CloseBtn onClose={onClose} light />
        <div className="relative overflow-hidden bg-redstone px-5 pb-9 pt-4 text-white">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gold-l"><PixelIcon name="bolt" size={12} /> Waktu terbatas</p>
          <h2 id={titleId} className="mt-1 font-pixel text-4xl leading-none">{data.title || 'FLASH SALE'}</h2>
          <FlameStrip count={14} size={16} />
        </div>
        <div className="space-y-4 p-5">
          {p && (
            <div className="flex items-center gap-4">
              <div className="relative aspect-video w-36 shrink-0 overflow-hidden bg-slot" style={{ boxShadow: '0 0 0 3px #2E2216' }}>
                {p.imageUrl ? <Image src={p.imageUrl} alt="" fill sizes="144px" className="object-cover" style={{ imageRendering: 'pixelated' }} unoptimized={!p.imageUrl.startsWith('/')} /> : <div className="grid h-full place-items-center"><Sprite name="chestGold" size={48} /></div>}
                {disc > 0 && <span className="px-chip absolute left-1 top-1 bg-[#E8762B] font-sans text-[10px] font-bold text-white">-{disc}%</span>}
              </div>
              <div className="min-w-0">
                <p className="line-clamp-2 font-bold leading-snug">{p.title}</p>
                <p className="mt-1 text-2xl font-extrabold tabular">{formatRupiah(p.price)}</p>
                {p.originalPrice && p.originalPrice > p.price && <p className="text-sm text-ink-2 line-through tabular">{formatRupiah(p.originalPrice)}</p>}
              </div>
            </div>
          )}
          {data.body && <p className="whitespace-pre-line text-sm text-ink-2">{data.body}</p>}
          {data.countdownTo && <Countdown to={data.countdownTo} now={now} />}
          <Cta text={data.ctaText || 'Ambil sekarang'} link={data.ctaLink || (p ? productPath(p) : null)} onCta={onCta} tone="red" />
        </div>
      </div>
    )
  }

  /* 🎁 VOUCHER / LOOT */
  if (data.kind === 'VOUCHER') {
    const copy = async () => {
      if (!data.voucherCode) return
      try { await navigator.clipboard.writeText(data.voucherCode) } catch {}
      setCopied(true)
      achievement({ title: 'Voucher didapat!', detail: `Kode ${data.voucherCode} disalin`, sprite: 'chestGold' })
      setTimeout(() => setCopied(false), 2500)
    }
    return (
      <div className="px-pop relative overflow-hidden bg-ink p-6 text-center text-white" style={{ boxShadow: '0 0 0 4px #F2B318, 8px 8px 0 4px #2E2216' }}>
        <CloseBtn onClose={onClose} light />
        <div aria-hidden="true" className="px-loot-rays pointer-events-none absolute left-1/2 top-[86px] h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative mx-auto grid h-24 w-24 place-items-center"><Sprite name="chestOpen" size={92} /></div>
        <p className="relative mt-2 text-xs font-bold uppercase tracking-[0.2em] text-gold">Loot didapat</p>
        <h2 id={titleId} className="relative mt-1 font-pixel text-3xl leading-tight text-gold-l">{data.title}</h2>
        {data.body && <p className="relative mt-2 whitespace-pre-line text-sm text-[#E9DFC6]">{data.body}</p>}
        {data.voucherCode && (
          <div className="relative mt-5 flex items-stretch" style={{ boxShadow: '0 0 0 3px #F2B318' }}>
            <span className="flex flex-1 items-center justify-center border-r-[3px] border-dashed border-gold bg-[#3A2D1F] px-3 py-3 font-mono text-2xl font-bold tracking-[0.15em] text-gold">{data.voucherCode}</span>
            <button type="button" onClick={copy} className="flex items-center gap-2 bg-gold px-4 font-pixel text-base text-ink hover:bg-gold-l">
              <PixelIcon name={copied ? 'check' : 'copy'} size={14} /> {copied ? 'Disalin' : 'Salin'}
            </button>
          </div>
        )}
        {data.countdownTo && <div className="relative mt-4"><Countdown to={data.countdownTo} now={now} dark /></div>}
        {data.ctaText && data.ctaLink && <div className="relative mt-4"><Cta text={data.ctaText} link={data.ctaLink} onCta={onCta} tone="gold" /></div>}
      </div>
    )
  }

  /* 📜 NOTICE (quest scroll) */
  if (data.kind === 'NOTICE') {
    const t = TONES[data.tone ?? 'info'] ?? TONES.info
    return (
      <div className="px-pop relative">
        <div className="h-4 bg-[#8A6440]" style={{ boxShadow: '0 0 0 3px #2E2216', marginInline: '-10px' }} aria-hidden="true" />
        <div className="relative bg-[#F7EBCB] px-6 pb-6 pt-5" style={{ boxShadow: '0 0 0 3px #2E2216', backgroundImage: 'repeating-linear-gradient(0deg, rgba(94,74,51,0.08) 0 2px, transparent 2px 26px)' }}>
          <CloseBtn onClose={onClose} />
          <span className="inline-flex items-center gap-2 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.15em] text-white" style={{ background: t.color, boxShadow: '0 0 0 2px #2E2216' }}>
            <PixelIcon name={t.icon} size={12} /> {t.label}
          </span>
          <h2 id={titleId} className="mt-3 pr-8 font-pixel text-3xl leading-tight">{data.title}</h2>
          {data.body && <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{data.body}</p>}
          {data.countdownTo && <div className="mt-4"><Countdown to={data.countdownTo} now={now} /></div>}
          <div className="mt-5 space-y-2">
            <Cta text={data.ctaText} link={data.ctaLink} onCta={onCta} />
            {onClose && <button type="button" onClick={onClose} className="px-btn px-btn-cream w-full">Oke, mengerti</button>}
          </div>
        </div>
        <div className="h-4 bg-[#8A6440]" style={{ boxShadow: '0 0 0 3px #2E2216', marginInline: '-10px' }} aria-hidden="true" />
      </div>
    )
  }

  /* 🖼️ IMAGE */
  return (
    <div className="px-panel px-pop relative overflow-hidden">
      <div className="flex items-center justify-between gap-3 bg-gold px-4 py-2">
        <h2 id={titleId} className="font-pixel text-lg text-ink">{data.title || 'Pengumuman'}</h2>
        {onClose && <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-11 w-11 place-items-center text-ink hover:bg-black/10"><PixelIcon name="close" size={14} /></button>}
      </div>
      {data.imageUrl ? (
        <div className="relative aspect-[4/5] w-full bg-slot">
          <Image src={data.imageUrl} alt={data.title || 'Promo EterShop'} fill className="object-cover" sizes="448px" unoptimized={!data.imageUrl.startsWith('/')} />
        </div>
      ) : (
        <div className="grid aspect-[4/5] place-items-center bg-slot text-sm text-ink-2">Belum ada gambar</div>
      )}
      {(data.body || (data.ctaText && data.ctaLink)) && (
        <div className="space-y-3 p-4">
          {data.body && <p className="whitespace-pre-line text-sm text-ink-2">{data.body}</p>}
          <Cta text={data.ctaText} link={data.ctaLink} onCta={onCta} />
        </div>
      )}
    </div>
  )
}
