'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { PixelIcon, type PixelIconName } from '@/components/pixel/PixelIcon'
import { isNavActive } from './Navbar'

const SLOTS: { href: string; label: string; icon: PixelIconName }[] = [
  { href: '/', label: 'Beranda', icon: 'home' },
  { href: '/shop', label: 'Katalog', icon: 'pickaxe' },
  { href: '/lacak', label: 'Lacak', icon: 'map' },
  { href: '/wishlist', label: 'Wishlist', icon: 'heart' },
  { href: '/topup', label: 'Top Up', icon: 'coin' },
]

/** Clean frosted bottom bar, mobile only — Minecraft catalog prioritized. */
export function MobileHotbar() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-panel px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-2px_10px_rgb(17_24_39/0.06)] md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 gap-1">
        {SLOTS.map(({ href, label, icon }) => {
          const active = isNavActive(pathname, href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-13 flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                  active ? 'bg-sky-l text-grass-d' : 'text-ink-2 hover:bg-panel-2'
                }`}
              >
                <PixelIcon name={icon} size={18} />
                <span className="text-[11px] font-bold leading-none">{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
