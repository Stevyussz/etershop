import Image from "next/image";
import { PixelIcon } from "./PixelIcon";
import { Sprite } from "./PixelArt";

/**
 * EterShop's own service lines (source: owner's catalog in info.md), each with its pixel cover.
 * Each card opens WhatsApp with a prefilled question, so it works even before products are listed.
 */
const SERVICES = [
  { cover: "hosting-minecraft", name: "Server Hosting Minecraft", note: "Paket Standard dan Performance" },
  { cover: "skin-minecraft", name: "Skin Minecraft Custom", note: "Skin epic custom dan remake skin" },
  { cover: "addon-minecraft", name: "Addon Minecraft Custom", note: "Addon sesuai kebutuhan servermu" },
  { cover: "realms", name: "Minecraft Realms", note: "Basic dan Plus" },
  { cover: "jasa-website", name: "Jasa Bikin Website", note: "Website komunitas, server, dan toko" },
  { cover: "desain-logo-banner", name: "Desain Logo & Banner", note: "Logo, banner YouTube, dan art" },
  { cover: "intro-animasi-3d", name: "Intro Animasi 3D Minecraft", note: "Intro custom untuk channelmu" },
] as const;

const WA = "6285175224481";

export function ServiceShowcase({ heading = "Layanan Minecraft & jasa", sub }: { heading?: string; sub?: string }) {
  return (
    <section aria-labelledby="layanan-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="layanan-title" className="px-title text-3xl">{heading}</h2>
          <p className="mt-2 max-w-xl text-ink-2">
            {sub ?? "Pilih layanannya, admin balas di WhatsApp dengan pilihan paket dan harga terbaru."}
          </p>
        </div>
        <a href={`https://wa.me/c/${WA}`} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-cream px-btn-sm">
          Katalog lengkap di WhatsApp <PixelIcon name="arrow" rotate={180} size={10} />
        </a>
      </div>
      <ul className="mt-8 grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
        {SERVICES.map((s) => (
          <li key={s.cover}>
            <a
              href={`https://wa.me/${WA}?text=${encodeURIComponent(`Halo EterShop, saya mau tanya ${s.name}. Paket dan harganya apa saja?`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-panel hover-bob group flex h-full flex-col"
            >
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
                <span className="px-btn px-btn-sm shrink-0" aria-hidden="true">
                  <PixelIcon name="chat" size={14} /> Tanya
                </span>
              </span>
              <span className="sr-only">, buka chat WhatsApp admin</span>
            </a>
          </li>
        ))}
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
                Pesanan custom juga bisa: skin remake, addon khusus server, setup plugin, atau paket website sesuai tema komunitasmu. Ceritakan idenya, admin kirim estimasi harga.
              </p>
            </div>
            <a
              href={`https://wa.me/${WA}?text=${encodeURIComponent("Halo EterShop, saya mau pesan custom: ")}`}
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
