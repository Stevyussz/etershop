import Link from 'next/link'
import Image from 'next/image'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { ADMIN_WA_CATALOG, DISCORD_URL, ETERHOST_URL, SUPPORT_EMAIL, WA_GROUP_URL } from '@/lib/site'

const explore = [
  { href: '/shop', label: 'Katalog Produk Minecraft' },
  { href: '/lacak', label: 'Lacak Pesanan' },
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
    <footer className="ground mt-16 text-ink-2">
      <div className="container mx-auto px-4 pb-28 pt-12 md:pb-10">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Link href="/" className="mb-3.5 inline-flex items-center gap-2.5">
              <span className="relative block h-9 w-9 overflow-hidden rounded-lg ring-1 ring-ink/10 shadow-sm">
                <Image src="/logo.jpg" alt="" fill sizes="36px" className="object-cover" />
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-ink">
                Eter<span className="text-grass-d">Shop</span>
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-ink-2">
              Toko produk &amp; jasa Minecraft untuk pelajar dan gamer: hosting EterHost, skin custom, Realms, addon Bedrock, jasa website, desain logo &amp; banner, hingga intro 3D.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-btn px-btn-dirt px-btn-sm"
              >
                <PixelIcon name="chat" size={13} /> Discord
              </a>
              <a
                href={WA_GROUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-btn px-btn-cream px-btn-sm"
              >
                <PixelIcon name="chat" size={13} /> Grup WA
              </a>
              <a
                href={ADMIN_WA_CATALOG}
                target="_blank"
                rel="noopener noreferrer"
                className="px-btn px-btn-gold px-btn-sm"
              >
                <PixelIcon name="phone" size={13} /> WhatsApp Admin
              </a>
            </div>
          </div>

          <nav aria-labelledby="footer-jelajah">
            <h2 id="footer-jelajah" className="mb-3.5 font-display text-sm font-bold text-ink">Jelajah</h2>
            <ul className="space-y-1">
              {explore.map(l => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-9 items-center text-sm text-ink-2 transition hover:text-grass-d">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={ETERHOST_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center text-sm font-semibold text-grass-d transition hover:underline underline-offset-4">
                  EterHost (eterhost.my.id)
                </a>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="mb-3.5 font-display text-sm font-bold text-ink">Bantuan</h2>
            <ul className="space-y-1">
              {help.map(l => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-9 items-center text-sm text-ink-2 transition hover:text-grass-d">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex min-h-9 items-center gap-2 text-sm text-ink-2 transition hover:text-grass-d">
                  <PixelIcon name="mail" size={12} /> {SUPPORT_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-border pt-5 text-xs text-ink-3 sm:flex-row sm:items-center">
          <p>&copy; {year} EterShop. 530+ order sukses &amp; bergaransi (S&amp;K berlaku).</p>
          <p>Tidak berafiliasi dengan Mojang Studios atau Microsoft.</p>
        </div>
      </div>
    </footer>
  )
}
