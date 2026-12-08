'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { PixelIcon } from '@/components/pixel/PixelIcon'

export interface HeroSlide {
  id: string
  kicker: string
  title: string
  description: string
  ctaLabel: string
  href: string
  image: string
  imageAlt: string
  external?: boolean
}

const SLIDES: HeroSlide[] = [
  {
    id: 'store-overview',
    kicker: '530+ Order Sukses · Diskon s/d 30% · Bergaransi',
    title: 'Produk & Jasa Minecraft, Tinggal Pilih & Jadi.',
    description:
      'Hosting EterHost, Skin Custom 3D, Realms, Addon Bedrock, Website, Desain Logo & Banner, sampai Intro 3D. Bayar QRIS atau DP 50%.',
    ctaLabel: 'Pilih Produk',
    href: '#katalog-produk',
    image: '/covers/intro-animasi-3d.png',
    imageAlt: 'Etalase produk dan jasa Minecraft EterShop',
  },
  {
    id: 'skin-custom',
    kicker: 'Skin Custom 3D · Mulai Rp 15.000',
    title: 'Bikin Karakter Minecraft Kamu Tampil Paling Beda.',
    description:
      'Tersedia paket Basic 64x64, Epic 128x128, sampai Pro 256x256 bebas request armor, efek glow, dan revisi rapi.',
    ctaLabel: 'Lihat Paket Skin',
    href: '/product/skin-mc-epic-custom',
    image: '/covers/skin-minecraft.png',
    imageAlt: 'Jasa Skin Custom 3D Minecraft',
  },
  {
    id: 'addon-bedrock',
    kicker: 'Addon Bedrock Custom · Mulai Rp 10.000+',
    title: 'Wujudkan Ide Addon Sendiri Tanpa Coding.',
    description:
      'Item, senjata, mob, armor, hingga sistem gameplay custom untuk Realm dan server kamu. Kirim konsep, kami kerjakan.',
    ctaLabel: 'Lihat Jasa Addon',
    href: '/product/jasa-bikin-addon-minecraft-custom',
    image: '/covers/addon-minecraft.png',
    imageAlt: 'Jasa pembuatan Addon Minecraft Bedrock custom',
  },
  {
    id: 'realms',
    kicker: 'Minecraft Realms · Garansi Full 30 Hari',
    title: 'Main Bareng 24/7 di Server Resmi Mojang.',
    description:
      'Cuma Rp 25.000, proses cepat tanpa ribet setting akun tambahan. Stabil untuk survival, creative, dan komunitas kecil.',
    ctaLabel: 'Pesan Realms',
    href: '/product/minecraft-realms-basic-plus',
    image: '/covers/realms.png',
    imageAlt: 'Minecraft Realms resmi 30 hari',
  },
]

const AUTO_INTERVAL_MS = 6000

export function HeroBannerSlider() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStartX = useRef<number | null>(null)

  const total = SLIDES.length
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

  const slide = SLIDES[active]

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
      className="relative flex min-h-[290px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-[#111827] text-white sm:min-h-[340px] lg:col-span-8 lg:h-[372px]"
    >
      {/* Slide Artwork Stack positioned right so left text area stays 100% clean */}
      {SLIDES.map((item, idx) => (
        <Image
          key={item.id}
          src={item.image}
          alt={item.imageAlt}
          fill
          priority={idx === 0}
          sizes="(max-width: 1024px) 100vw, 66vw"
          className={`object-cover object-right transition-opacity duration-500 ${idx === active ? 'opacity-100' : 'opacity-0'}`}
          style={{ imageRendering: 'pixelated' }}
        />
      ))}

      {/* Solid left text backdrop cleanly masking any cover signboard text on bottom-left */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, #111827 0%, #111827 52%, rgba(17, 24, 39, 0.88) 66%, rgba(17, 24, 39, 0.25) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Slide Content */}
      <div className="relative z-10 flex flex-1 flex-col justify-between p-6 sm:p-8">
        <div className="max-w-xl space-y-2.5">
          <p className="text-xs font-bold tracking-wide text-[#7DD3FC]">{slide.kicker}</p>
          {active === 0 ? (
            <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-[34px]">
              {slide.title}
            </h1>
          ) : (
            <p className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-[34px]">
              {slide.title}
            </p>
          )}
          <p className="max-w-lg text-sm leading-relaxed text-[#E5E7EB] sm:text-[15px]">
            {slide.description}
          </p>
        </div>

        {/* Bottom Controls Row: CTA on left, Indicators + Prev/Next on right */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          {slide.href.startsWith('#') ? (
            <a
              href={slide.href}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0284C7] px-5 text-sm font-bold text-white transition hover:bg-[#0369A1]"
            >
              {slide.ctaLabel}
              <PixelIcon name="arrow" rotate={180} size={10} />
            </a>
          ) : (
            <Link
              href={slide.href}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0284C7] px-5 text-sm font-bold text-white transition hover:bg-[#0369A1]"
            >
              {slide.ctaLabel}
              <PixelIcon name="arrow" rotate={180} size={10} />
            </Link>
          )}

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih slide promo">
              {SLIDES.map((item, idx) => {
                const isCurrent = idx === active
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`Slide ${idx + 1}: ${item.title}`}
                    onClick={() => setActive(idx)}
                    className={`h-2 rounded-full transition-all ${
                      isCurrent ? 'w-6 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                )
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={prev}
                aria-label="Slide sebelumnya"
                className="grid h-10 w-10 place-items-center rounded-lg bg-white/90 text-[#111827] transition hover:bg-white"
              >
                <PixelIcon name="arrow" size={11} />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Slide berikutnya"
                className="grid h-10 w-10 place-items-center rounded-lg bg-white/90 text-[#111827] transition hover:bg-white"
              >
                <PixelIcon name="arrow" rotate={180} size={11} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
