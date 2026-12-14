"use client";

import { usePathname } from "next/navigation";
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { MobileHotbar } from '@/components/layout/MobileHotbar'
import { ScrollToTop } from '@/components/ui/ScrollToTop'
import { PromoBar } from '@/components/ui/PromoBar'
import { WinterSnowfall } from '@/components/ui/WinterSnowfall'
import { PopupManager } from '@/components/popup/PopupManager'
import { PageTracker } from '@/components/layout/PageTracker'
import { LiveSalesToast } from '@/components/ui/LiveSalesToast'
import { AchievementToasts } from '@/components/pixel/AchievementToast'

export interface LayoutSettings {
  ramadhanMode?: boolean;
  winterMode?: boolean;
  promoBarTextsJson?: string | null;
  promoBarTone?: string | null;
  promoBarLink?: string | null;
  promoBarEndsAt?: string | Date | null;
  showLiveSales?: boolean;
}

export default function ConditionalLayout({
  children,
  settings
}: {
  children: React.ReactNode,
  settings: LayoutSettings | null
}) {
  const pathname = usePathname();
  const isAdminArea = pathname?.startsWith('/admin');

  if (isAdminArea) {
    return <main id="konten" className="admin-scope flex-1 bg-cream text-ink">{children}</main>;
  }

  let customPromoTexts: string[] = [];
  try {
    customPromoTexts = JSON.parse(settings?.promoBarTextsJson || "[]");
  } catch {}

  const winterMode = settings?.winterMode !== false;

  return (
    <div className={winterMode ? "winter-mode flex min-h-screen flex-col" : "flex min-h-screen flex-col"}>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:inline-flex focus:items-center focus:rounded-lg focus:bg-grass-d focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg"
      >
        Lompat ke konten
      </a>
      <PromoBar ramadhanMode={settings?.ramadhanMode} winterMode={winterMode} customTexts={customPromoTexts} tone={settings?.promoBarTone} link={settings?.promoBarLink} endsAt={settings?.promoBarEndsAt} />
      <Navbar />
      <main id="konten" className="flex-1 pb-20 md:pb-0">
        {children}
      </main>
      <Footer />
      <MobileHotbar />
      <ScrollToTop />
      <WinterSnowfall active={winterMode} />
      <AchievementToasts />
      <PopupManager />
      <PageTracker />
      <LiveSalesToast active={Boolean(settings?.showLiveSales)} />
    </div>
  );
}
