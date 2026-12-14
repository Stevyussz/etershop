'use client'

import { useEffect, useRef } from 'react'

interface Flake {
  x: number
  y: number
  size: number
  vy: number
  vx: number
  alpha: number
  wobble: number
  wobbleSpeed: number
  kind: 'square' | 'cross'
}

/**
 * Lightweight Minecraft-style pixel snowfall overlay.
 * Uses crisp two-tone pixel flakes (pure white core + subtle ice-blue pixel shadow)
 * so falling snow stays clearly visible over both frosty daylight backgrounds and white cards.
 */
export function WinterSnowfall({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!active) return
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    let rafId = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const count = width < 640 ? 30 : 56
    const makeFlake = (randomY: boolean): Flake => {
      const r = Math.random()
      const kind: 'square' | 'cross' = r > 0.78 ? 'cross' : 'square'
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -10 - Math.random() * 24,
        size: kind === 'cross' ? 2 : r < 0.4 ? 3 : 4,
        vy: 0.55 + Math.random() * 0.85,
        vx: -0.18 + Math.random() * 0.4,
        alpha: 0.72 + Math.random() * 0.25,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.008 + Math.random() * 0.014,
        kind,
      }
    }

    const flakes: Flake[] = Array.from({ length: count }, () => makeFlake(true))

    const tick = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height)
        for (const f of flakes) {
          f.wobble += f.wobbleSpeed
          f.y += f.vy
          f.x += f.vx + Math.sin(f.wobble) * 0.3
          if (f.y > height + 10) {
            f.y = -10
            f.x = Math.random() * width
          } else if (f.x < -10) {
            f.x = width + 6
          } else if (f.x > width + 10) {
            f.x = -6
          }
          const rx = Math.round(f.x)
          const ry = Math.round(f.y)

          if (f.kind === 'cross') {
            const p = f.size
            // Crisp icy-blue pixel shadow so snow stays visible over light cards too
            ctx.globalAlpha = f.alpha * 0.48
            ctx.fillStyle = '#3B82C4'
            ctx.fillRect(rx - p + 1, ry + 1, p * 3, p)
            ctx.fillRect(rx + 1, ry - p + 1, p, p * 3)
            // Pure white pixel cross crystal
            ctx.globalAlpha = f.alpha
            ctx.fillStyle = '#FFFFFF'
            ctx.fillRect(rx - p, ry, p * 3, p)
            ctx.fillRect(rx, ry - p, p, p * 3)
          } else {
            ctx.globalAlpha = f.alpha * 0.48
            ctx.fillStyle = '#3B82C4'
            ctx.fillRect(rx + 1, ry + 1, f.size, f.size)
            ctx.globalAlpha = f.alpha
            ctx.fillStyle = '#FFFFFF'
            ctx.fillRect(rx, ry, f.size, f.size)
          }
        }
        ctx.globalAlpha = 1
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    window.addEventListener('resize', resize, { passive: true })

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [active])

  if (!active) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full print-hide"
    />
  )
}
