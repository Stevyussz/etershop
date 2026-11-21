/**
 * @file src/app/admin/layout.tsx
 * @description Client-side Admin layout with sticky collapsible pixel tree sidebar and sticky topbar.
 *
 * Features:
 * - Sticky desktop sidebar & sticky topbar while scrolling page content
 * - Collapsible tree branches with pixel trunk/twig connectors and active-page highlighting
 * - Responsive mobile drawer menu
 * - Functional logout button (calls /api/admin/auth DELETE)
 * - "View Live Store" link that opens the storefront in a new tab
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { PixelIcon, type PixelIconName } from "@/components/pixel/PixelIcon";

type NavLink = { name: string; href: string; icon: PixelIconName };

type NavBranch = {
  id: string;
  title: string;
  icon: PixelIconName;
  accent: string;
  links: NavLink[];
};

const ROOT_LINKS: NavLink[] = [
  { name: "Overview", href: "/admin", icon: "home" },
  { name: "Tiket Bantuan", href: "/admin/tickets", icon: "chat" },
  { name: "Analitik", href: "/admin/analytics", icon: "scroll" },
];

const NAV_BRANCHES: NavBranch[] = [
  {
    id: "shop",
    title: "Toko Minecraft",
    icon: "chest",
    accent: "#6DBA3A",
    links: [
      { name: "Pesanan Toko", href: "/admin/shop-orders", icon: "map" },
      { name: "Produk Toko", href: "/admin/shop-products", icon: "pickaxe" },
      { name: "Kategori Toko", href: "/admin/categories", icon: "grid" },
      { name: "Ulasan", href: "/admin/reviews", icon: "crown" },
    ],
  },
  {
    id: "topup",
    title: "Top Up & PPOB",
    icon: "gem",
    accent: "#3BC7D4",
    links: [
      { name: "Transaksi", href: "/admin/transactions", icon: "scroll" },
      { name: "Kasir (POS Manual)", href: "/admin/pos", icon: "cart" },
      { name: "Produk Top Up", href: "/admin/products", icon: "gem" },
      { name: "Branding Game", href: "/admin/games", icon: "gamepad" },
      { name: "Voucher Promo", href: "/admin/vouchers", icon: "tag" },
      { name: "Manager Harga", href: "/admin/settings/prices", icon: "coin" },
    ],
  },
  {
    id: "site",
    title: "Situs & Sistem",
    icon: "shield",
    accent: "#F2B318",
    links: [
      { name: "Popup & Pengumuman", href: "/admin/popups", icon: "gift" },
      { name: "Pengaturan Situs", href: "/admin/settings", icon: "shield" },
    ],
  },
];

const ALL_LINKS: NavLink[] = [...ROOT_LINKS, ...NAV_BRANCHES.flatMap((b) => b.links)];

const isActiveLink = (href: string, pathname: string) =>
  href === "/admin"
    ? pathname === "/admin"
    : pathname.startsWith(href) && !(href === "/admin/settings" && pathname.startsWith("/admin/settings/prices"));

function SidebarContent({
  pathname,
  openBranches,
  onToggleBranch,
  onToggleAll,
  onLogout,
  onClose,
}: {
  pathname: string;
  openBranches: Record<string, boolean>;
  onToggleBranch: (id: string) => void;
  onToggleAll: () => void;
  onLogout: () => void;
  onClose?: () => void;
}) {
  const allOpen = NAV_BRANCHES.every((b) => openBranches[b.id]);

  return (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b-[3px] border-[#2E2216] px-4">
        <Link href="/admin" className="flex items-center gap-2.5" onClick={onClose}>
          <span className="relative block h-9 w-9 overflow-hidden" style={{ boxShadow: "0 0 0 3px #2E2216" }}>
            <Image src="/logo.jpg" alt="" fill sizes="36px" className="object-cover" />
          </span>
          <span>
            <span className="px-title block text-xl leading-none text-white">
              Eter<span className="text-gold">Shop</span>
            </span>
            <span className="mt-0.5 block text-[11px] leading-none text-[#E8D9B5]">Panel admin</span>
          </span>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="grid h-10 w-10 place-items-center text-[#E8D9B5] hover:text-white lg:hidden"
          >
            <PixelIcon name="close" size={14} />
          </button>
        )}
      </div>

      <nav aria-label="Menu admin" className="flex-1 min-h-0 space-y-3 overflow-y-auto px-3 py-3.5">
        <div className="space-y-1.5">
          {ROOT_LINKS.map((link) => {
            const isActive = isActiveLink(link.href, pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-10 items-center gap-3 px-3 font-pixel text-[15px] transition-colors ${
                  isActive ? "bg-gold-l text-ink font-semibold" : "text-[#F2EAD3] hover:bg-[#52402c] hover:text-white"
                }`}
                style={{
                  boxShadow: isActive
                    ? "0 0 0 2px #F2B318, inset 2px 2px 0 0 rgb(255 255 255 / 0.65)"
                    : "inset 2px 2px 0 0 rgb(0 0 0 / 0.25)",
                }}
              >
                <PixelIcon name={link.icon} size={15} />
                <span className="truncate">{link.name}</span>
              </Link>
            );
          })}
        </div>

        <div className="border-t-2 border-dashed border-[#5c4832] pt-3">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#C8B79B]">Modul</span>
            <button
              type="button"
              onClick={onToggleAll}
              className="text-[10px] font-bold text-gold hover:underline cursor-pointer"
            >
              {allOpen ? "Ringkas" : "Buka semua"}
            </button>
          </div>

          <div className="space-y-2">
            {NAV_BRANCHES.map((branch) => {
              const isOpen = Boolean(openBranches[branch.id]);
              const hasActiveChild = branch.links.some((l) => isActiveLink(l.href, pathname));

              return (
                <section key={branch.id} aria-label={branch.title}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`tree-${branch.id}`}
                    onClick={() => onToggleBranch(branch.id)}
                    className={`flex w-full min-h-9 items-center justify-between gap-2 px-2 py-1.5 text-left transition-colors cursor-pointer ${
                      hasActiveChild && !isOpen
                        ? "bg-[#4a3a28] text-white"
                        : "text-[#F2EAD3] hover:bg-[#4a3a28]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0"
                        style={{ background: branch.accent, boxShadow: "0 0 0 2px #2E2216" }}
                      />
                      <PixelIcon name={branch.icon} size={13} className="shrink-0 text-[#E8D9B5]" />
                      <span className="truncate font-pixel text-sm">{branch.title}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {!isOpen && hasActiveChild && (
                        <span
                          aria-label="Ada halaman aktif"
                          className="h-2 w-2 bg-gold"
                          style={{ boxShadow: "0 0 0 1px #2E2216" }}
                        />
                      )}
                      <span className="font-mono text-[10px] text-[#C8B79B]">{branch.links.length}</span>
                      <PixelIcon
                        name="chevron"
                        size={11}
                        rotate={isOpen ? 0 : 270}
                        className="text-[#C8B79B] transition-transform"
                      />
                    </span>
                  </button>

                  {isOpen && (
                    <ul id={`tree-${branch.id}`} className="mt-1 space-y-0.5 pl-2.5">
                      {branch.links.map((link, idx) => {
                        const isActive = isActiveLink(link.href, pathname);
                        const isLast = idx === branch.links.length - 1;
                        return (
                          <li key={link.href} className="relative pl-4">
                            <span
                              aria-hidden="true"
                              className={`absolute left-1 top-0 w-[2px] bg-[#6B543B] ${isLast ? "h-1/2" : "h-full"}`}
                            />
                            <span
                              aria-hidden="true"
                              className={`absolute left-1 top-1/2 h-[2px] w-2.5 -translate-y-1/2 ${
                                isActive ? "bg-gold" : "bg-[#6B543B]"
                              }`}
                            />
                            <Link
                              href={link.href}
                              onClick={onClose}
                              aria-current={isActive ? "page" : undefined}
                              className={`flex min-h-9 items-center gap-2.5 px-2.5 py-1.5 text-[13px] transition-colors ${
                                isActive
                                  ? "bg-gold-l font-semibold text-ink"
                                  : "text-[#E8D9B5] hover:bg-[#52402c] hover:text-white"
                              }`}
                              style={
                                isActive
                                  ? {
                                      boxShadow:
                                        "0 0 0 2px #F2B318, inset 2px 2px 0 0 rgb(255 255 255 / 0.65)",
                                    }
                                  : undefined
                              }
                            >
                              <PixelIcon name={link.icon} size={13} className="shrink-0" />
                              <span className="truncate">{link.name}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="shrink-0 space-y-1 border-t-[3px] border-[#2E2216] p-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-10 items-center gap-3 px-3 text-sm font-semibold text-[#E8D9B5] hover:bg-[#52402c] hover:text-white"
        >
          <PixelIcon name="share" size={14} /> Buka toko (live)
        </a>
        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-10 w-full items-center gap-3 px-3 text-sm font-semibold text-[#F7A49B] hover:bg-[#52402c] cursor-pointer"
        >
          <PixelIcon name="arrow" size={14} /> Keluar
        </button>
      </div>
    </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openBranches, setOpenBranches] = useState<Record<string, boolean>>({
    shop: true,
    topup: true,
    site: true,
  });

  const handleToggleBranch = (id: string) => {
    setOpenBranches((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleAll = () => {
    const allOpen = NAV_BRANCHES.every((b) => openBranches[b.id]);
    const nextState = !allOpen;
    setOpenBranches({ shop: nextState, topup: nextState, site: nextState });
  };

  /** Logs out by deleting the session cookie via the auth API, then goes to login. */
  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
    } catch {
      // Even if the API call fails, redirect to login
    }
    router.push("/admin/login");
    router.refresh();
  };

  const isLoginPage = pathname === "/admin/login";
  const current = ALL_LINKS.find((l) => isActiveLink(l.href, pathname));
  const currentBranch = NAV_BRANCHES.find((b) => b.links.some((l) => isActiveLink(l.href, pathname)));

  if (isLoginPage) {
    return <div className="flex min-h-screen items-center justify-center bg-cream p-4">{children}</div>;
  }

  return (
    <div className="flex min-h-screen items-start bg-cream text-ink">
      <aside
        className="hidden w-64 shrink-0 flex-col bg-[#3a2d1f] lg:sticky lg:top-0 lg:flex lg:h-screen"
        style={{ boxShadow: "3px 0 0 0 #2E2216" }}
      >
        <SidebarContent
          pathname={pathname}
          openBranches={openBranches}
          onToggleBranch={handleToggleBranch}
          onToggleAll={handleToggleAll}
          onLogout={handleLogout}
        />
      </aside>

      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-[#2E2216]/70" onClick={() => setIsMobileMenuOpen(false)} />
          <aside
            className="absolute left-0 top-0 z-10 flex h-full w-72 flex-col bg-[#3a2d1f]"
            style={{ boxShadow: "3px 0 0 0 #2E2216" }}
          >
            <SidebarContent
              pathname={pathname}
              openBranches={openBranches}
              onToggleBranch={handleToggleBranch}
              onToggleAll={handleToggleAll}
              onLogout={handleLogout}
              onClose={() => setIsMobileMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      <div suppressHydrationWarning className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="grass-top sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between px-4 text-white md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="px-btn px-btn-cream px-btn-icon lg:hidden"
              aria-label="Buka menu admin"
              aria-expanded={isMobileMenuOpen}
            >
              <PixelIcon name="menu" size={16} />
            </button>
            <span
              className="flex min-w-0 items-center gap-2 font-pixel text-lg"
              style={{ textShadow: "2px 2px 0 #1D4A0C" }}
            >
              {current && <PixelIcon name={current.icon} size={16} className="shrink-0" />}
              {currentBranch && (
                <span className="hidden text-sm font-sans font-semibold text-[#E8F5DF] sm:inline">
                  {currentBranch.title} <span aria-hidden="true" className="mx-1 text-[#A7D885]">/</span>
                </span>
              )}
              <span className="truncate">{current?.name ?? "Admin"}</span>
            </span>
          </div>
          <span className="hidden shrink-0 text-sm text-[#E8F5DF] sm:block">
            Masuk sebagai <strong className="text-white">Admin</strong>
          </span>
        </header>

        <div className="flex-1 bg-cream p-4 pt-6 md:p-8 md:pt-8">{children}</div>
      </div>
    </div>
  );
}
