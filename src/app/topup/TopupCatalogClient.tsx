"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { slugifyBrand } from "@/lib/utils";
import {
  Zap, Flame, Monitor, Smartphone, ChevronRight,
  Search, ShieldCheck, Trophy, Clock, Gamepad, Gift,
  Sparkles, Wallet, X
} from "lucide-react";

// ── Types ──────────────────────────────────
type GameCategory = "Semua" | "Games" | "Pulsa & Data" | "Token PLN" | "E-Wallet" | "Voucher";

interface GameMeta {
  slug: string;
  img: string | null;
  title: string;
  ctg: GameCategory;
  brand: string;
  isPopular: boolean;
}

interface Props {
  games: { brand: string }[];
  configs: any[];
}

// ── Constants ──────────────────────────────
const CATEGORIES: { label: string; icon: React.ElementType }[] = [
  { label: "Semua", icon: Flame },
  { label: "Games", icon: Gamepad },
  { label: "Pulsa & Data", icon: Smartphone },
  { label: "Token PLN", icon: Zap },
  { label: "E-Wallet", icon: Wallet },
  { label: "Voucher", icon: Gift },
];

// Rich gradient palette for game cards without images
const BRAND_GRADIENTS: Record<string, string> = {
  "MOBILE LEGENDS": "from-blue-900 via-indigo-900 to-blue-950",
  "FREE FIRE": "from-orange-900 via-red-900 to-orange-950",
  "VALORANT":       "from-red-900 via-rose-900 to-red-950",
  "GENSHIN IMPACT": "from-cyan-900 via-teal-900 to-cyan-950",
  "PUBG MOBILE":    "from-amber-900 via-yellow-900 to-amber-950",
  "CALL OF DUTY":   "from-zinc-900 via-slate-900 to-zinc-950",
};
const DEFAULT_GRADIENT = "from-violet-950 via-indigo-950 to-slate-950";

// ── Helper: get gradient for a brand ───────
function getBrandGradient(brand: string): string {
  return BRAND_GRADIENTS[brand.trim().toUpperCase()] ?? DEFAULT_GRADIENT;
}

// ── Game Card ──────────────────────────────
function GameCard({ game, index }: { game: GameMeta; index: number }) {
  const [imgError, setImgError] = useState(false);
  const showImage = game.img && !imgError;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.3) }}
    >
      <Link href={`/topup/${game.slug}`} className="block group">
        <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden border border-white/[0.06] shadow-lg transition-all duration-500 group-hover:-translate-y-1.5 group-hover:shadow-[0_12px_32px_-8px_rgba(139,92,246,0.35)] group-hover:border-violet-500/30">

          {/* Image or gradient fallback */}
          {showImage ? (
            <Image
              src={game.img!}
              alt={game.title}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 640px) 33vw, (max-width: 1024px) 20vw, 160px"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className={`absolute inset-0 bg-gradient-to-br ${getBrandGradient(game.brand)}`}>
              {/* Subtle noise pattern */}
              <div className="absolute inset-0 opacity-[0.08] mix-blend-overlay"
                style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-white/10 font-black text-4xl tracking-widest uppercase">
                  {game.brand.split(" ")[0]?.[0]}
                </span>
              </div>
            </div>
          )}

          {/* Gradient overlay for text */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

          {/* Popular badge */}
          {game.isPopular && (
            <div className="absolute top-2.5 right-2.5 z-10">
              <div className="bg-gradient-to-br from-orange-500 to-rose-500 text-white rounded-full p-1.5 shadow-lg shadow-orange-500/40">
                <Flame className="w-3 h-3" />
              </div>
            </div>
          )}

          {/* Card footer text */}
          <div className="absolute bottom-0 w-full p-3 flex flex-col gap-0.5">
            <span className="text-[9px] font-bold tracking-[0.18em] text-violet-400 uppercase leading-none">
              {game.ctg}
            </span>
            <h4 className="text-white font-black text-xs sm:text-sm leading-tight line-clamp-2 mt-0.5">
              {game.title}
            </h4>
            <div className="flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <Zap className="w-2.5 h-2.5 text-violet-400 fill-violet-400/20" />
              <span className="text-[8px] font-bold text-violet-400 uppercase tracking-widest">Instan</span>
              <ChevronRight className="w-2.5 h-2.5 text-white/40 ml-auto" />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

// ── Main Component ─────────────────────────
export default function TopupCatalogClient({ games, configs }: Props) {
  const [activeTab, setActiveTab] = useState<string>("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  // Merge brand data with admin branding config
  const allGames = useMemo(() => {
    const seen = new Map<string, GameMeta>();
    games.forEach((g: any) => {
      const config = configs.find(
        c => c.brand.trim().toUpperCase() === (g.brand || "").trim().toUpperCase()
      );
      const slug = slugifyBrand(g.brand);
      if (!seen.has(slug)) {
        let uiCtg: string = config?.category as string;
        if (uiCtg === "Mobile" || uiCtg === "PC") uiCtg = "Games";
        if (!uiCtg) {
          const rawCtg = g.category || "Games";
          if (rawCtg === "Pulsa") uiCtg = "Pulsa & Data";
          else if (rawCtg === "PLN") uiCtg = "Token PLN";
          else if (rawCtg === "E-Money") uiCtg = "E-Wallet";
          else if (rawCtg === "Voucher") uiCtg = "Voucher";
          else uiCtg = "Games";
        }
        seen.set(slug, {
          brand: g.brand,
          slug,
          img: config?.imageUrl || null,
          title: g.brand,
          ctg: (uiCtg || "Games") as any,
          isPopular: config?.isPopular || false,
        });
      }
    });
    return Array.from(seen.values());
  }, [games, configs]);

  const filteredGames = useMemo(() => {
    let result = activeTab === "Semua" ? allGames : allGames.filter(g => g.ctg === activeTab);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(g => g.title.toLowerCase().includes(q));
    }
    return result;
  }, [allGames, activeTab, searchQuery]);

  return (
    <div className="min-h-screen bg-[#09090f]">

      {/* ── Page Header ── */}
      <div className="relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-0 right-0 w-[400px] h-[200px] bg-indigo-600/8 rounded-full blur-[100px] pointer-events-none" />

        <div className="container mx-auto px-4 max-w-7xl pt-10 pb-8 relative">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-400 text-[11px] font-bold uppercase tracking-widest">
                <Sparkles className="w-3 h-3" />
                Katalog Produk
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-white leading-tight tracking-tight">
                Top Up &{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">
                  PPOB
                </span>
              </h1>
              <p className="text-slate-500 mt-2 text-sm max-w-md leading-relaxed">
                Proses otomatis, harga termurah, pengiriman instan 24 jam nonstop.
              </p>
            </div>

            {/* Trust indicators */}
            <div className="flex items-center gap-3 flex-wrap">
              {[
                { icon: ShieldCheck, label: "Aman & Terjamin", color: "text-emerald-400" },
                { icon: Zap, label: "Instan 1 Detik", color: "text-violet-400" },
                { icon: Clock, label: "24 Jam", color: "text-indigo-400" },
              ].map(({ icon: Icon, label, color }) => (
                <div key={label} className={`flex items-center gap-1.5 text-xs font-medium ${color} bg-white/[0.03] border border-white/[0.06] px-3 py-1.5 rounded-full`}>
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Filter & Search Controls ── */}
      <div className="container mx-auto px-4 max-w-7xl mb-8">
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-3 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">

          {/* Category tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {CATEGORIES.map(({ label, icon: Icon }) => {
              const isActive = activeTab === label;
              return (
                <button
                  key={label}
                  onClick={() => { setActiveTab(label); setSearchQuery(""); }}
                  className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                    isActive
                      ? "bg-violet-500 text-white shadow-lg shadow-violet-500/25"
                      : "text-slate-500 hover:text-slate-200 hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          {/* Search input */}
          <div className="relative lg:w-72 xl:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Cari game, pulsa, atau layanan..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 text-white pl-11 pr-10 py-2.5 rounded-xl focus:outline-none focus:border-violet-500/40 focus:ring-2 focus:ring-violet-500/10 transition-all text-sm placeholder:text-slate-600"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Catalog Grid ── */}
      <div className="container mx-auto px-4 max-w-7xl pb-24">

        {activeTab === "Semua" && !searchQuery ? (
          // Grouped by category
          <div className="space-y-12">
            {CATEGORIES.filter(c => c.label !== "Semua").map(({ label, icon: Icon }) => {
              const items = allGames.filter(g => g.ctg === label);
              if (items.length === 0) return null;
              return (
                <section key={label}>
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-lg font-black text-white flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-violet-500/15 flex items-center justify-center">
                        <Icon className="w-4 h-4 text-violet-400" />
                      </div>
                      {label}
                      <span className="text-xs font-bold text-slate-600 ml-1">({items.length})</span>
                    </h2>
                    <button
                      onClick={() => setActiveTab(label)}
                      className="text-violet-400 hover:text-white text-xs font-bold flex items-center gap-1 transition-colors"
                    >
                      Lihat Semua <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 md:gap-4">
                    {items.map((game, idx) => (
                      <GameCard key={game.slug} game={game} index={idx} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          // Filtered / search results — flat grid
          <>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-black text-white flex items-center gap-2.5">
                {searchQuery ? (
                  <><Search className="w-5 h-5 text-violet-400" /> Hasil Pencarian</>
                ) : (
                  <><Gamepad className="w-5 h-5 text-violet-400" /> {activeTab}</>
                )}
                <span className="text-xs font-bold text-slate-600">({filteredGames.length})</span>
              </h2>
            </div>

            {filteredGames.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 md:gap-4">
                <AnimatePresence>
                  {filteredGames.map((game, idx) => (
                    <GameCard key={game.slug} game={game} index={idx} />
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="py-28 text-center rounded-2xl border border-white/5 bg-white/[0.01]">
                <Search className="w-12 h-12 text-slate-800 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-white mb-1">Tidak Ditemukan</h3>
                <p className="text-slate-500 text-sm mb-5">Coba kata kunci lain atau hapus filter pencarian.</p>
                <button
                  onClick={() => { setSearchQuery(""); setActiveTab("Semua"); }}
                  className="px-6 py-2.5 bg-violet-500/15 border border-violet-500/20 text-violet-300 rounded-xl font-bold text-sm hover:bg-violet-500/25 transition-all"
                >
                  Reset Filter
                </button>
              </div>
            )}
          </>
        )}

        {/* ── Trust Section ── */}
        <section className="mt-20 pt-10 border-t border-white/5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { icon: ShieldCheck, color: "violet", title: "Layanan Terpercaya", desc: "Verifikasi otomatis 24/7. Item terkirim aman ke akun resmi tanpa risiko." },
              { icon: Clock, color: "indigo", title: "Proses Cepat", desc: "Sistem kami memproses top up kamu secara otomatis dalam 5-15 detik setelah pembayaran." },
              { icon: Trophy, color: "amber", title: "Terbaik & Termurah", desc: "Harga paling kompetitif di kelasnya dengan pelayanan level premium." },
            ].map(({ icon: Icon, color, title, desc }) => (
              <div key={title} className="bg-white/[0.02] border border-white/[0.05] p-6 rounded-2xl flex items-start gap-4 group hover:bg-white/[0.03] transition-colors">
                <div className={`w-10 h-10 rounded-xl bg-${color}-500/10 flex-shrink-0 flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 text-${color}-400`} />
                </div>
                <div>
                  <h4 className="text-white font-black text-sm mb-1">{title}</h4>
                  <p className="text-slate-500 leading-relaxed text-xs">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
