'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { PixelIcon, type PixelIconName } from '@/components/pixel/PixelIcon'
import { isNavActive } from './Navbar'

const SLOTS: { href: string; label: string; icon: PixelIconName }[] = [
  { href: '/', label: 'Beranda', icon: 'home' },
  { href: '/topup', label: 'Top Up', icon: 'bolt' },
  { href: '/shop', label: 'Toko', icon: 'pickaxe' },
  { href: '/topup/track', label: 'Lacak', icon: 'map' },
  { href: '/wishlist', label: 'Wishlist', icon: 'heart' },
]

/** Hotbar-style bottom navigation, mobile only. */
export function MobileHotbar() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-50 border-t-[3px] border-ink bg-[#3a2d1f] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 gap-1.5">
        {SLOTS.map(({ href, label, icon }) => {
          const active = isNavActive(pathname, href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 ${active ? 'bg-gold-l text-ink' : 'bg-[#5a4630] text-[#F2EAD3]'}`}
                style={{
                  boxShadow: active
                    ? '0 0 0 3px #F2B318, inset 3px 3px 0 0 rgb(255 255 255 / 0.6)'
                    : 'inset 3px 3px 0 0 rgb(0 0 0 / 0.35), inset -3px -3px 0 0 rgb(255 255 255 / 0.08)',
                }}
              >
                <PixelIcon name={icon} size={20} />
                <span className="font-pixel text-xs leading-none">{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
