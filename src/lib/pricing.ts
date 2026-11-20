/**
 * @file src/lib/pricing.ts
 * @description Single source of truth for top-up selling price & margin calculation.
 */

export interface MarkupSettings {
  globalMarkupType?: string | null;
  globalMarkupPercent?: number | null;
  globalMarkupFixed?: number | null;
}

const ROUNDING_UNIT = 100;
const LEGACY_MODAL_THRESHOLD = 50_000;
const LEGACY_FIXED_MARGIN = 2_000;
const LEGACY_PERCENT = 5;

/**
 * Calculates the dynamic selling price from supplier cost and global markup settings.
 */
export function calculateDynamicPrice(cost: number, settings?: MarkupSettings | null): number {
  const type = settings?.globalMarkupType || "TIERED";
  const percent = Number(settings?.globalMarkupPercent) || LEGACY_PERCENT;
  const fixed = Number(settings?.globalMarkupFixed) || LEGACY_FIXED_MARGIN;

  if (type === "PERCENT") {
    const roundedMargin = Math.ceil((cost * (percent / 100)) / ROUNDING_UNIT) * ROUNDING_UNIT;
    return cost + roundedMargin;
  }

  if (type === "FIXED") {
    return cost + fixed;
  }

  // TIERED (default legacy strategy)
  if (cost < LEGACY_MODAL_THRESHOLD) {
    return cost + LEGACY_FIXED_MARGIN;
  }
  const roundedMargin = Math.ceil((cost * (LEGACY_PERCENT / 100)) / ROUNDING_UNIT) * ROUNDING_UNIT;
  return cost + roundedMargin;
}

/**
 * Legacy tiered selling price calculation (used when no SiteSettings override is supplied).
 */
export function calculateSellingPrice(cost: number): number {
  return calculateDynamicPrice(cost, { globalMarkupType: "TIERED" });
}
