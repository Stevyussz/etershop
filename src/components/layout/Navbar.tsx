'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, usePathname } from 'next/navigation'
import { CartSheet } from '@/components/cart/CartSheet'
import { Menu, X, Zap, Search, Heart, LayoutGrid, Users, MapPin } from 'lucide-react'
import { useWishlistStore } from '@/lib/wishlistStore'

const navLinks = [
  { href: '/topup', label: 'Top Up', icon: Zap },
  { href: '/shop', label: 'Katalog', icon: LayoutGrid },
  { href: '/topup/track', label: 'Lacak Pesanan', icon: MapPin },
  { href: 'https://dsc.gg/etershop', label: 'Komunitas', icon: Users, external: true },
]

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const pathname = usePathname()
  const wishlistCount = useWishlistStore(s => s.ids.length)

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close mobile menu on route change
  useEffect(() => { setMobileOpen(false) }, [pathname])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    router.push(`/search?q=${encodeURIComponent(query.trim())}`)
    setSearchOpen(false)
    setQuery('')
  }

  return (
    <header className={`sticky top-0 z-50 w-full transition-all duration-300 ${
      scrolled
        ? 'border-b border-violet-500/10 bg-[#09090f]/90 backdrop-blur-2xl shadow-[0_1px_20px_rgba(0,0,0,0.4)]'
        : 'border-b border-violet-500/5 bg-[#09090f]/60 backdrop-blur-xl'
    }`}>
      <div className="container mx-auto px-4">
        <div className="h-16 flex items-center justify-between gap-3">

          {/* ── Logo ── */}
          <Link href="/topup" className="flex items-center space-x-2.5 flex-shrink-0 group">
            <div className="relative h-8 w-8 overflow-hidden rounded-xl ring-1 ring-violet-500/30 group-hover:ring-violet-400/60 transition-all">
              <Image src="/logo.jpg" alt="Etershop Logo" fill className="object-cover" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-white">
              Eter<span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">Shop</span>
            </span>
          </Link>

          {/* ── Desktop Nav ── */}
          {!searchOpen && (
            <nav className="hidden md:flex items-center gap-0.5 flex-1 justify-center">
              {navLinks.map(({ href, label, icon: Icon, external }) => {
                const isActive = !external && (pathname === href || (href !== '/topup' && pathname?.startsWith(href)))
                return (
                  <Link
                    key={href}
                    href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'text-white bg-violet-500/15 border border-violet-500/20'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? 'text-violet-400' : ''}`} />
                    {label}
                  </Link>
                )
              })}
            </nav>
          )}

          {/* ── Search Bar (inline desktop) ── */}
          {searchOpen && (
            <form onSubmit={handleSearch} className="hidden md:flex items-center gap-2 flex-1 max-w-sm mx-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Cari produk…"
                  className="w-full h-10 pl-10 pr-3 rounded-xl bg-white/5 border border-violet-500/20 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500/40 text-sm transition-all"
                />
              </div>
              <button
                type="button"
                onClick={() => { setSearchOpen(false); setQuery('') }}
                className="h-9 w-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          )}

          {/* ── Right Actions ── */}
          <div className="flex items-center gap-1.5">
            {/* Search toggle */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label="Cari produk"
              className={`hidden md:flex items-center justify-center h-9 w-9 rounded-xl border transition-all ${
                searchOpen
                  ? 'border-violet-500/30 bg-violet-500/10 text-violet-300'
                  : 'border-white/10 bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 hover:border-white/20'
              }`}
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Wishlist */}
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative hidden md:flex items-center justify-center h-9 w-9 rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/20 transition-all"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <CartSheet />

            {/* Mobile toggle */}
            <button
              className="md:hidden flex items-center justify-center h-9 w-9 rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-white transition-all"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* ── Mobile Menu ── */}
        {mobileOpen && (
          <div className="md:hidden border-t border-white/5 py-3 pb-4 space-y-1">
            {/* Mobile Search */}
            <form onSubmit={handleSearch} className="flex items-center gap-2 px-1 mb-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Cari produk…"
                  className="w-full h-10 pl-10 pr-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500/40 text-sm"
                />
              </div>
              <button type="submit" className="h-10 px-4 rounded-xl bg-violet-500/20 text-violet-300 text-sm font-bold hover:bg-violet-500/30 transition-all">
                Cari
              </button>
            </form>

            {navLinks.map(({ href, label, icon: Icon, external }) => {
              const isActive = !external && pathname === href
              return (
                <Link
                  key={href}
                  href={href}
                  target={external ? '_blank' : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'text-white bg-violet-500/10 border border-violet-500/15'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-violet-400' : 'text-slate-500'}`} />
                  {label}
                </Link>
              )
            })}

            <Link
              href="/wishlist"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-rose-300 hover:bg-rose-500/5 transition-all"
            >
              <Heart className="h-4 w-4 text-rose-400" />
              Wishlist
              {wishlistCount > 0 && (
                <span className="ml-auto text-xs font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full">{wishlistCount}</span>
              )}
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}
