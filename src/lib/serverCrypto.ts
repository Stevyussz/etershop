/**
 * @file src/lib/serverCrypto.ts
 * @description Server-only cryptographic ID & signature generators (Node `crypto`).
 * Kept separate from src/lib/utils.ts so client bundles never import Node's crypto module.
 */
import crypto from "crypto";

/**
 * Generates a unique, time-based order ID for a new transaction.
 * Format: TRX-{timestamp}-{6 random hex chars}
 */
export function generateOrderId(): string {
  const randomHex = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TRX-${Date.now()}-${randomHex}`;
}

/**
 * Creates an MD5 signature for Digiflazz API requests.
 * @param username - Digiflazz account username.
 * @param apiKey - Digiflazz API key.
 * @param suffix - Suffix string appended before hashing ("pricelist", "depo", or ref_id).
 */
export function createDigiflazzSignature(username: string, apiKey: string, suffix: string): string {
  return crypto.createHash("md5").update(username + apiKey + suffix).digest("hex");
}
