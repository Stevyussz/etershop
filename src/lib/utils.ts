/**
 * @file src/lib/utils.ts
 * @description Pure, client-safe utility functions for EterShop.
 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Converts a brand name (e.g. "MOBILE LEGENDS") into a URL-safe slug (e.g. "mobile-legends").
 */
export function slugifyBrand(brand: string): string {
  return brand.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Normalizes Indonesian WhatsApp phone input to `628...` digits. */
export function normalizeWa(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  if (d.startsWith("8")) d = "62" + d;
  return d;
}

/** Extracts a safe message from an unknown thrown value. */
export function errorMessage(err: unknown, fallback = "Terjadi kesalahan."): string {
  return err instanceof Error && err.message ? err.message : fallback;
}
