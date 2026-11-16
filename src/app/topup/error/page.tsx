import Link from "next/link";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";

export default function TopupErrorPage() {
  return (
    <div className="container mx-auto px-4 pt-12">
      <section className="px-panel mx-auto max-w-lg bg-redstone-l p-6 text-center md:p-8">
        <div className="px-slot mx-auto grid h-28 w-28 place-items-center"><Sprite name="chestOpen" size={72} /></div>
        <h1 className="px-title px-title-shadow mt-6 text-4xl">Pembayaran batal</h1>
        <p className="mx-auto mt-3 max-w-sm text-ink-2">Pembayaran dibatalkan atau waktunya habis. Saldo kamu tidak terpotong.</p>
        <div className="mt-8 flex flex-col gap-4">
          <Link href="/topup" className="px-btn text-lg"><PixelIcon name="refresh" size={16} /> Coba lagi</Link>
          <Link href="/" className="px-btn px-btn-cream text-lg"><PixelIcon name="home" size={16} /> Ke beranda</Link>
        </div>
      </section>
    </div>
  );
}
