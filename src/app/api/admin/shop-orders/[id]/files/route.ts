/** POST multipart { file, caption? }: admin sends a file to the buyer in the order chat. */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { isAdminRequest } from "@/lib/auth";
import { postAdminMessage, cleanBody } from "@/lib/shopChat";
import { storeFile, FileError } from "@/lib/shopFiles";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Sesi admin berakhir. Silakan login ulang." }, { status: 401 });
  try {
    const { id } = await ctx.params;
    const order = await prisma.shopOrder.findUnique({ where: { id }, select: { id: true } });
    if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Pilih file dulu." }, { status: 400 });
    const meta = await storeFile(order.id, file, "ADMIN");
    const message = await postAdminMessage(order.id, cleanBody(form?.get("caption")), false, meta);
    return NextResponse.json({ message });
  } catch (e) {
    if (e instanceof FileError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[admin chat] file upload failed:", e);
    return NextResponse.json({ error: "File gagal terkirim. Coba lagi." }, { status: 500 });
  }
}
