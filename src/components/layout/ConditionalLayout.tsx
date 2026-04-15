"use client";

import { usePathname } from "next/navigation";
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { ScrollToTop } from '@/components/ui/ScrollToTop'
import { PromoBar } from '@/components/ui/PromoBar'
import { PopupOverlay } from '@/components/ui/PopupOverlay'
import { LiveSalesToast } from '@/components/ui/LiveSalesToast'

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
    return <main className="flex-1">{children}</main>;
  }

  // Parse custom promo bar texts from JSON
  let customPromoTexts: string[] = [];
  try {
    customPromoTexts = JSON.parse(settings?.promoBarTextsJson || "[]");
  } catch {}

  // Parse banner items from JSON (for future use in page)
  let bannerItems: any[] = [];
  try {
    bannerItems = JSON.parse(settings?.bannerItemsJson || "[]");
  } catch {}

  return (
    <>
      <PromoBar ramadhanMode={settings?.ramadhanMode} customTexts={customPromoTexts} />
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
      <ScrollToTop />
      <PopupOverlay 
        imageUrl={settings?.popupImageUrl} 
        link={settings?.popupLink}
        active={settings?.popupActive}
      />
      <LiveSalesToast active={settings?.showLiveSales} />
    </>
  );
}
