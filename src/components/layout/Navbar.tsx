'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, usePathname } from 'next/navigation'
import { CartSheet } from '@/components/cart/CartSheet'
import { PixelIcon, type PixelIconName } from '@/components/pixel/PixelIcon'
import { useWishlistStore } from '@/lib/wishlistStore'
import { useMounted } from '@/lib/useMounted'

const navLinks: { href: string; label: string; icon: PixelIconName; external?: boolean; subtle?: boolean }[] = [
  { href: '/shop', label: 'Katalog', icon: 'pickaxe' },
  { href: '/shop?category=hosting', label: 'EterHost', icon: 'bolt' },
  { href: '/lacak', label: 'Lacak', icon: 'map' },
  { href: '/bantuan', label: 'Bantuan', icon: 'info' },
  { href: '/topup', label: 'Top Up', icon: 'coin', subtle: true },
]

export function isNavActive(pathname: string | null, href: string) {
  if (!pathname) return false
  if (href === '/') return pathname === '/'
  if (href === '/topup') return pathname === '/topup' || pathname.startsWith('/topup/')
  if (href === '/shop?category=hosting') return false
  if (href === '/shop') return pathname.startsWith('/shop') || pathname.startsWith('/product')
  if (href === '/bantuan') return pathname.startsWith('/bantuan') || pathname.startsWith('/tiket') || pathname.startsWith('/faq')
  return pathname.startsWith(href)
}

export function Navbar() {
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const router = useRouter()
  const pathname = usePathname()
  const mounted = useMounted()
  const storedWishlist = useWishlistStore(s => s.ids.length)
  const wishlistCount = mounted ? storedWishlist : 0

  const mobileOpen = mobileOpenPath === pathname

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpenPath(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileOpen])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    router.push(`/search?q=${encodeURIComponent(query.trim())}`)
    setMobileOpenPath(null)
    setQuery('')
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-panel text-ink">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between gap-3 lg:gap-5">
          {/* Brand Lockup */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 group" aria-label="EterShop, ke beranda">
            <span className="relative block h-9 w-9 overflow-hidden rounded-xl ring-1 ring-ink/10 shadow-sm transition-transform duration-150 group-hover:scale-105">
              <Image src="/logo.jpg" alt="" fill sizes="36px" className="object-cover" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-xl font-extrabold tracking-tight text-ink">
                Eter<span className="text-grass-d">Shop</span>
              </span>
              <span className="mt-0.5 font-pixel text-[10px] font-semibold text-ink-2">
                Minecraft Store
              </span>
            </span>
          </Link>

          {/* Direct Inline Search (Desktop) */}
          <form onSubmit={handleSearch} role="search" className="relative hidden max-w-sm flex-1 md:block">
            <label htmlFor="nav-search" className="sr-only">Cari produk Minecraft</label>
            <PixelIcon name="search" size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              id="nav-search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Cari hosting, skin, addon, realms..."
              className="w-full rounded-xl border border-border bg-cream py-2 pl-10 pr-4 text-sm text-ink placeholder:text-ink-3 transition-colors focus:border-grass-d focus:bg-[#F8F9FA] focus:outline-none"
            />
          </form>

          {/* Primary Minecraft-First Navigation */}
          <nav aria-label="Menu utama" className="hidden items-center gap-1 lg:flex">
            {navLinks.map(({ href, label, icon, external, subtle }) => {
              const active = !external && isNavActive(pathname, href)
              const cls = `inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-sky-l text-grass-d'
                  : subtle
                    ? 'text-ink-3 hover:bg-panel-2 hover:text-ink'
                    : 'text-ink-2 hover:bg-panel-2 hover:text-ink'
              }`
              return external ? (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer" className={cls}>
                  <PixelIcon name={icon} size={13} className="text-grass" />
                  {label}
                </a>
              ) : (
                <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={cls}>
                  <PixelIcon name={icon} size={13} className={active ? 'text-grass-d' : 'text-ink-3'} />
                  {label}
                </Link>
              )
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2">
            <Link
              href="/wishlist"
              aria-label={`Wishlist, ${wishlistCount} produk`}
              className="px-btn px-btn-cream px-btn-icon relative hidden md:inline-flex"
            >
              <PixelIcon name={wishlistCount > 0 ? 'heart' : 'heartOutline'} size={17} className={wishlistCount > 0 ? 'text-redstone' : 'text-ink-2'} />
              {wishlistCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-redstone px-1 text-[11px] font-bold text-white shadow-sm">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <CartSheet />
            <button
              type="button"
              className="px-btn px-btn-cream px-btn-icon lg:hidden"
              onClick={() => setMobileOpenPath(o => (o === pathname ? null : pathname))}
              aria-label="Menu"
              aria-expanded={mobileOpen}
              aria-controls="menu-mobile"
            >
              <PixelIcon name={mobileOpen ? 'close' : 'menu'} size={16} />
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileOpen && (
          <div id="menu-mobile" className="border-t border-border pb-5 pt-4 lg:hidden">
            <form onSubmit={handleSearch} role="search" className="mb-4 flex items-center gap-2">
              <label htmlFor="mobile-search" className="sr-only">Cari produk</label>
              <input
                id="mobile-search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Cari hosting, skin, addon, realms..."
                className="px-input min-h-11 py-2 text-sm"
              />
              <button type="submit" className="px-btn px-btn-sm min-h-11 shrink-0 px-4">Cari</button>
            </form>
            <nav aria-label="Menu mobile" className="grid grid-cols-2 gap-2">
              {[
                ...navLinks,
                { href: '/wishlist', label: `Wishlist${wishlistCount ? ` (${wishlistCount})` : ''}`, icon: 'heart' as PixelIconName },
                { href: '/terms', label: 'Syarat & Ketentuan', icon: 'scroll' as PixelIconName },
                { href: 'https://dsc.gg/etershop', label: 'Discord', icon: 'chat' as PixelIconName, external: true },
              ].map(({ href, label, icon, external }) => {
                const active = !external && isNavActive(pathname, href)
                return (
                  <Link
                    key={href}
                    href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${
                      active
                        ? 'border-grass bg-sky-l text-grass-d'
                        : 'border-border bg-cream text-ink hover:bg-panel-2'
                    }`}
                  >
                    <PixelIcon name={icon} size={14} className={active ? 'text-grass-d' : 'text-ink-2'} />
                    {label}
                  </Link>
                )
              })}
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
