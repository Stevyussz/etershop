/** POST: records one analytics event. Always answers 204 so tracking can never break a page. */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { EVENT_TYPES } from "@/lib/analyticsShared";
import { clientIp, createRateLimiter } from "@/lib/rateLimit";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegrambot|discordbot|headless|lighthouse|pingdom|uptime/i;
const trackerLimiter = createRateLimiter({ windowMs: 60_000, max: 60, maxKeys: 5000 });
const ok = () => new NextResponse(null, { status: 204 });
const str = (v: unknown, n: number) => (typeof v === "string" && v ? v.slice(0, n) : null);

export async function POST(req: NextRequest) {
  try {
    if (BOT.test(req.headers.get("user-agent") ?? "")) return ok();
    if (!trackerLimiter.consume(clientIp(req))) return ok();

    const b = await req.json().catch(() => null);
    if (!b || !EVENT_TYPES.includes(b.type)) return ok();
    const sid = str(b.sid, 40);
    if (!sid || !/^[a-z0-9]+$/.test(sid)) return ok();
    const value = Number(b.value);
    await prisma.analyticsEvent.create({
      data: {
        type: b.type,
        sid,
        path: str(b.path, 200),
        source: str(b.source, 24),
        device: b.device === "mobile" ? "mobile" : "desktop",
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
