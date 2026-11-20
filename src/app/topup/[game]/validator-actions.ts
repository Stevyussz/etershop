/**
 * @file src/app/topup/[game]/validator-actions.ts
 * @description Public Server Actions for top-up checkout (nickname lookup + voucher preview).
 */

"use server";

import prisma from "@/lib/prisma";
import { validateVoucher, type VoucherValidationResult } from "@/lib/vouchers";

const GAME_SLUG_MAP: Record<string, string[]> = {
  "MOBILE LEGENDS": ["mobile-legends", "mobilelegends", "ml", "mlbb"],
  "FREE FIRE": ["free-fire", "ff", "freefire"],
  "VALORANT": ["valorant", "val"],
  "GENSHIN IMPACT": ["genshin-impact", "genshin"],
  "PUBG MOBILE": ["pubg-mobile", "pubg", "pubgm"],
};

const FALLBACK_PROVIDERS = [
  "https://api.vany.my.id/api/game/",
  "https://api.henscorp.site/api/game/",
  "https://api.caliph.dev/api/game/",
  "https://api.kuhaku.id/api/game/",
  "https://api.razu.my.id/api/game/",
];

const BROWSER_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: "https://www.google.com/",
};

interface ValidatorApiPayload {
  status?: boolean | number | string;
  error?: unknown;
  nickname?: string;
  name?: string;
  username?: string;
  name_user?: string;
  data?: { name?: string; nickname?: string };
  result?: { nickname?: string; name?: string };
}

/** Validates a game nickname with automatic failover across multiple providers. */
export async function validateNickname(brand: string, gameId: string, zoneId?: string) {
  try {
    const normalizedBrand = brand.trim().toUpperCase();
    const slugs = GAME_SLUG_MAP[normalizedBrand];

    if (!slugs || slugs.length === 0) {
      return { success: false, message: "Validasi tidak tersedia untuk game ini." };
    }

    const cleanId = gameId.replace(/\s+/g, "").trim();
    const cleanZone = zoneId ? zoneId.replace(/\s+/g, "").trim() : "";

    const settings = await prisma.siteSettings.findUnique({
      where: { id: "main" },
      select: { gameValidatorUrl: true },
    });
    const primaryBaseUrl = settings?.gameValidatorUrl || FALLBACK_PROVIDERS[0];

    const providers = Array.from(new Set([primaryBaseUrl, ...FALLBACK_PROVIDERS])).filter(Boolean);

    for (const baseUrl of providers) {
      for (const slug of slugs) {
        let url = `${baseUrl}${slug}?id=${encodeURIComponent(cleanId)}`;
        if (cleanZone && normalizedBrand === "MOBILE LEGENDS") {
          url += `&zone=${encodeURIComponent(cleanZone)}`;
        }

        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 7000);

          const res = await fetch(url, {
            method: "GET",
            headers: BROWSER_HEADERS,
            signal: controller.signal,
            next: { revalidate: 60 },
          });
          clearTimeout(timeoutId);

          if (!res.ok) continue;

          const data = (await res.json()) as ValidatorApiPayload | null;
          if (!data) continue;
          if (data.status === false || data.status === "404" || data.status === 404 || data.error) {
            continue;
          }

          const nickname =
            data.nickname ||
            data.name ||
            data.username ||
            data.name_user ||
            data.data?.name ||
            data.data?.nickname ||
            data.result?.nickname ||
            data.result?.name;

          if (nickname && typeof nickname === "string" && nickname.length > 0) {
            return { success: true, nickname };
          }
        } catch (e: unknown) {
          const msg = e instanceof Error ? e.message : String(e);
          console.warn(`[Validator] Request failed for ${url}:`, msg);
        }
      }
    }

    return {
      success: false,
      message: "Server validasi sedang sibuk. Silakan pastikan ID benar dan lanjut transaksi.",
    };
  } catch (error) {
    console.error("[Validator] Nickname check critical failure:", error);
    return { success: false, message: "Gagal menghubungkan ke sistem validasi." };
  }
}

/** Public voucher preview for the top-up checkout page (always scoped to TOPUP). */
export async function checkTopupVoucher(code: string, amount: number): Promise<VoucherValidationResult> {
  return validateVoucher(code, amount, "TOPUP");
}
