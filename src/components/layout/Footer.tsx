import Link from 'next/link'
import Image from 'next/image'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { ADMIN_WA_CATALOG, DISCORD_URL, ETERHOST_URL, SUPPORT_EMAIL, WA_GROUP_URL } from '@/lib/site'

const explore = [
  { href: '/shop', label: 'Katalog Produk Minecraft' },
  { href: '/lacak', label: 'Lacak Pesanan' },
  { href: '/wishlist', label: 'Wishlist' },
  { href: '/topup', label: 'Top Up Game & PPOB' },
]
const help = [
  { href: '/bantuan', label: 'Pusat Bantuan & Tiket' },
  { href: '/faq', label: 'FAQ' },
  { href: '/terms', label: 'Syarat & Ketentuan' },
  { href: '/terms#garansi-refund', label: 'Kebijakan Garansi' },
]

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="ground mt-16 text-[#D1D5DB]">
      <div className="container mx-auto px-4 pb-28 pt-12 md:pb-10">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Link href="/" className="mb-3.5 inline-flex items-center gap-2.5">
              <span className="relative block h-9 w-9 overflow-hidden rounded-lg ring-1 ring-white/15">
                <Image src="/logo.jpg" alt="" fill sizes="36px" className="object-cover" />
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                Eter<span className="text-[#38BDF8]">Shop</span>
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#9CA3AF]">
              Toko produk &amp; jasa Minecraft untuk pelajar dan gamer: hosting EterHost, skin custom, Realms, addon Bedrock, jasa website, desain logo &amp; banner, hingga intro 3D.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#1F2937] px-3.5 text-sm font-semibold text-white transition hover:bg-[#374151]"
              >
                <PixelIcon name="chat" size={13} /> Discord
              </a>
              <a
                href={WA_GROUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#1F2937] px-3.5 text-sm font-semibold text-white transition hover:bg-[#374151]"
              >
                <PixelIcon name="chat" size={13} /> Grup WA
              </a>
              <a
                href={ADMIN_WA_CATALOG}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#059669] px-3.5 text-sm font-bold text-white transition hover:bg-[#047857]"
              >
                <PixelIcon name="phone" size={13} /> WhatsApp Admin
              </a>
            </div>
          </div>

          <nav aria-labelledby="footer-jelajah">
            <h2 id="footer-jelajah" className="mb-3.5 font-display text-sm font-bold text-white">Jelajah</h2>
            <ul className="space-y-1">
              {explore.map(l => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-9 items-center text-sm text-[#9CA3AF] transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={ETERHOST_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center text-sm font-semibold text-[#38BDF8] transition hover:text-white">
                  EterHost (eterhost.my.id)
                </a>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="mb-3.5 font-display text-sm font-bold text-white">Bantuan</h2>
            <ul className="space-y-1">
              {help.map(l => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-9 items-center text-sm text-[#9CA3AF] transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex min-h-9 items-center gap-2 text-sm text-[#9CA3AF] transition hover:text-white">
                  <PixelIcon name="mail" size={12} /> {SUPPORT_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-5 text-xs text-[#9CA3AF] sm:flex-row sm:items-center">
          <p>&copy; {year} EterShop. 530+ order sukses &amp; bergaransi (S&amp;K berlaku).</p>
          <p>Tidak berafiliasi dengan Mojang Studios atau Microsoft.</p>
        </div>
      </div>
    </footer>
  )
}
