"use client";

import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { MobileHotbar } from '@/components/layout/MobileHotbar'
import { ScrollToTop } from '@/components/ui/ScrollToTop'
import { PromoBar } from '@/components/ui/PromoBar'
import { PopupManager } from '@/components/popup/PopupManager'
import { PageTracker } from '@/components/layout/PageTracker'
import { LiveSalesToast } from '@/components/ui/LiveSalesToast'
import { AchievementToasts } from '@/components/pixel/AchievementToast'

export default function ConditionalLayout({
  children,
  settings
}: {
  children: React.ReactNode,
  settings: any
}) {
  const pathname = usePathname();
  const isAdminArea = pathname?.startsWith('/admin');

  if (isAdminArea) {
    // Admin uses the same light pixel theme (no storefront chrome)
    return <main id="konten" className="admin-scope flex-1 bg-cream text-ink">{children}</main>;
  }

  let customPromoTexts: string[] = [];
  try {
    customPromoTexts = JSON.parse(settings?.promoBarTextsJson || "[]");
  } catch {}

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] px-btn px-btn-gold"
      >
        Lompat ke konten
      </a>
      <PromoBar ramadhanMode={settings?.ramadhanMode} customTexts={customPromoTexts} tone={settings?.promoBarTone} link={settings?.promoBarLink} endsAt={settings?.promoBarEndsAt} />
      <Navbar />
      <main id="konten" className="flex-1 pb-20 md:pb-0">
        {children}
      </main>
      <Footer />
      <MobileHotbar />
      <ScrollToTop />
      <AchievementToasts />
      <PopupManager />
      <PageTracker />
      <LiveSalesToast active={settings?.showLiveSales} />
    </MotionConfig>
  );
}
