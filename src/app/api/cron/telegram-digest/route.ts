/**
 * @file src/app/api/cron/telegram-digest/route.ts
 * @description Daily admin digest & optional stuck-order rescue endpoint for scheduled cron jobs.
 */

import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { timingSafeEqual } from "@/lib/session";
import { sendTelegramMessage } from "@/lib/telegram";
import {
  buildDailySummaryMessage,
  rescueStuckTopups,
} from "@/lib/telegramAdminOps";
import { getEffectiveTopupBalanceState } from "@/lib/topupBalanceLock";

export const dynamic = "force-dynamic";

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

async function handleDigest(req: NextRequest) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const runRescue = req.nextUrl.searchParams.get("rescue") === "1";
    const rescued = runRescue ? await rescueStuckTopups() : null;

    await getEffectiveTopupBalanceState({ liveRefresh: true }).catch(() => null);

    const chatId = process.env.TELEGRAM_CHAT_ID;
    let sent = false;
    if (chatId && process.env.TELEGRAM_BOT_TOKEN) {
      const digest = await buildDailySummaryMessage();
      const res = await sendTelegramMessage(chatId, digest.text, { keyboard: digest.keyboard });
      sent = res.ok;
    }

    return NextResponse.json({
      ok: true,
      sent,
      ...(rescued ? { rescued: rescued.rescued, rescueTotal: rescued.total } : {}),
    });
  } catch (error) {
    console.error("[TelegramDigest]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return handleDigest(req);
}

export async function POST(req: NextRequest) {
  return handleDigest(req);
}
