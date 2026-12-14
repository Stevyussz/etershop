'use client'

import { useState } from 'react'
import Image from 'next/image'
import { PixelCover } from '@/components/pixel/PixelCover'
import type { SpriteName } from '@/components/pixel/PixelArt'
import { isSafeImageUrl } from '@/lib/product'

/** Main image with clickable thumbnails (marketplace style). Falls back to a pixel cover. */
export function ProductGallery({ images, title, fallback }: { images: string[]; title: string; fallback: SpriteName }) {
  const [active, setActive] = useState(0)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const current = images[active]

  const useSquareArt = !isSafeImageUrl(current) || current.startsWith('/covers/') || failedSrc === current

  return (
    <div>
      <div className="px-slot relative aspect-square w-full overflow-hidden">
        {!useSquareArt ? (
          <Image
            src={current}
            alt={images.length > 1 ? `${title}, foto ${active + 1} dari ${images.length}` : title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 40vw"
            className="object-cover"
            unoptimized={!current.startsWith('/')}
            onError={() => setFailedSrc(current)}
          />
        ) : (
          <PixelCover kind={fallback} ratio="1/1" className="h-full w-full" label={`Ilustrasi ${title}`} />
        )}
      </div>

      {images.length > 1 && (
        <div role="group" aria-label="Foto produk" className="no-scrollbar mt-4 flex gap-3 overflow-x-auto p-1">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={i === active}
              aria-label={`Lihat foto ${i + 1}`}
              className="px-slot relative block h-14 w-24 shrink-0 overflow-hidden p-0"
            >
              <Image src={src} alt="" fill sizes="64px" className="object-cover" unoptimized={!src.startsWith('/')} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
