/**
 * @file src/app/api/admin/rescue-stuck/route.ts
 * @description Admin/cron endpoint (POST only) to rescue transactions stuck in PAID state.
 */

import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { timingSafeEqual } from "@/lib/session";
import { rescueStuckTopups } from "@/lib/telegramAdminOps";

async function isAuthorized(req: NextRequest): Promise<boolean> {
  if (await isAdminRequest()) return true;

  const adminSecret = process.env.ADMIN_SECRET || "";
  const headerToken = req.headers.get("x-admin-secret") || "";
  if (adminSecret.length > 0 && headerToken.length > 0 && timingSafeEqual(headerToken, adminSecret)) {
    return true;
  }

  const cronSecret = process.env.CRON_SECRET || "";
  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (cronSecret.length > 0 && bearerToken.length > 0 && timingSafeEqual(bearerToken, cronSecret)) {
    return true;
  }

  return false;
}

export async function POST(req: NextRequest) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { total, rescued, results } = await rescueStuckTopups();
    if (total === 0) {
      return NextResponse.json({ message: "No stuck transactions found.", rescued: 0 });
    }
    return NextResponse.json({
      message: `Rescue complete. Processed ${results.length} transaction(s).`,
      rescued,
      results,
    });
  } catch (error: unknown) {
    console.error("[RescueStuck] Critical error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
