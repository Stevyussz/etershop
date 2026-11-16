import Link from 'next/link'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite } from '@/components/pixel/PixelArt'

export default function NotFound() {
  return (
    <div className="container mx-auto px-4 pt-14">
      <section className="px-panel mx-auto max-w-xl overflow-hidden text-center">
        <div className="relative bg-[#6E6E6E] px-6 pb-8 pt-10" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #7A7A7A 0 24px, #6E6E6E 24px 48px), repeating-linear-gradient(0deg, transparent 0 22px, rgb(0 0 0 / 0.12) 22px 24px)' }}>
          <div className="mx-auto flex w-fit items-end gap-4">
            <Sprite name="torch" size={48} />
            <span className="grid h-28 w-24 place-items-center bg-[#1E1A16] font-pixel text-5xl text-[#5A5248]" style={{ boxShadow: 'inset 6px 6px 0 0 #000' }} aria-hidden="true">?</span>
            <Sprite name="torch" size={48} />
          </div>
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
            <a href="https://dsc.gg/etershop" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4">Discord</a>{' '}
            atau{' '}
            <a href="https://wa.me/c/6285175224481" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4">WhatsApp</a>.
          </p>
        </div>
      </section>
    </div>
  )
}
