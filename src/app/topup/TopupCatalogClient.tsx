"use client";

import { useState, useMemo, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { slugifyBrand } from "@/lib/utils";
import { PixelIcon, type PixelIconName } from "@/components/pixel/PixelIcon";
import { Sprite, type SpriteName } from "@/components/pixel/PixelArt";
import { PixelCover, coverForTopup } from "@/components/pixel/PixelCover";
import { PageHero } from "@/components/pixel/PageHero";

type GameCategory = "Semua" | "Games" | "Pulsa & Data" | "Token PLN" | "E-Wallet" | "Voucher";

export interface GameConfigItem {
  brand: string;
  title?: string | null;
  imageUrl?: string | null;
  category?: string | null;
  isPopular?: boolean;
}

interface GameMeta {
  slug: string;
  img: string | null;
  title: string;
  ctg: GameCategory;
  brand: string;
  isPopular: boolean;
}

interface Props {
  games: { brand: string; category?: string }[];
  configs: GameConfigItem[];
}

const CATEGORIES: { label: GameCategory; icon: PixelIconName; sprite: SpriteName; param: string }[] = [
  { label: "Semua", icon: "grid", sprite: "chest", param: "semua" },
  { label: "Games", icon: "gamepad", sprite: "diamond", param: "games" },
  { label: "Pulsa & Data", icon: "phone", sprite: "monitor", param: "pulsa" },
  { label: "Token PLN", icon: "bolt", sprite: "torch", param: "pln" },
  { label: "E-Wallet", icon: "wallet", sprite: "gold", param: "ewallet" },
  { label: "Voucher", icon: "gift", sprite: "chestGold", param: "voucher" },
];

const subscribeUrl = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
};

function getKategoriParam(): string | null {
  try {
    return new URLSearchParams(window.location.search).get("kategori");
  } catch {
    return null;
  }
}

function GameTile({ game }: { game: GameMeta }) {
  const [imgError, setImgError] = useState(false);
  const showImage = game.img && !imgError;

  return (
    <li>
      <Link href={`/topup/${game.slug}`} className="hover-bob group block">
        <span className="px-panel block p-1.5">
          <span className="px-slot relative block aspect-[3/4] overflow-hidden">
            {showImage ? (
              <Image
                src={game.img!}
                alt=""
                fill
                className="object-cover transition-transform duration-200 group-hover:scale-105"
                sizes="(max-width: 640px) 33vw, (max-width: 1024px) 20vw, 160px"
                onError={() => setImgError(true)}
              />
            ) : (
              <PixelCover kind={coverForTopup(game.ctg)} ratio="3/4" className="h-full w-full transition-transform duration-200 group-hover:scale-105" />
            )}
            {game.isPopular && (
              <span className="px-chip absolute right-2 top-2 bg-redstone text-white">
                <PixelIcon name="fire" size={10} /> <span className="sr-only">Populer</span><span aria-hidden="true">Hot</span>
              </span>
            )}
          </span>
          <span className="block px-1.5 pb-1 pt-2.5">
            <span className="block text-xs text-ink-2">{game.ctg}</span>
            <span className="mt-0.5 block font-pixel text-base leading-tight line-clamp-2 group-hover:underline underline-offset-4">{game.title}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}

export default function TopupCatalogClient({ games, configs }: Props) {
  const urlParam = useSyncExternalStore(subscribeUrl, getKategoriParam, () => null);
  const [selectedTab, setSelectedTab] = useState<GameCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const activeTab: GameCategory =
    selectedTab ?? CATEGORIES.find((c) => c.param === urlParam)?.label ?? "Semua";

  const selectTab = (label: GameCategory) => {
    setSelectedTab(label);
    setSearchQuery("");
    const param = CATEGORIES.find((c) => c.label === label)?.param;
    const url = label === "Semua" ? "/topup" : `/topup?kategori=${param}`;
    window.history.replaceState(null, "", url);
  };

  const allGames = useMemo(() => {
    const seen = new Map<string, GameMeta>();
    games.forEach((g) => {
      const config = configs.find((c) => c.brand.trim().toUpperCase() === (g.brand || "").trim().toUpperCase());
      const slug = slugifyBrand(g.brand);
      if (seen.has(slug)) return;
      let uiCtg: string | null | undefined = config?.category;
      if (uiCtg === "Mobile" || uiCtg === "PC") uiCtg = "Games";
      if (!uiCtg || !CATEGORIES.some((c) => c.label === uiCtg)) {
        const raw = g.category || "Games";
        if (raw === "Pulsa" || raw === "Data") uiCtg = "Pulsa & Data";
        else if (raw === "PLN") uiCtg = "Token PLN";
        else if (raw === "E-Money") uiCtg = "E-Wallet";
        else if (raw === "Voucher") uiCtg = "Voucher";
        else uiCtg = "Games";
      }
      seen.set(slug, {
        brand: g.brand,
        slug,
        img: config?.imageUrl || null,
        title: config?.title || g.brand,
        ctg: uiCtg as GameCategory,
        isPopular: !!config?.isPopular,
      });
    });
    return Array.from(seen.values()).sort((a, b) => Number(b.isPopular) - Number(a.isPopular));
  }, [games, configs]);

  const filteredGames = useMemo(() => {
    let result = activeTab === "Semua" ? allGames : allGames.filter((g) => g.ctg === activeTab);
    const q = searchQuery.trim().toLowerCase();
    if (q) result = result.filter((g) => g.title.toLowerCase().includes(q) || g.brand.toLowerCase().includes(q));
    return result;
  }, [allGames, activeTab, searchQuery]);

  const counts = useMemo(() => {
    const m: Record<string, number> = { Semua: allGames.length };
    allGames.forEach((g) => { m[g.ctg] = (m[g.ctg] ?? 0) + 1; });
    return m;
  }, [allGames]);

  const grouped = activeTab === "Semua" && !searchQuery.trim();

  return (
    <div>
      <PageHero kicker="Otomatis via QRIS" icon="bolt" title="Top Up & PPOB" sprites={["diamond", "gold", "torch", "chestGold"]}>
        Pilih game atau layanan, masukkan ID, bayar QRIS. Item terkirim otomatis, umumnya 5 detik sampai 5 menit.
      </PageHero>
      <section className="container mx-auto px-4 pt-8" aria-label="Keunggulan">
        <div>
          <ul className="flex flex-wrap gap-4 text-sm">
            {[
              { icon: "qr" as const, t: "QRIS semua e-wallet" },
              { icon: "check" as const, t: "Cek nickname dulu" },
              { icon: "map" as const, t: "Status bisa dilacak" },
            ].map((f) => (
              <li key={f.t} className="px-slot flex min-h-11 items-center gap-2 px-3 font-semibold">
                <PixelIcon name={f.icon} size={14} className="text-grass-d" /> {f.t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container mx-auto mt-10 px-4" aria-label="Filter layanan">
        <div className="px-flat flex flex-col gap-4 bg-panel-2 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Kategori" className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 py-1">
            {CATEGORIES.map(({ label, icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => selectTab(label)}
                aria-pressed={activeTab === label}
                className="px-slot flex min-h-12 shrink-0 items-center gap-2 px-3.5 font-pixel text-base whitespace-nowrap"
              >
                <PixelIcon name={icon} size={14} />
                {label}
                <span className="font-sans text-xs font-bold text-ink-2">{counts[label] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="relative lg:w-80">
            <label htmlFor="cari-game" className="sr-only">Cari game atau layanan</label>
            <input
              id="cari-game"
              type="search"
              placeholder="Cari game, pulsa, e-wallet..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-input pl-11"
            />
            <PixelIcon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2" />
          </div>
        </div>
      </section>

      <div className="container mx-auto mt-10 px-4">
        {allGames.length === 0 ? (
          <div className="px-flat flex flex-col items-center gap-3 px-6 py-14 text-center">
            <Sprite name="chestOpen" size={96} />
            <p className="font-pixel text-xl">Katalog sedang dimuat ulang</p>
            <p className="max-w-md text-sm text-ink-2">Daftar game belum bisa ditampilkan. Muat ulang halaman sebentar lagi, atau hubungi admin kalau masalahnya berlanjut.</p>
            <button type="button" onClick={() => location.reload()} className="px-btn"><PixelIcon name="refresh" size={14} /> Muat ulang</button>
          </div>
        ) : grouped ? (
          <div className="space-y-14">
            {CATEGORIES.filter((c) => c.label !== "Semua").map(({ label, sprite }) => {
              const items = allGames.filter((g) => g.ctg === label);
              if (items.length === 0) return null;
              return (
                <section key={label} aria-labelledby={`cat-${label}`}>
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <h2 id={`cat-${label}`} className="flex items-center gap-3 font-pixel text-2xl">
                      <Sprite name={sprite} size={28} /> {label}
                      <span className="font-sans text-sm font-bold text-ink-2">{items.length}</span>
                    </h2>
                    {items.length > 7 && (
                      <button type="button" onClick={() => selectTab(label)} className="px-btn px-btn-cream px-btn-sm">
                        Lihat semua
                      </button>
                    )}
                  </div>
                  <ul className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
                    {items.map((game) => <GameTile key={game.slug} game={game} />)}
                  </ul>
                </section>
              );
            })}
          </div>
        ) : (
          <section aria-labelledby="hasil-title">
            <h2 id="hasil-title" className="mb-5 font-pixel text-2xl" aria-live="polite">
              {searchQuery.trim() ? `Hasil "${searchQuery.trim()}"` : activeTab}
              <span className="ml-2 font-sans text-sm font-bold text-ink-2">{filteredGames.length}</span>
            </h2>
            {filteredGames.length > 0 ? (
              <ul className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
                {filteredGames.map((game) => <GameTile key={game.slug} game={game} />)}
              </ul>
            ) : (
              <div className="px-flat flex flex-col items-center gap-3 px-6 py-14 text-center">
                <Sprite name="chestOpen" size={80} />
                <p className="font-pixel text-xl">Tidak ketemu</p>
                <p className="text-sm text-ink-2">Coba kata kunci lain atau pilih kategori Semua.</p>
                <button type="button" onClick={() => selectTab("Semua")} className="px-btn">Reset filter</button>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
