/** POST multipart { t, file, caption? }: user uploads a file in a support ticket chat. */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { createRateLimiter } from "@/lib/rateLimit";
import { FileError, storeTicketFile } from "@/lib/ticketFiles";
import { cleanTicketBody, postUserTicketMessage } from "@/lib/tickets";

export const dynamic = "force-dynamic";
const fileLimiter = createRateLimiter({ windowMs: 5 * 60_000, max: 10 });

export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const form = await req.formData().catch(() => null);
    if (!form) return NextResponse.json({ error: "Upload gagal dibaca. Coba lagi." }, { status: 400 });

    const ticket = await prisma.supportTicket.findUnique({ where: { code: code.trim().toUpperCase() } });
    const t = String(form.get("t") ?? "");
    if (!ticket || !t || !timingSafeEqual(t, ticket.accessToken)) {
      return NextResponse.json({ error: "Link tiket tidak valid." }, { status: 404 });
    }
    if (ticket.status === "DITUTUP") {
      return NextResponse.json(
        { error: "Tiket ini sudah ditutup. Buat tiket baru jika ada kendala lain." },
        { status: 400 }
      );
    }

    if (fileLimiter.isLimited(ticket.id)) {
      return NextResponse.json({ error: "Terlalu banyak file diunggah. Tunggu sebentar ya." }, { status: 429 });
    }

    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Pilih file dulu." }, { status: 400 });

    const meta = await storeTicketFile(ticket.id, file, "USER");
    fileLimiter.record(ticket.id);
    const message = await postUserTicketMessage(ticket, cleanTicketBody(form.get("caption"), 1000), meta);
    return NextResponse.json({ message });
  } catch (e) {
    if (e instanceof FileError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[TicketFilesPOST]", e);
    return NextResponse.json({ error: "File gagal terkirim. Coba lagi." }, { status: 500 });
  }
}
