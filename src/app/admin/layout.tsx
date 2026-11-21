/**
 * @file src/app/admin/layout.tsx
 * @description Client-side Admin layout with sidebar navigation and topbar.
 *
 * Features:
 * - Sidebar navigation with active-link highlighting
 * - Functional logout button (calls /api/admin/auth DELETE)
 * - Responsive: hidden on mobile with a hamburger menu toggle
 * - "View Live Store" link that opens the storefront in a new tab
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { PixelIcon, type PixelIconName } from "@/components/pixel/PixelIcon";

type NavLink = { name: string; href: string; icon: PixelIconName };

/** Sidebar grouped by business area so shop (catalog) and top-up tools are not mixed. */
const NAV_GROUPS: { title: string | null; accent: string; links: NavLink[] }[] = [
  {
    title: null,
    accent: "#F2B318",
    links: [
      { name: "Overview", href: "/admin", icon: "home" },
      { name: "Tiket Bantuan", href: "/admin/tickets", icon: "chat" },
      { name: "Analitik", href: "/admin/analytics", icon: "scroll" },
    ],
  },
  {
    title: "Toko Minecraft",
    accent: "#6DBA3A",
    links: [
      { name: "Pesanan Toko", href: "/admin/shop-orders", icon: "map" },
      { name: "Produk Toko", href: "/admin/shop-products", icon: "pickaxe" },
      { name: "Kategori Toko", href: "/admin/categories", icon: "grid" },
      { name: "Ulasan", href: "/admin/reviews", icon: "crown" },
    ],
  },
  {
    title: "Top Up & PPOB",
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
  { title: "Situs", accent: "#E8D9B5", links: [{ name: "Popup & Pengumuman", href: "/admin/popups", icon: "gift" }, { name: "Pengaturan Situs", href: "/admin/settings", icon: "shield" }] },
];
const NAV_LINKS: NavLink[] = NAV_GROUPS.flatMap((g) => g.links);

const isActiveLink = (href: string, pathname: string) =>
  href === "/admin" ? pathname === "/admin" : pathname.startsWith(href) && !(href === "/admin/settings" && pathname.startsWith("/admin/settings/prices"));

function SidebarContent({
  pathname,
  onLogout,
  onClose,
}: {
  pathname: string;
  onLogout: () => void;
  onClose?: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b-[3px] border-[#2E2216] p-5">
        <Link href="/admin" className="flex items-center gap-2.5" onClick={onClose}>
          <span className="relative block h-9 w-9 overflow-hidden" style={{ boxShadow: "0 0 0 3px #2E2216" }}>
            <Image src="/logo.jpg" alt="" fill sizes="36px" className="object-cover" />
          </span>
          <span>
            <span className="px-title block text-xl text-white">Eter<span className="text-gold">Shop</span></span>
            <span className="block text-xs text-[#E8D9B5]">Panel admin</span>
          </span>
        </Link>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Tutup menu" className="grid h-11 w-11 place-items-center text-[#E8D9B5] hover:text-white lg:hidden">
            <PixelIcon name="close" size={14} />
          </button>
        )}
      </div>

      <nav aria-label="Menu admin" className="flex-1 space-y-5 overflow-y-auto p-4">
        {NAV_GROUPS.map((group) => (
          <section key={group.title ?? "main"} aria-labelledby={group.title ? `nav-${group.title}` : undefined} className="space-y-2">
            {group.title && (
              <h2 id={`nav-${group.title}`} className="flex items-center gap-2 px-1 pb-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#E8D9B5]">
                <span aria-hidden="true" className="h-3 w-3 shrink-0" style={{ background: group.accent, boxShadow: "0 0 0 2px #2E2216" }} />
                {group.title}
              </h2>
            )}
        {group.links.map((link) => {
          const isActive = isActiveLink(link.href, pathname);
          return (
            <Link
              key={link.name}
              href={link.href}
              onClick={onClose}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 px-3 font-pixel text-base ${isActive ? "bg-gold-l text-ink" : "text-[#F2EAD3] hover:bg-[#5a4630]"}`}
              style={{
                boxShadow: isActive
                  ? "0 0 0 3px #F2B318, inset 3px 3px 0 0 rgb(255 255 255 / 0.6)"
                  : "inset 3px 3px 0 0 rgb(0 0 0 / 0.25)",
              }}
            >
              <PixelIcon name={link.icon} size={16} />
              {link.name}
            </Link>
          );
        })}
          </section>
        ))}
      </nav>

      <div className="space-y-2 border-t-[3px] border-[#2E2216] p-4">
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 px-3 text-sm font-semibold text-[#E8D9B5] hover:bg-[#5a4630] hover:text-white">
          <PixelIcon name="share" size={14} /> Buka toko (live)
        </a>
        <button type="button" onClick={onLogout} className="flex min-h-11 w-full items-center gap-3 px-3 text-sm font-semibold text-[#F7A49B] hover:bg-[#5a4630]">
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
  const current = NAV_LINKS.find((l) => isActiveLink(l.href, pathname));

  if (isLoginPage) {
    return <div className="flex min-h-screen items-center justify-center bg-cream p-4">{children}</div>;
  }

  return (
    <div className="flex min-h-screen bg-cream text-ink">
      <aside className="hidden w-64 shrink-0 flex-col bg-[#3a2d1f] lg:flex" style={{ boxShadow: "3px 0 0 0 #2E2216" }}>
        <SidebarContent pathname={pathname} onLogout={handleLogout} />
      </aside>

      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-[#2E2216]/70" onClick={() => setIsMobileMenuOpen(false)} />
          <aside className="absolute left-0 top-0 z-10 flex h-full w-72 flex-col bg-[#3a2d1f]" style={{ boxShadow: "3px 0 0 0 #2E2216" }}>
            <SidebarContent pathname={pathname} onLogout={handleLogout} onClose={() => setIsMobileMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div suppressHydrationWarning className="flex min-h-screen flex-1 flex-col overflow-hidden">
        <header className="grass-top z-10 flex h-16 shrink-0 items-center justify-between px-4 text-white md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="px-btn px-btn-cream px-btn-icon lg:hidden"
              aria-label="Buka menu admin"
              aria-expanded={isMobileMenuOpen}
            >
              <PixelIcon name="menu" size={16} />
            </button>
            <span className="flex items-center gap-2 font-pixel text-lg" style={{ textShadow: "2px 2px 0 #1D4A0C" }}>
              {current && <PixelIcon name={current.icon} size={16} />}
              {current?.name ?? "Admin"}
            </span>
          </div>
          <span className="hidden text-sm text-[#E8F5DF] sm:block">Masuk sebagai <strong className="text-white">Admin</strong></span>
        </header>

        <div className="flex-1 overflow-y-auto bg-cream p-4 pt-8 md:p-8 md:pt-10">{children}</div>
      </div>
    </div>
  );
}
