/** POST multipart { t, file, caption? }: buyer sends a file in the order chat. */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { postBuyerMessage, cleanBody } from "@/lib/shopChat";
import { storeFile, FileError } from "@/lib/shopFiles";
import { createRateLimiter } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
const fileLimiter = createRateLimiter({ windowMs: 5 * 60 * 1000, max: 8 });

export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const form = await req.formData().catch(() => null);
    if (!form) return NextResponse.json({ error: "Upload gagal dibaca. Coba lagi." }, { status: 400 });
    const order = await prisma.shopOrder.findUnique({ where: { code } });
    const t = String(form.get("t") ?? "");
    if (!order || !t || !timingSafeEqual(t, order.accessToken)) return NextResponse.json({ error: "Link pesanan tidak valid." }, { status: 404 });
    if (order.status === "DIBATALKAN") return NextResponse.json({ error: "Pesanan ini sudah dibatalkan." }, { status: 400 });

    if (fileLimiter.isLimited(order.id)) {
      return NextResponse.json({ error: "Terlalu banyak file. Tunggu sebentar ya." }, { status: 429 });
    }

    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Pilih file dulu." }, { status: 400 });
    const meta = await storeFile(order.id, file, "BUYER");
    fileLimiter.record(order.id);
    const message = await postBuyerMessage(order, cleanBody(form.get("caption")), meta);
    return NextResponse.json({ message });
  } catch (e) {
    if (e instanceof FileError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[ShopChat] file upload failed:", e);
    return NextResponse.json({ error: "File gagal terkirim. Coba lagi." }, { status: 500 });
  }
}
