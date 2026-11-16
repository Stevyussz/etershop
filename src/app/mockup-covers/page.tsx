/**
 * Internal page for previewing and exporting product cover mockups.
 * Disabled unless ENABLE_MOCKUPS=1. Export: open /mockup-covers?c=<slug> at the cover's size and screenshot.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PixelCover } from "@/components/pixel/PixelCover";
import { Sprite, type SpriteName } from "@/components/pixel/PixelArt";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mockup cover", robots: { index: false, follow: false } };

const COVERS: { slug: string; kind: SpriteName; title: string; sub: string; ratio: "16/9" | "3/4" }[] = [
  { slug: "hosting-minecraft", kind: "server", title: "Hosting Minecraft", sub: "Server 24 jam", ratio: "16/9" },
  { slug: "skin-minecraft", kind: "shirt", title: "Skin Custom", sub: "Remake & original", ratio: "16/9" },
  { slug: "addon-minecraft", kind: "potion", title: "Addon Minecraft", sub: "Bedrock & Java", ratio: "16/9" },
  { slug: "realms", kind: "grassBlock", title: "Minecraft Realms", sub: "Basic & Plus", ratio: "16/9" },
  { slug: "jasa-website", kind: "monitor", title: "Jasa Website", sub: "Komunitas, server, toko", ratio: "16/9" },
  { slug: "desain-logo-banner", kind: "brush", title: "Desain Logo & Banner", sub: "YouTube, server, art", ratio: "16/9" },
  { slug: "intro-animasi-3d", kind: "film", title: "Intro Animasi 3D", sub: "Custom untuk channelmu", ratio: "16/9" },
  { slug: "jasa-setup-server", kind: "pickaxe", title: "Jasa Setup Server", sub: "Plugin & konfigurasi", ratio: "16/9" },
  { slug: "produk-digital", kind: "chestGold", title: "Produk Digital", sub: "Item pilihan EterShop", ratio: "16/9" },
  { slug: "topup-game", kind: "diamond", title: "Top Up Game", sub: "Diamond & voucher", ratio: "3/4" },
  { slug: "pulsa-data", kind: "phone", title: "Pulsa & Data", sub: "Semua operator", ratio: "3/4" },
  { slug: "token-pln", kind: "torch", title: "Token PLN", sub: "Listrik prabayar", ratio: "3/4" },
  { slug: "e-wallet", kind: "gold", title: "E-Wallet", sub: "GoPay, OVO, DANA", ratio: "3/4" },
  { slug: "voucher", kind: "chestGold", title: "Voucher", sub: "Kode digital", ratio: "3/4" },
];

function CoverArt({ c, export: isExport }: { c: (typeof COVERS)[number]; export?: boolean }) {
  const wide = c.ratio === "16/9";
  return (
    <div className={`relative overflow-hidden bg-ink ${isExport ? "h-screen w-screen" : wide ? "aspect-video w-full" : "aspect-[3/4] w-full"}`}>
      <PixelCover kind={c.kind} ratio={c.ratio} caption={wide ? "left" : "bottom"} className="absolute inset-0 h-full w-full" />
      {/* Wooden sign plate */}
      <div
        className={`absolute ${wide ? "bottom-[8%] left-[4%] max-w-[44%]" : "bottom-[5%] left-[6%] right-[6%]"} bg-[#8A5A2B] px-[3.5%] py-[2.5%] text-left`}
        style={{
          backgroundImage: "repeating-linear-gradient(0deg,#8A5A2B 0 10px,#7A4E24 10px 12px)",
          boxShadow: "0 -4px 0 0 #2E2216, 0 4px 0 0 #2E2216, -4px 0 0 0 #2E2216, 4px 0 0 0 #2E2216, inset 4px 4px 0 0 rgb(255 255 255 / 0.18), inset -4px -4px 0 0 rgb(0 0 0 / 0.25), 10px 12px 0 0 rgb(0 0 0 / 0.3)",
        }}
      >
        <p className="font-pixel leading-none text-white" style={{ fontSize: isExport ? (wide ? "5.2vw" : "8.4vw") : wide ? "1.6rem" : "1.25rem", textShadow: "3px 3px 0 #2E2216" }}>
          {c.title}
        </p>
        <p className="mt-[0.4em] font-bold text-[#F7E3B5]" style={{ fontSize: isExport ? (wide ? "2.1vw" : "3.6vw") : "0.8rem" }}>{c.sub}</p>
      </div>
      {/* Brand tag */}
      <div
        className="absolute right-[4%] top-[5%] flex items-center gap-[0.4em] bg-gold px-[0.6em] py-[0.3em] font-pixel text-ink"
        style={{ fontSize: isExport ? (wide ? "2vw" : "3.4vw") : "0.75rem", boxShadow: "0 -3px 0 0 #2E2216, 0 3px 0 0 #2E2216, -3px 0 0 0 #2E2216, 3px 0 0 0 #2E2216" }}
      >
        <Sprite name="grassBlock" size={isExport ? 28 : 14} /> EterShop
      </div>
    </div>
  );
}

export default async function MockupCovers(props: { searchParams: Promise<{ c?: string }> }) {
  if (process.env.ENABLE_MOCKUPS !== "1") notFound();
  const { c } = await props.searchParams;
  const one = COVERS.find((x) => x.slug === c);

  if (one) {
    return (
      <div className="fixed inset-0 z-[9999]">
        <CoverArt c={one} export />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 pt-14">
      <h1 className="px-title px-title-shadow text-4xl">Mockup cover katalog</h1>
      <p className="mt-2 text-ink-2">File PNG siap upload ada di <code>/public/covers</code>.</p>
      <h2 className="mt-10 font-pixel text-2xl">Produk Minecraft & jasa (16:9)</h2>
      <div className="mt-6 grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
        {COVERS.filter((x) => x.ratio === "16/9").map((x) => (
          <figure key={x.slug} className="px-panel p-2"><CoverArt c={x} /><figcaption className="p-2 text-sm text-ink-2">/covers/{x.slug}.png</figcaption></figure>
        ))}
      </div>
      <h2 className="mt-14 font-pixel text-2xl">Top up & PPOB (3:4)</h2>
      <div className="mt-6 grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
        {COVERS.filter((x) => x.ratio === "3/4").map((x) => (
          <figure key={x.slug} className="px-panel p-2"><CoverArt c={x} /><figcaption className="p-2 text-sm text-ink-2">/covers/{x.slug}.png</figcaption></figure>
        ))}
      </div>
    </div>
  );
}
