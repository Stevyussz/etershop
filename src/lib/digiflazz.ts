/**
 * @file src/lib/digiflazz.ts
 * @description Centralized Digiflazz API client for EterShop.
 */

import { createDigiflazzSignature } from "@/lib/serverCrypto";
import fetch from "node-fetch";
import { HttpsProxyAgent } from "https-proxy-agent";
import { unstable_cache } from "next/cache";

type NodeFetchOptions = NonNullable<Parameters<typeof fetch>[1]>;

async function fetchViaProxy(url: string, options: NodeFetchOptions) {
  const proxyUrl = process.env.FIXIE_URL;
  const isProd = process.env.NODE_ENV === "production";

  if (isProd && !proxyUrl) {
    throw new Error(
      "[Digiflazz Proxy] FATAL: FIXIE_URL is missing in Production! Direct request blocked to prevent IP Whitelist errors."
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const fetchOptions: NodeFetchOptions = { ...options, signal: controller.signal };

    if (proxyUrl) {
      fetchOptions.agent = new HttpsProxyAgent(proxyUrl);
    }

    return await fetch(url, fetchOptions);
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("[Digiflazz Proxy] Request timed out (30s). Proxy is slow or Digiflazz is unreachable.");
    }
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[Digiflazz Proxy] Request failed:", msg);
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

const DIGIFLAZZ_BASE_URL = "https://api.digiflazz.com/v1";

function getCredentials(): { username: string; apiKey: string } {
  const username = process.env.DIGIFLAZZ_USERNAME;
  const apiKey = process.env.DIGIFLAZZ_API_KEY;

  if (!username || !apiKey) {
    throw new Error(
      "[Digiflazz] Missing credentials. Please set DIGIFLAZZ_USERNAME and DIGIFLAZZ_API_KEY in your .env file."
    );
  }

  return { username, apiKey };
}

export interface DigiflazzProduct {
  product_name: string;
  category: string;
  brand: string;
  type: string;
  seller_name: string;
  price: number;
  buyer_sku_code: string;
  buyer_product_status: boolean;
  seller_product_status: boolean;
  unlimited_stock: boolean;
  stock: number;
  multi: boolean;
  start_cut_off: string;
  end_cut_off: string;
  desc: string;
}

export interface DigiflazzBalance {
  deposit: number;
}

export interface DigiflazzTransactionResult {
  ref_id: string;
  customer_no: string;
  buyer_sku_code: string;
  message: string;
  status: "Sukses" | "Gagal" | "Pending";
  rc: string;
  sn: string;
  buyer_last_saldo: number;
  price: number;
}

interface DigiflazzBalanceResponse {
  data?: { deposit?: number };
}

interface DigiflazzPriceListResponse {
  data?: DigiflazzProduct[] | { message?: string };
  message?: string;
}

async function fetchDigiflazzBalanceLive(): Promise<number | null> {
  try {
    const { username, apiKey } = getCredentials();
    const sign = createDigiflazzSignature(username, apiKey, "depo");

    const res = await fetchViaProxy(`${DIGIFLAZZ_BASE_URL}/cek-saldo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cmd: "deposit", username, sign }),
    });

    if (!res.ok) return null;

    const json = (await res.json()) as DigiflazzBalanceResponse;
    return json.data?.deposit ?? null;
  } catch (error) {
    console.error("[Digiflazz] Failed to fetch balance:", error);
    return null;
  }
}

export async function fetchDigiflazzBalanceFresh(): Promise<number | null> {
  return fetchDigiflazzBalanceLive();
}

export const getDigiflazzBalance = unstable_cache(
  async () => fetchDigiflazzBalanceLive(),
  ["digiflazz-balance-cache"],
  { revalidate: 86400, tags: ["digiflazz-balance"] }
);

export async function getDigiflazzPriceList(): Promise<DigiflazzProduct[]> {
  try {
    const { username, apiKey } = getCredentials();
    const sign = createDigiflazzSignature(username, apiKey, "pricelist");

    const res = await fetchViaProxy(`${DIGIFLAZZ_BASE_URL}/price-list`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cmd: "prepaid", username, sign }),
    });

    if (!res.ok) {
      const errorBody = await res.text();
      throw new Error(`Digiflazz price-list returned HTTP ${res.status}: ${errorBody}`);
    }

    const json = (await res.json()) as DigiflazzPriceListResponse;

    if (!Array.isArray(json.data)) {
      const errorMsg = json.data?.message || json.message || JSON.stringify(json);
      throw new Error(`Digiflazz API rejected request: ${errorMsg}`);
    }

    return json.data;
  } catch (error) {
    console.error("[Digiflazz] Failed to fetch price list:", error);
    throw error;
  }
}

export async function executeDigiflazzTopup(
  sku: string,
  customerNo: string,
  refId: string
): Promise<{ data: DigiflazzTransactionResult }> {
  const MAX_RETRIES = 3;
  const RETRY_DELAY_MS = 1500;

  const { username, apiKey } = getCredentials();
  const sign = createDigiflazzSignature(username, apiKey, refId);

  const payload = {
    username,
    buyer_sku_code: sku,
    customer_no: customerNo,
    ref_id: refId,
    sign,
  };

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`[Digiflazz] Topup attempt ${attempt}/${MAX_RETRIES} for refId: ${refId}`);

      const response = await fetchViaProxy(`${DIGIFLAZZ_BASE_URL}/transaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as { data: DigiflazzTransactionResult };
      const digiStatus = data?.data?.status;

      if (digiStatus === "Gagal") {
        console.warn(`[Digiflazz] Transaction explicitly FAILED for ${refId}:`, data?.data?.message);
        return data;
      }

      return data;
    } catch (err: unknown) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.error(`[Digiflazz] Attempt ${attempt} failed for ${refId}:`, lastError.message);

      if (attempt < MAX_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  }

  throw new Error(`[Digiflazz] Transaction failed after ${MAX_RETRIES} attempts for ${refId}. Last error: ${lastError?.message}`);
}

export async function checkDigiflazzTransactionStatus(
  refId: string,
  sku: string,
  customerNo: string
): Promise<{ data: DigiflazzTransactionResult }> {
  const { username, apiKey } = getCredentials();
  const sign = createDigiflazzSignature(username, apiKey, refId);

  const payload = {
    username,
    buyer_sku_code: sku,
    customer_no: customerNo,
    ref_id: refId,
    sign,
    cmd: "status",
  };

  try {
    const response = await fetchViaProxy(`${DIGIFLAZZ_BASE_URL}/transaction`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as { data: DigiflazzTransactionResult };

    if (!response.ok || !data?.data) {
      throw new Error(`Digiflazz status check returned error: ${JSON.stringify(data)}`);
    }

    return data;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`[Digiflazz] Status check failed for ${refId}:`, msg);
    throw error;
  }
}
