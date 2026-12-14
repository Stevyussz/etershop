import prisma from "@/lib/prisma";
import { getEffectiveTopupBalanceState, isProductBalanceLocked } from "@/lib/topupBalanceLock";
import SettingsClient, { type AdminSiteSettings } from "./SettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  let settings: AdminSiteSettings | null = null;
  let loadFailed = false;
  let balanceSummary = {
    effectiveBalance: null as number | null,
    lockedSkuCount: 0,
    totalActiveSkuCount: 0,
  };

  try {
    const [s, lockState, activePrices] = await Promise.all([
      prisma.siteSettings.findUnique({ where: { id: "main" } }),
      getEffectiveTopupBalanceState(),
      prisma.topupProduct.findMany({ where: { isActive: true }, select: { originalPrice: true } }),
    ]);

    balanceSummary = {
      effectiveBalance: lockState.effectiveBalance,
      lockedSkuCount: activePrices.filter((p) => isProductBalanceLocked(p.originalPrice, lockState)).length,
      totalActiveSkuCount: activePrices.length,
    };

    if (s) {
      settings = {
        popupImageUrl: s.popupImageUrl,
        popupLink: s.popupLink,
        popupActive: s.popupActive,
        ramadhanMode: s.ramadhanMode,
        winterMode: s.winterMode !== false,
        countdownEnd: s.countdownEnd ? s.countdownEnd.toISOString() : null,
        showLiveSales: s.showLiveSales,
        bannerItemsJson: s.bannerItemsJson,
        promoBarTextsJson: s.promoBarTextsJson,
        promoBarTone: s.promoBarTone,
        promoBarLink: s.promoBarLink,
        promoBarEndsAt: s.promoBarEndsAt ? s.promoBarEndsAt.toISOString() : null,
        topupBalanceLock: s.topupBalanceLock !== false,
        topupBalanceBuffer: s.topupBalanceBuffer ?? 0,
      };
    }
  } catch (error) {
    console.error("[AdminSettingsPage] Failed to load site settings:", error);
    loadFailed = true;
  }

  return (
    <SettingsClient
      initialSettings={settings}
      loadFailed={loadFailed}
      balanceSummary={balanceSummary}
    />
  );
}
