/**
 * GET ?t=token: serves a support ticket file to the ticket link holder or an authenticated admin.
 * Strictly sandboxed against active script execution (`nosniff`, `sandbox` CSP).
 */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { isAdminRequest } from "@/lib/auth";
import { INLINE_IMAGE } from "@/lib/fileTypes";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[a-f0-9]{24}$/.test(id)) return new NextResponse("Not found", { status: 404 });

  const file = await prisma.ticketFile.findUnique({ where: { id } });
  if (!file) return new NextResponse("Not found", { status: 404 });

  const t = req.nextUrl.searchParams.get("t") || "";
  let allowed = false;
  if (t) {
    const ticket = await prisma.supportTicket.findUnique({
      where: { id: file.ticketId },
      select: { accessToken: true },
    });
    allowed = Boolean(ticket && timingSafeEqual(t, ticket.accessToken));
  }
  if (!allowed) allowed = await isAdminRequest();
  if (!allowed) return new NextResponse("Not found", { status: 404 });

  const inline = INLINE_IMAGE.test(file.mime) && req.nextUrl.searchParams.get("dl") !== "1";
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": inline ? file.mime : "application/octet-stream",
      "Content-Length": String(file.data.length),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; sandbox",
      "Referrer-Policy": "no-referrer",
    },
  });
}
