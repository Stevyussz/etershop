import Link from 'next/link'
import Image from 'next/image'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite } from '@/components/pixel/PixelArt'
import { ADMIN_WA_CATALOG, DISCORD_URL, SUPPORT_EMAIL, WA_GROUP_URL } from '@/lib/site'

const explore = [
  { href: '/topup', label: 'Top Up Game & PPOB' },
  { href: '/shop', label: 'Toko Minecraft' },
  { href: '/lacak', label: 'Lacak Pesanan' },
  { href: '/wishlist', label: 'Wishlist' },
]
const help = [
  { href: '/bantuan', label: 'Pusat Bantuan & Tiket' },
  { href: '/faq', label: 'FAQ' },
  { href: '/terms', label: 'Syarat & Ketentuan' },
  { href: '/terms#garansi-refund', label: 'Kebijakan Refund' },
]

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="ground mt-24 text-[#F2EAD3]">
      <div className="container mx-auto px-4 pb-28 pt-14 md:pb-10">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link href="/" className="mb-4 inline-flex items-center gap-2.5">
              <span className="relative block h-10 w-10 overflow-hidden" style={{ boxShadow: '0 0 0 3px #2E2216' }}>
                <Image src="/logo.jpg" alt="" fill sizes="40px" className="object-cover" />
              </span>
              <span className="px-title text-2xl text-white">Eter<span className="text-gold">Shop</span></span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#E8D9B5]">
              Toko digital pelajar dan gamer. Hosting, skin, addon, dan Realms Minecraft, jasa website dan desain, plus top up game dan PPOB otomatis.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-cream px-btn-sm">
                <PixelIcon name="chat" size={14} /> Discord
              </a>
              <a href={WA_GROUP_URL} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-cream px-btn-sm">
                <PixelIcon name="chat" size={14} /> Grup WhatsApp
              </a>
              <a href={ADMIN_WA_CATALOG} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-gold px-btn-sm">
                <PixelIcon name="phone" size={14} /> WhatsApp Admin
              </a>
            </div>
          </div>

          <nav aria-labelledby="footer-jelajah">
            <h2 id="footer-jelajah" className="mb-4 font-pixel text-lg text-gold">Jelajah</h2>
            <ul className="space-y-1">
              {explore.map(l => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-10 items-center gap-2 text-sm text-[#E8D9B5] hover:text-white hover:underline underline-offset-4">
                    <PixelIcon name="arrow" rotate={180} size={10} /> {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="mb-4 font-pixel text-lg text-gold">Bantuan</h2>
            <ul className="space-y-1">
              {help.map(l => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-10 items-center gap-2 text-sm text-[#E8D9B5] hover:text-white hover:underline underline-offset-4">
                    <PixelIcon name="arrow" rotate={180} size={10} /> {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex min-h-10 items-center gap-2 text-sm text-[#E8D9B5] hover:text-white hover:underline underline-offset-4">
                  <PixelIcon name="mail" size={12} /> {SUPPORT_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t-[3px] border-[#2E2216]/60 pt-6 text-sm text-[#E8D9B5] sm:flex-row sm:items-center">
          <p>&copy; {year} EterShop. Hak cipta dilindungi.</p>
          <p className="flex items-center gap-2">
            <Sprite name="chestGold" size={24} />
            470+ order sukses sejak buka
          </p>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-[#CDBB94]">
          EterShop tidak berafiliasi dengan Mojang Studios atau Microsoft. Minecraft adalah merek dagang milik Mojang Synergies AB.
        </p>
      </div>
    </footer>
  )
}
