/**
 * @file src/lib/topupBalanceLock.ts
 * @description Smart balance lock for Digiflazz top-up products.
 * Locks SKUs whose modal (`originalPrice`) exceeds currently available Digiflazz deposit,
 * subtracting safety buffer and concurrent in-flight `PAID` orders without leaking balances to buyers.
 */

import prisma from "@/lib/prisma";
import { fetchDigiflazzBalanceFresh, getDigiflazzBalance } from "@/lib/digiflazz";
import { maybeNotifyLowBalance } from "@/lib/telegram";

export interface TopupBalanceLockState {
  enabled: boolean;
  buffer: number;
  rawBalance: number | null;
  reservedAmount: number;
  effectiveBalance: number | null;
  updatedAt: string | null;
}

const IN_FLIGHT_WINDOW_MS = 10 * 60_000;
const STALE_CACHE_MS = 6 * 3600_000;

/** Persists the latest known Digiflazz deposit and evaluates low-balance alert throttling. */
export async function recordDigiflazzBalance(balance: number | null | undefined): Promise<void> {
  if (typeof balance !== "number" || !Number.isFinite(balance) || balance < 0) return;

  try {
    const now = new Date();
    await prisma.siteSettings.upsert({
      where: { id: "main" },
      update: {
        cachedDigiflazzBalance: balance,
        cachedDigiflazzBalanceAt: now,
      },
      create: {
        id: "main",
        cachedDigiflazzBalance: balance,
        cachedDigiflazzBalanceAt: now,
      },
    });
  } catch (err) {
    console.warn("[BalanceLock] Failed to persist cached Digiflazz balance:", err);
  }

  await maybeNotifyLowBalance(balance).catch(() => {});
}

/**
 * Computes effective available balance:
 * `rawBalance - reservedAmount (recent in-flight PAID orders after last balance sync) - buffer`.
 */
export async function getEffectiveTopupBalanceState(opts?: {
  liveRefresh?: boolean;
}): Promise<TopupBalanceLockState> {
  const tenMinAgo = new Date(Date.now() - IN_FLIGHT_WINDOW_MS);

  const [settings, inFlightOrders] = await Promise.all([
    prisma.siteSettings
      .findUnique({
        where: { id: "main" },
        select: {
          topupBalanceLock: true,
          topupBalanceBuffer: true,
          cachedDigiflazzBalance: true,
          cachedDigiflazzBalanceAt: true,
        },
      })
      .catch(() => null),
    prisma.topupTransaction
      .findMany({
        where: {
          status: "PAID",
          updatedAt: { gte: tenMinAgo },
        },
        select: {
          cost: true,
          updatedAt: true,
        },
      })
      .catch(() => []),
  ]);

  const enabled = settings?.topupBalanceLock !== false;
  const buffer = Math.max(0, Math.round(Number(settings?.topupBalanceBuffer ?? 0)));
  let rawBalance = settings?.cachedDigiflazzBalance ?? null;
  let updatedAtDate = settings?.cachedDigiflazzBalanceAt ?? null;

  if (opts?.liveRefresh) {
    const fresh = await fetchDigiflazzBalanceFresh().catch(() => null);
    if (fresh !== null) {
      rawBalance = fresh;
      updatedAtDate = new Date();
      await recordDigiflazzBalance(fresh);
    }
  } else {
    const isStale =
      rawBalance === null ||
      !updatedAtDate ||
      Date.now() - updatedAtDate.getTime() > STALE_CACHE_MS;
    if (isStale) {
      const cached = await getDigiflazzBalance().catch(() => null);
      if (cached !== null) {
        rawBalance = cached;
        updatedAtDate = new Date();
        await recordDigiflazzBalance(cached);
      }
    }
  }

  const syncEpochMs = updatedAtDate ? updatedAtDate.getTime() : 0;
  let reservedAmount = 0;
  for (const tx of inFlightOrders) {
    if (tx.updatedAt.getTime() > syncEpochMs) {
      reservedAmount += Math.max(0, Number(tx.cost ?? 0));
    }
  }

  const effectiveBalance =
    rawBalance !== null ? Math.max(0, Math.round(rawBalance - reservedAmount - buffer)) : null;

  return {
    enabled,
    buffer,
    rawBalance,
    reservedAmount: Math.round(reservedAmount),
    effectiveBalance,
    updatedAt: updatedAtDate ? updatedAtDate.toISOString() : null,
  };
}

/** Fail-open when disabled or balance is unknown (`effectiveBalance === null`). */
export function isProductBalanceLocked(
  originalPrice: number,
  state: TopupBalanceLockState
): boolean {
  if (!state.enabled || state.effectiveBalance === null) return false;
  return originalPrice > state.effectiveBalance;
}
