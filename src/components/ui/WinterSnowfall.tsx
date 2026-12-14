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
  tint: string
}

/**
 * Lightweight Minecraft-style pixel snowfall overlay (tiny square flakes on a single canvas).
 * Auto-pauses when tab is hidden and disables itself for prefers-reduced-motion.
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

    const count = width < 640 ? 28 : 54
    const tints = ['#FFFFFF', '#F0F9FF', '#E0F2FE', '#BAE6FD']
    const makeFlake = (randomY: boolean): Flake => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -8 - Math.random() * 24,
      size: Math.random() < 0.35 ? 2 : Math.random() < 0.78 ? 3 : 5,
      vy: 0.5 + Math.random() * 0.85,
      vx: -0.18 + Math.random() * 0.4,
      alpha: 0.55 + Math.random() * 0.4,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.008 + Math.random() * 0.014,
      tint: tints[Math.floor(Math.random() * tints.length)],
    })

    const flakes: Flake[] = Array.from({ length: count }, () => makeFlake(true))

    const tick = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height)
        for (const f of flakes) {
          f.wobble += f.wobbleSpeed
          f.y += f.vy
          f.x += f.vx + Math.sin(f.wobble) * 0.28
          if (f.y > height + 8) {
            f.y = -8
            f.x = Math.random() * width
          } else if (f.x < -8) {
            f.x = width + 4
          } else if (f.x > width + 8) {
            f.x = -4
          }
          ctx.globalAlpha = f.alpha
          ctx.fillStyle = f.tint
          ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size)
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
