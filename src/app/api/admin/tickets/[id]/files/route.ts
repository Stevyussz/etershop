/** POST multipart { file, caption? }: admin sends a file attachment inside a support ticket chat. */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { isAdminRequest } from "@/lib/auth";
import { FileError, storeTicketFile } from "@/lib/ticketFiles";
import { cleanTicketBody, postAdminTicketMessage } from "@/lib/tickets";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Sesi admin berakhir. Silakan login ulang." }, { status: 401 });
  }

  try {
    const { id } = await ctx.params;
    if (!/^[a-f0-9]{24}$/.test(id)) {
      return NextResponse.json({ error: "ID tiket tidak valid." }, { status: 400 });
    }
    const ticket = await prisma.supportTicket.findUnique({ where: { id }, select: { id: true } });
    if (!ticket) return NextResponse.json({ error: "Tiket tidak ditemukan." }, { status: 404 });

    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Pilih file dulu." }, { status: 400 });

    const meta = await storeTicketFile(ticket.id, file, "ADMIN");
    const message = await postAdminTicketMessage(
      ticket.id,
      cleanTicketBody(form?.get("caption"), 1000),
      false,
      meta
    );
    return NextResponse.json({ message });
  } catch (e) {
    if (e instanceof FileError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[AdminTicketFileUpload]", e);
    return NextResponse.json({ error: "File gagal terkirim. Coba lagi." }, { status: 500 });
  }
}
