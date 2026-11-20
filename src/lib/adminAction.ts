/**
 * @file src/lib/adminAction.ts
 * @description Unified Server Action wrapper for admin mutations: verifies session,
 * maps Prisma/validation errors safely, and guarantees a consistent ActionResult shape.
 */
import { verifyAdmin } from "@/lib/auth";

export type ActionResult<T = void> = [T] extends [void]
  ? { ok: true; message: string } | { ok: false; message: string }
  : { ok: true; message: string; data: T } | { ok: false; message: string };

export class AdminInputError extends Error {}

function mapAdminError(label: string, err: unknown): { ok: false; message: string } {
  const code = typeof err === "object" && err !== null && "code" in err ? String((err as { code?: unknown }).code) : "";
  if (code === "P2002") {
    return { ok: false, message: "Data dengan nilai yang sama sudah ada (misalnya slug atau kode). Gunakan nilai lain." };
  }
  if (code === "P2025") {
    return { ok: false, message: "Data tidak ditemukan. Mungkin sudah dihapus. Muat ulang halaman." };
  }
  if (code === "P2023") {
    return { ok: false, message: "ID data tidak valid." };
  }

  const msg = err instanceof Error ? err.message : "";
  if (msg.startsWith("Unauthorized")) {
    return { ok: false, message: "Sesi admin berakhir. Silakan login ulang." };
  }
  if (err instanceof AdminInputError) {
    return { ok: false, message: msg };
  }

  console.error(`[${label}] Unexpected error:`, err);
  return { ok: false, message: "Terjadi kesalahan server. Coba lagi sebentar." };
}

export async function runAdminAction(
  label: string,
  fn: () => Promise<string | void>
): Promise<ActionResult> {
  try {
    await verifyAdmin();
    const message = await fn();
    return { ok: true, message: message || "Tersimpan." };
  } catch (err: unknown) {
    return mapAdminError(label, err);
  }
}

export async function runAdminActionData<T>(
  label: string,
  fn: () => Promise<{ data: T; message?: string }>
): Promise<{ ok: true; message: string; data: T } | { ok: false; message: string }> {
  try {
    await verifyAdmin();
    const { data, message } = await fn();
    return { ok: true, message: message || "Tersimpan.", data };
  } catch (err: unknown) {
    return mapAdminError(label, err);
  }
}
