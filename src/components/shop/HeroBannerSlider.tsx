'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { PixelIcon } from '@/components/pixel/PixelIcon'

export interface HeroSlide {
  id: string
  alt: string
  href: string
  image: string
}

const WINTER_SLIDE: HeroSlide = {
  id: 'winter-sale',
  alt: 'Winter Sale Akhir Tahun EterShop - Ekstra Diskon 10% dengan kode WINTER26',
  href: '#katalog-produk',
  image: '/banners/slide-0-winter.webp',
}

const BASE_SLIDES: HeroSlide[] = [
  {
    id: 'store-overview',
    alt: 'EterShop - Toko Produk & Jasa Minecraft Terlengkap, Diskon s/d 40%, Mulai Rp 10.000',
    href: '#katalog-produk',
    image: '/banners/slide-1-store.webp',
  },
  {
    id: 'skin-custom',
    alt: 'Skin Custom 3D & Remake Skin Minecraft Mulai Rp 15.000, Bisa DP 50%',
    href: '/product/skin-mc-epic-custom',
    image: '/banners/slide-2-skin.webp',
  },
  {
    id: 'addon-bedrock',
    alt: 'Jasa Addon Bedrock Full Custom Mulai Rp 10.000+, Konsultasi Gratis',
    href: '/product/jasa-addon-minecraft-custom',
    image: '/banners/slide-3-addon.webp',
  },
  {
    id: 'realms',
    alt: 'Minecraft Realms Resmi Online 24/7, Rp 25.000 / 30 Hari, Garansi Penuh',
    href: '/product/minecraft-realms',
    image: '/banners/slide-4-realms.webp',
  },
]

const AUTO_INTERVAL_MS = 5500

/** Pure full-bleed image banner carousel (zero HTML text overlay). */
export function HeroBannerSlider({ winterMode = false }: { winterMode?: boolean }) {
  const slides = winterMode ? [WINTER_SLIDE, ...BASE_SLIDES] : BASE_SLIDES
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStartX = useRef<number | null>(null)

  const total = slides.length
  const safeActive = active % total
  const next = useCallback(() => setActive((i) => (i + 1) % total), [total])
  const prev = useCallback(() => setActive((i) => (i - 1 + total) % total), [total])

  useEffect(() => {
    if (paused) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(next, AUTO_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [paused, next])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      next()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      prev()
    }
  }

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return
    const delta = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current
    touchStartX.current = null
    if (Math.abs(delta) < 42) return
    if (delta < 0) next()
    else prev()
  }

  const slide = slides[safeActive]

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Banner promo utama EterShop"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="group relative aspect-[1600/740] w-full overflow-hidden rounded-2xl border border-border bg-[#0E1525] lg:col-span-8 lg:aspect-auto lg:h-full"
    >
      {/* Pure Clickable Banner Image Stack */}
      {slides.map((item, idx) => {
        const isCurrent = idx === safeActive
        const img = (
          <Image
            src={item.image}
            alt={item.alt}
            fill
            priority={idx === 0}
            sizes="(max-width: 1024px) 100vw, 66vw"
            className="object-cover"
          />
        )
        const cls = `absolute inset-0 block transition-opacity duration-500 ${
          isCurrent ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
        }`
        return item.href.startsWith('#') ? (
          <a key={item.id} href={item.href} aria-hidden={!isCurrent} tabIndex={isCurrent ? 0 : -1} className={cls}>
            {img}
          </a>
        ) : (
          <Link key={item.id} href={item.href} aria-hidden={!isCurrent} tabIndex={isCurrent ? 0 : -1} className={cls}>
            {img}
          </Link>
        )
      })}

      {/* Minimal Prev / Next Controls (desktop/tablet; mobile uses native touch swipe + dots) */}
      <button
        type="button"
        onClick={prev}
        aria-label="Slide sebelumnya"
        className="absolute left-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#111827]/75 text-white opacity-0 transition hover:bg-[#111827] sm:grid sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <PixelIcon name="arrow" size={11} />
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Slide berikutnya"
        className="absolute right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#111827]/75 text-white opacity-0 transition hover:bg-[#111827] sm:grid sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <PixelIcon name="arrow" rotate={180} size={11} />
      </button>

      {/* Crisp Bottom-Right Slide Indicators */}
      <div
        className="absolute bottom-3.5 right-4 z-20 flex items-center gap-1.5 rounded-full bg-[#111827]/65 px-2.5 py-1.5"
        role="tablist"
        aria-label="Pilih slide promo"
      >
        {slides.map((item, idx) => {
          const isCurrent = idx === safeActive
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              aria-label={`Slide ${idx + 1}: ${item.alt}`}
              onClick={() => setActive(idx)}
              className={`h-2 rounded-full transition-all ${
                isCurrent ? 'w-6 bg-white' : 'w-2 bg-white/45 hover:bg-white/80'
              }`}
            />
          )
        })}
      </div>

      <span className="sr-only" aria-live="polite">{slide.alt}</span>
    </div>
  )
}
