'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, usePathname } from 'next/navigation'
import { CartSheet } from '@/components/cart/CartSheet'
import { PixelIcon, type PixelIconName } from '@/components/pixel/PixelIcon'
import { useWishlistStore } from '@/lib/wishlistStore'
import { useMounted } from '@/lib/useMounted'

const navLinks: { href: string; label: string; icon: PixelIconName; external?: boolean }[] = [
  { href: '/topup', label: 'Top Up', icon: 'bolt' },
  { href: '/shop', label: 'Toko Minecraft', icon: 'pickaxe' },
  { href: '/lacak', label: 'Lacak Pesanan', icon: 'map' },
  { href: '/bantuan', label: 'Bantuan', icon: 'info' },
]

export function isNavActive(pathname: string | null, href: string) {
  if (!pathname) return false
  if (href === '/') return pathname === '/'
  if (href === '/topup') return pathname === '/topup' || pathname.startsWith('/topup/')
  if (href === '/shop') return pathname.startsWith('/shop') || pathname.startsWith('/product')
  if (href === '/bantuan') return pathname.startsWith('/bantuan') || pathname.startsWith('/tiket') || pathname.startsWith('/faq')
  return pathname.startsWith(href)
}

export function Navbar() {
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null)
  const [searchOpenPath, setSearchOpenPath] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const pathname = usePathname()
  const mounted = useMounted()
  const storedWishlist = useWishlistStore(s => s.ids.length)
  const wishlistCount = mounted ? storedWishlist : 0

  const mobileOpen = mobileOpenPath === pathname
  const searchOpen = searchOpenPath === pathname

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  useEffect(() => {
    if (!mobileOpen && !searchOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMobileOpenPath(null); setSearchOpenPath(null) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileOpen, searchOpen])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    router.push(`/search?q=${encodeURIComponent(query.trim())}`)
    setSearchOpenPath(null)
    setMobileOpenPath(null)
    setQuery('')
  }

  return (
    <header className="grass-top sticky top-0 z-50 w-full text-white">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link href="/" className="flex flex-shrink-0 items-center gap-2.5" aria-label="EterShop, ke beranda">
            <span className="relative block h-9 w-9 overflow-hidden" style={{ boxShadow: '0 0 0 3px #1D4A0C' }}>
              <Image src="/logo.jpg" alt="" fill sizes="36px" className="object-cover" />
            </span>
            <span className="px-title text-2xl text-white" style={{ textShadow: '2px 2px 0 #1D4A0C' }}>
              Eter<span className="text-gold">Shop</span>
            </span>
          </Link>

          {!searchOpen && (
            <nav aria-label="Menu utama" className="hidden flex-1 items-center justify-center gap-1 lg:flex">
              {navLinks.map(({ href, label, icon }) => {
                const active = isNavActive(pathname, href)
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-11 items-center gap-2 px-3 font-pixel text-base transition-colors ${
                      active ? 'bg-[#1D4A0C] text-gold' : 'text-white hover:bg-[#1D4A0C]/60'
                    }`}
                    style={active ? { boxShadow: 'inset 3px 3px 0 0 rgb(0 0 0 / 0.3)' } : undefined}
                  >
                    <PixelIcon name={icon} size={16} />
                    {label}
                  </Link>
                )
              })}
            </nav>
          )}

          {searchOpen && (
            <form onSubmit={handleSearch} role="search" className="mx-2 hidden max-w-md flex-1 items-center gap-3 md:flex">
              <label htmlFor="nav-search" className="sr-only">Cari produk</label>
              <input
                id="nav-search"
                ref={searchRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Cari skin, hosting, addon..."
                className="px-input min-h-10 py-1.5 text-sm"
              />
              <button type="submit" className="px-btn px-btn-gold px-btn-sm">Cari</button>
              <button
                type="button"
                onClick={() => { setSearchOpenPath(null); setQuery('') }}
                aria-label="Tutup pencarian"
                className="grid h-11 w-11 place-items-center text-white hover:text-gold"
              >
                <PixelIcon name="close" size={14} />
              </button>
            </form>
          )}

          <div className="flex items-center gap-3">
            {!searchOpen && (
              <button
                type="button"
                onClick={() => setSearchOpenPath(pathname)}
                aria-label="Cari produk"
                className="px-btn px-btn-cream px-btn-icon hidden md:inline-flex"
              >
                <PixelIcon name="search" size={18} />
              </button>
            )}
            <Link href="/wishlist" aria-label={`Wishlist, ${wishlistCount} produk`} className="px-btn px-btn-cream px-btn-icon relative hidden md:inline-flex">
              <PixelIcon name={wishlistCount > 0 ? 'heart' : 'heartOutline'} size={18} className={wishlistCount > 0 ? 'text-redstone' : ''} />
              {wishlistCount > 0 && (
                <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center bg-redstone px-1 font-sans text-xs font-bold text-white" style={{ boxShadow: '0 0 0 2px #2E2216' }}>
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

        {mobileOpen && (
          <div id="menu-mobile" className="pb-6 pt-2 lg:hidden">
            <form onSubmit={handleSearch} role="search" className="mb-4 flex items-center gap-3">
              <label htmlFor="mobile-search" className="sr-only">Cari produk</label>
              <input
                id="mobile-search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Cari skin, hosting, addon..."
                className="px-input"
              />
              <button type="submit" className="px-btn px-btn-gold">Cari</button>
            </form>
            <nav aria-label="Menu mobile" className="grid grid-cols-2 gap-3">
              {[...navLinks, { href: '/wishlist', label: `Wishlist${wishlistCount ? ` (${wishlistCount})` : ''}`, icon: 'heart' as PixelIconName }, { href: '/terms', label: 'Syarat & Ketentuan', icon: 'scroll' as PixelIconName }, { href: 'https://dsc.gg/etershop', label: 'Discord', icon: 'chat' as PixelIconName, external: true }].map(({ href, label, icon, external }) => {
                const active = !external && isNavActive(pathname, href)
                return (
                  <Link
                    key={href}
                    href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-12 items-center gap-2 px-3 font-pixel text-base ${active ? 'bg-[#1D4A0C] text-gold' : 'bg-[#245910] text-white'}`}
                    style={{ boxShadow: 'inset 3px 3px 0 0 rgb(0 0 0 / 0.25)' }}
                  >
                    <PixelIcon name={icon} size={16} />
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
