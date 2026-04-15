import Link from 'next/link'
import Image from 'next/image'
import { MessageSquare, Phone, LayoutGrid, ShieldCheck, Store, Zap, Search, Smartphone, Wallet, MapPin, FileText, HelpCircle } from 'lucide-react'

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-violet-500/10 bg-[#060610]">
      <div className="container mx-auto px-4 pt-14 pb-8">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4">

          {/* ── Brand ── */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/topup" className="flex items-center space-x-2.5 mb-4">
              <div className="relative h-8 w-8 overflow-hidden rounded-xl ring-1 ring-violet-500/30">
                <Image src="/logo.jpg" alt="EterShop Logo" fill className="object-cover" />
              </div>
              <span className="font-extrabold text-xl tracking-tight text-white">
                Eter<span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">Shop</span>
              </span>
            </Link>
            <p className="text-slate-500 text-sm max-w-xs leading-relaxed mb-6">
              Teraman, Termurah Se-Isekai. Top Up Games, Token PLN, Pulsa, E-Wallet, dan Jasa Digital — proses otomatis 24 jam.
            </p>
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/15 px-3 py-1.5 rounded-full">
                <ShieldCheck className="h-3.5 w-3.5" />
                Garansi S&K
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-violet-400 bg-violet-500/10 border border-violet-500/15 px-3 py-1.5 rounded-full">
                <Zap className="h-3.5 w-3.5" />
                Instan 1 Detik
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 bg-indigo-500/10 border border-indigo-500/15 px-3 py-1.5 rounded-full">
                <Store className="h-3.5 w-3.5" />
                470+ Order
              </div>
            </div>
          </div>

          {/* ── Navigasi ── */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-xs tracking-widest uppercase text-slate-400">Navigasi</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="/topup" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <Zap className="h-3.5 w-3.5" /> Top Up & PPOB
                </Link>
              </li>
              <li>
                <Link href="/shop" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <LayoutGrid className="h-3.5 w-3.5" /> Katalog Produk
                </Link>
              </li>
              <li>
                <Link href="/topup/track" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <MapPin className="h-3.5 w-3.5" /> Lacak Pesanan
                </Link>
              </li>
              <li>
                <Link href="/faq" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <HelpCircle className="h-3.5 w-3.5" /> FAQ
                </Link>
              </li>
              <li>
                <Link href="/terms" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <FileText className="h-3.5 w-3.5" /> Syarat & Ketentuan
                </Link>
              </li>
            </ul>
          </div>

          {/* ── Layanan PPOB ── */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-xs tracking-widest uppercase text-slate-400">Layanan</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="/topup" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <LayoutGrid className="h-3.5 w-3.5" /> Top Up Game
                </Link>
              </li>
              <li>
                <Link href="/topup" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <Smartphone className="h-3.5 w-3.5" /> Pulsa & Data
                </Link>
              </li>
              <li>
                <Link href="/topup" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <Zap className="h-3.5 w-3.5" /> Token PLN
                </Link>
              </li>
              <li>
                <Link href="/topup" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <Wallet className="h-3.5 w-3.5" /> E-Wallet
                </Link>
              </li>
            </ul>
          </div>

          {/* ── Kontak ── */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-xs tracking-widest uppercase text-slate-400">Kontak & Komunitas</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="https://dsc.gg/etershop" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <MessageSquare className="h-3.5 w-3.5" /> Discord Server
                </Link>
              </li>
              <li>
                <Link href="https://bit.ly/EterShopGrupWa" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <Phone className="h-3.5 w-3.5" /> Grup WhatsApp
                </Link>
              </li>
              <li>
                <Link href="https://wa.me/c/6285175224481" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-500 hover:text-violet-400 transition-colors">
                  <Phone className="h-3.5 w-3.5" /> WhatsApp Admin
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-3">
          <p>&copy; {year} EterShop. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Teraman, Termurah Se-Isekai &mdash; Transaksi Aman & Bergaransi
          </p>
        </div>
      </div>
    </footer>
  )
}
