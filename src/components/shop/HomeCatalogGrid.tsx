'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ProductCard, type CardProduct } from '@/components/product/ProductCard'
import { Sprite, spriteForCategory } from '@/components/pixel/PixelArt'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { priceRange } from '@/lib/product'

export interface HomeCategory {
  id: string
  name: string
  slug: string
  count: number
}

type SortMode = 'popular' | 'cheapest' | 'newest'

export function HomeCatalogGrid({
  categories,
  products,
}: {
  categories: HomeCategory[]
  products: CardProduct[]
}) {
  const [activeCat, setActiveCat] = useState<string>('all')
  const [sort, setSort] = useState<SortMode>('popular')

  const visibleProducts = useMemo(() => {
    const filtered = activeCat === 'all'
      ? products
      : products.filter((p) => p.category.slug === activeCat)

    const copy = [...filtered]
    if (sort === 'cheapest') {
      copy.sort((a, b) => priceRange(a).min - priceRange(b).min)
    } else if (sort === 'newest') {
      copy.sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    } else {
      copy.sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0))
    }
    return copy
  }, [activeCat, products, sort])

  return (
    <section id="katalog-produk" aria-labelledby="katalog-title" className="space-y-5">
      {/* Header + Flat Inline Sort Controls (no nested box) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="katalog-title" className="px-title text-2xl text-ink sm:text-[26px]">
            Katalog Produk &amp; Jasa Minecraft
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Klik kategori untuk filter cepat, lalu pilih paket yang sesuai kebutuhanmu.
          </p>
        </div>

        <div className="flex items-center gap-4 self-start text-sm sm:self-auto" role="group" aria-label="Urutkan produk">
          {(
            [
              ['popular', 'Terlaris'],
              ['cheapest', 'Termurah'],
              ['newest', 'Terbaru'],
            ] as [SortMode, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSort(key)}
              aria-pressed={sort === key}
              className={`min-h-9 border-b-2 pb-1 text-xs font-bold transition-colors ${
                sort === key
                  ? 'border-ink text-ink'
                  : 'border-transparent text-ink-3 hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 1-Click Category Filter Tabs */}
      <div className="-mx-4 px-4 sm:mx-0 sm:px-0">
        <div
          role="tablist"
          aria-label="Filter kategori produk Minecraft"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCat === 'all'}
            onClick={() => setActiveCat('all')}
            className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors ${
              activeCat === 'all'
                ? 'border-ink bg-ink text-white'
                : 'border-border bg-panel text-ink hover:border-line-strong hover:bg-panel-2'
            }`}
          >
            <PixelIcon name="grid" size={13} />
            <span>Semua</span>
            <span className={`text-xs tabular ${activeCat === 'all' ? 'text-white/75' : 'text-ink-3'}`}>
              {products.length}
            </span>
          </button>

          {categories.map((cat) => {
            const selected = activeCat === cat.slug
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveCat(cat.slug)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors ${
                  selected
                    ? 'border-ink bg-ink text-white'
                    : 'border-border bg-panel text-ink hover:border-line-strong hover:bg-panel-2'
                }`}
              >
                <Sprite name={spriteForCategory(cat.name)} size={18} />
                <span>{cat.name}</span>
                <span className={`text-xs tabular ${selected ? 'text-white/75' : 'text-ink-3'}`}>
                  {cat.count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Live Product Grid */}
      {visibleProducts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 border-y border-border py-12 text-center">
          <Sprite name="chestOpen" size={56} />
          <p className="font-display text-lg font-bold text-ink">Belum ada produk di kategori ini</p>
          <button type="button" onClick={() => setActiveCat('all')} className="px-btn px-btn-sm">
            Tampilkan semua produk
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Flat Canvas Link Row (no extra wrapper box) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm">
        <p className="text-ink-2">
          Butuh request khusus di luar paket? <strong className="font-semibold text-ink">Bisa konsultasi gratis dulu.</strong>
        </p>
        <Link href="/shop" className="inline-flex items-center gap-1.5 font-bold text-grass-d hover:underline underline-offset-4">
          Buka filter harga lengkap <PixelIcon name="arrow" rotate={180} size={10} />
        </Link>
      </div>
    </section>
  )
}
