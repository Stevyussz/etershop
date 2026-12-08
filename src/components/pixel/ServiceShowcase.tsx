import Image from "next/image";
import Link from "next/link";
import { PixelIcon } from "./PixelIcon";
import { Sprite } from "./PixelArt";
import { ADMIN_WA_CATALOG, ETERHOST_URL, waLink } from "@/lib/site";

/**
 * EterShop's 7 official Minecraft & digital service lines.
 * Hosting opens EterHost directly; all other categories open the live EterShop catalog.
 */
const SERVICES = [
  {
    cover: "hosting-minecraft",
    name: "Minecraft Hosting (EterHost)",
    note: "Realm Mabar & Realm Pro, aktif < 30 detik",
    href: ETERHOST_URL,
    external: true,
    cta: "EterHost",
  },
  {
    cover: "skin-minecraft",
    name: "Skin MC Custom & Remake",
    note: "Basic 15rb, Epic 20rb, Pro 3D 45rb",
    href: "/shop?category=skin",
    external: false,
    cta: "Lihat",
  },
  {
    cover: "addon-minecraft",
    name: "Jasa Addon Minecraft Custom",
    note: "Full custom Bedrock Edition, mulai 10rb",
    href: "/shop?category=addon",
    external: false,
    cta: "Lihat",
  },
  {
    cover: "realms",
    name: "Minecraft Realms Basic / Plus",
    note: "Server resmi 24/7, garansi penuh 30 hari",
    href: "/shop?category=realms",
    external: false,
    cta: "Lihat",
  },
  {
    cover: "jasa-website",
    name: "Jasa Bikin Website",
    note: "Komunitas, server, dan toko, mulai 30rb",
    href: "/shop?category=website",
    external: false,
    cta: "Lihat",
  },
  {
    cover: "desain-logo-banner",
    name: "Desain Logo & Banner",
    note: "YT, Art, server, dan toko, mulai 20rb",
    href: "/shop?category=desain",
    external: false,
    cta: "Lihat",
  },
  {
    cover: "intro-animasi-3d",
    name: "Intro Animasi 3D Minecraft",
    note: "Animasi skin custom Full HD, mulai 25rb",
    href: "/shop?category=intro-3d",
    external: false,
    cta: "Lihat",
  },
] as const;

export function ServiceShowcase({ heading = "Best Seller Favorit Komunitas", sub }: { heading?: string; sub?: string }) {
  return (
    <section aria-labelledby="layanan-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="layanan-title" className="px-title text-3xl">{heading}</h2>
          <p className="mt-2 max-w-xl text-ink-2">
            {sub ?? "530+ order sukses & bergaransi (S&K berlaku). Pilih layanan di bawah untuk langsung lihat paket dan harganya."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/shop" className="px-btn px-btn-gold px-btn-sm">
            Lihat katalog lengkap <PixelIcon name="arrow" rotate={180} size={10} />
          </Link>
          <a href={ADMIN_WA_CATALOG} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-cream px-btn-sm">
            Katalog WhatsApp <PixelIcon name="chat" size={12} />
          </a>
        </div>
      </div>
      <ul className="mt-8 grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
        {SERVICES.map((s) => {
          const cardInner = (
            <>
              <span className="relative block aspect-video overflow-hidden border-b-[3px] border-ink bg-slot">
                <Image
                  src={`/covers/${s.cover}.png`}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                  className="pixelated object-cover transition-transform duration-300 group-hover:scale-105"
                  style={{ imageRendering: "pixelated" }}
                />
              </span>
              <span className="flex flex-1 items-center justify-between gap-3 p-4">
                <span>
                  <span className="block text-lg font-extrabold leading-snug">{s.name}</span>
                  <span className="mt-0.5 block text-sm text-ink-2">{s.note}</span>
                </span>
                <span className={`px-btn px-btn-sm shrink-0 ${s.external ? "px-btn-gold" : ""}`} aria-hidden="true">
                  {s.external ? <PixelIcon name="bolt" size={12} /> : <PixelIcon name="arrow" rotate={180} size={10} />} {s.cta}
                </span>
              </span>
            </>
          );

          return (
            <li key={s.cover}>
              {s.external ? (
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-panel hover-bob group flex h-full flex-col"
                >
                  {cardInner}
                  <span className="sr-only">, buka portal resmi EterHost</span>
                </a>
              ) : (
                <Link href={s.href} className="px-panel hover-bob group flex h-full flex-col">
                  {cardInner}
                </Link>
              )}
            </li>
          );
        })}
        {/* Custom-order card fills the last row (1 col on sm, 2 cols on xl) */}
        <li className="xl:col-span-2">
          <div className="px-panel relative flex h-full flex-col justify-between gap-6 overflow-hidden bg-gold-l p-6">
            <div className="flex items-end gap-3" aria-hidden="true">
              <span className="px-slot grid h-16 w-16 place-items-center"><Sprite name="brush" size={40} /></span>
              <span className="px-slot grid h-16 w-16 place-items-center"><Sprite name="pickaxe" size={40} /></span>
              <span className="px-slot grid h-16 w-16 place-items-center"><Sprite name="chestGold" size={40} /></span>
            </div>
            <div>
              <h3 className="px-title text-3xl">Butuh yang lain?</h3>
              <p className="mt-2 max-w-md text-ink-2">
                Masih banyak produk &amp; item lainnya! Pesanan custom juga bisa: remake skin, addon khusus server, setup plugin, atau website sesuai tema komunitasmu. Ceritakan idenya, admin kirim estimasi harga.
              </p>
            </div>
            <a
              href={waLink("Halo EterShop, saya mau pesan custom: ")}
              target="_blank"
              rel="noopener noreferrer"
              className="px-btn self-start"
            >
              <PixelIcon name="chat" size={16} /> Chat admin soal pesanan custom
            </a>
          </div>
        </li>
      </ul>
    </section>
  );
}
