/** POST: records one analytics event. Always answers 204 so tracking can never break a page. */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { EVENT_TYPES } from "@/lib/analyticsShared";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegrambot|discordbot|headless|lighthouse|pingdom|uptime/i;
const hits = new Map<string, number[]>();
const ok = () => new NextResponse(null, { status: 204 });
const str = (v: unknown, n: number) => (typeof v === "string" && v ? v.slice(0, n) : null);

export async function POST(req: NextRequest) {
  try {
    if (BOT.test(req.headers.get("user-agent") ?? "")) return ok();
    const ip = (req.headers.get("x-forwarded-for") ?? "?").split(",")[0].trim();
    const now = Date.now();
    const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
    if (list.length >= 60) return ok();
    list.push(now); hits.set(ip, list);
    if (hits.size > 5000) hits.clear();

    const b = await req.json().catch(() => null);
    if (!b || !EVENT_TYPES.includes(b.type)) return ok();
    const sid = str(b.sid, 40);
    if (!sid || !/^[a-z0-9]+$/.test(sid)) return ok();
    const value = Number(b.value);
    await prisma.analyticsEvent.create({
      data: {
        type: b.type, sid,
        path: str(b.path, 200), source: str(b.source, 24), device: b.device === "mobile" ? "mobile" : "desktop",
        productId: /^[a-f0-9]{24}$/.test(b.productId ?? "") ? b.productId : null,
        popupId: /^[a-f0-9]{24}$/.test(b.popupId ?? "") ? b.popupId : null,
        value: Number.isFinite(value) && value > 0 ? Math.min(value, 1e9) : null,
      },
    });
  } catch (e) {
    console.error("[analytics]", e);
  }
  return ok();
}
