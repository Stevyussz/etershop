/** POST { t, rating, note? }: lets the ticket owner rate support satisfaction once resolved/closed. */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { appBaseUrl } from "@/lib/site";
import { escapeHtml, notifyAdmin } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const { t, rating, note } = (await req.json()) as {
      t?: unknown;
      rating?: unknown;
      note?: unknown;
    };

    const ticket = await prisma.supportTicket.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
    if (!ticket || !t || !timingSafeEqual(String(t), ticket.accessToken)) {
      return NextResponse.json({ error: "Link tiket tidak valid." }, { status: 404 });
    }
    if (ticket.status !== "SELESAI" && ticket.status !== "DITUTUP") {
      return NextResponse.json(
        { error: "Rating baru bisa diberikan setelah tiket selesai atau ditutup." },
        { status: 400 }
      );
    }

    const stars = Math.trunc(Number(rating));
    if (!Number.isFinite(stars) || stars < 1 || stars > 5) {
      return NextResponse.json({ error: "Pilih rating 1 sampai 5 bintang." }, { status: 400 });
    }

    const cleanNote = String(note ?? "").trim().slice(0, 500) || null;
    await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        satisfactionRating: stars,
        satisfactionNote: cleanNote,
      },
    });

    if (stars <= 3 || cleanNote) {
      await notifyAdmin(
        [
          `⭐ <b>Rating Tiket ${"★".repeat(stars)}${"☆".repeat(5 - stars)}</b> · <code>${escapeHtml(ticket.code)}</code>`,
          `Subjek: ${escapeHtml(ticket.subject)} (${escapeHtml(ticket.reporterName)})`,
          cleanNote ? `Masukan: "${escapeHtml(cleanNote)}"` : null,
        ],
        {
          keyboard: [
            [
              { text: "🎫 Detail Tiket", callback_data: `tkt:${ticket.code}` },
              { text: "🌐 Admin Tiket", url: `${appBaseUrl()}/admin/tickets?t=${ticket.code}` },
            ],
          ],
        }
      );
    }

    return NextResponse.json({ ok: true, rating: stars, note: cleanNote });
  } catch (e) {
    console.error("[TicketRating]", e);
    return NextResponse.json({ error: "Gagal menyimpan rating." }, { status: 500 });
  }
}
