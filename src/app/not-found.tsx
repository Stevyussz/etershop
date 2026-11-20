import Link from 'next/link'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { PixelCover } from '@/components/pixel/PixelCover'
import { ADMIN_WA_CATALOG, DISCORD_URL } from '@/lib/site'

export default function NotFound() {
  return (
    <div className="container mx-auto px-4 pt-14">
      <section className="px-panel mx-auto max-w-xl overflow-hidden text-center">
        <div className="relative aspect-[16/7] border-b-[3px] border-ink">
          <PixelCover kind="torch" ratio="16/9" className="absolute inset-0 h-full w-full" />
        </div>
        <div className="p-6 md:p-8">
          <p className="font-pixel text-6xl leading-none text-ink">404</p>
          <h1 className="px-title mt-3 text-3xl">Gua ini buntu</h1>
          <p className="mx-auto mt-3 max-w-sm text-ink-2">Halaman yang kamu cari tidak ada atau sudah dipindah. Balik ke jalur utama, yuk.</p>
          <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
            <Link href="/" className="px-btn"><PixelIcon name="home" size={16} /> Beranda</Link>
            <Link href="/topup" className="px-btn px-btn-gold"><PixelIcon name="bolt" size={16} /> Top Up</Link>
            <Link href="/shop" className="px-btn px-btn-cream"><PixelIcon name="pickaxe" size={16} /> Toko Minecraft</Link>
          </div>
          <p className="mt-8 text-sm text-ink-2">
            Butuh bantuan? Tanya di{' '}
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4">Discord</a>{' '}
            atau{' '}
            <a href={ADMIN_WA_CATALOG} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4">WhatsApp</a>.
          </p>
        </div>
      </section>
    </div>
  )
}
