/**
 * Telegram bot webhook: lets the admin reply to buyers straight from Telegram.
 *
 * The admin replies to a "Pesan dari ..." notification (which contains the order code);
 * the reply text is saved as an ADMIN message on that order.
 *
 * Security:
 * - Telegram must send the secret set via setWebhook (X-Telegram-Bot-Api-Secret-Token).
 * - Only messages from TELEGRAM_CHAT_ID are accepted.
 */
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { ORDER_CODE_RE, cleanBody, postAdminMessage, telegramWebhookSecret } from "@/lib/shopChat";

async function reply(chatId: string | number, text: string, replyTo?: number) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, ...(replyTo ? { reply_to_message_id: replyTo } : {}) }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {}
}

export async function POST(req: NextRequest) {
  const secret = telegramWebhookSecret();
  const got = req.headers.get("x-telegram-bot-api-secret-token") || "";
  if (!secret || !timingSafeEqual(got, secret)) return NextResponse.json({ ok: false }, { status: 401 });

  try {
    const update = await req.json();
    const msg = update?.message;
    if (!msg?.chat?.id) return NextResponse.json({ ok: true });

    const allowedChat = String(process.env.TELEGRAM_CHAT_ID || "");
    if (!allowedChat || String(msg.chat.id) !== allowedChat) return NextResponse.json({ ok: true }); // ignore strangers

    const text = cleanBody(msg.text);
    const repliedText: string = msg.reply_to_message?.text || msg.reply_to_message?.caption || "";
    const code = repliedText.match(ORDER_CODE_RE)?.[0];

    if (!code) {
      if (text === "/start" || text === "/help") {
        await reply(msg.chat.id, "Bot EterShop aktif. Reply notifikasi pesan pembeli untuk membalas langsung ke halaman pesanan mereka.");
      }
      return NextResponse.json({ ok: true });
    }
    if (!text) {
      await reply(msg.chat.id, "Balasan teks saja ya. Untuk file, kirim link (Google Drive, dll).", msg.message_id);
      return NextResponse.json({ ok: true });
    }

    const order = await prisma.shopOrder.findUnique({ where: { code } });
    if (!order) {
      await reply(msg.chat.id, `Pesanan ${code} tidak ditemukan.`, msg.message_id);
      return NextResponse.json({ ok: true });
    }
    await postAdminMessage(order.id, text, true);
    await reply(msg.chat.id, `✅ Terkirim ke ${code} (${order.customerName}).`, msg.message_id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[TelegramWebhook]", e);
    return NextResponse.json({ ok: true }); // always 200 so Telegram does not retry forever
  }
}
