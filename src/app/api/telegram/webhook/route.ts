/**
 * Telegram Bot Webhook — Full Admin Command Center.
 *
 * Security:
 * - Verifies X-Telegram-Bot-Api-Secret-Token header against telegramWebhookSecret().
 * - Ignores every message and callback_query outside TELEGRAM_CHAT_ID.
 */
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { ORDER_CODE_RE, cleanBody, postAdminMessage, telegramWebhookSecret } from "@/lib/shopChat";
import { FileError, storeFileBuffer } from "@/lib/shopFiles";
import { TICKET_CODE_RE, postAdminTicketMessage } from "@/lib/tickets";
import { storeTicketFileBuffer } from "@/lib/ticketFiles";
import { MAX_FILE_BYTES } from "@/lib/fileTypes";
import {
  answerCallbackQuery,
  downloadTelegramFile,
  editTelegramMessage,
  escapeHtml,
  sendTelegramMessage,
} from "@/lib/telegram";
import {
  buildBalanceAndLockMessage,
  buildDailySummaryMessage,
  buildMainMenuMessage,
  buildOrderDetailMessage,
  buildOrderQueueMessage,
  buildTicketDetailMessage,
  buildTicketQueueMessage,
  rescueStuckTopups,
  resolveStatusAlias,
  resolveTicketStatusAlias,
  tgCheckTopupStatus,
  tgRecordFullSettlement,
  tgSetOrderPrice,
  tgToggleBalanceLock,
  tgUpdateOrderStatus,
  tgUpdateTicketStatus,
  type OrderQueueFilter,
  type TicketQueueFilter,
} from "@/lib/telegramAdminOps";

interface TelegramPhotoSize {
  file_id: string;
  file_size?: number;
}

interface TelegramDocument {
  file_id: string;
  file_name?: string;
  file_size?: number;
}

interface TelegramMessage {
  message_id: number;
  chat?: { id?: string | number };
  text?: string;
  caption?: string;
  photo?: TelegramPhotoSize[];
  document?: TelegramDocument;
  reply_to_message?: { text?: string; caption?: string };
}

interface TelegramCallbackQuery {
  id: string;
  data?: string;
  message?: { message_id: number; chat?: { id?: string | number } };
}

interface TelegramUpdate {
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

async function handleCallbackQuery(cb: TelegramCallbackQuery, allowedChat: string) {
  const chatId = cb.message?.chat?.id;
  const messageId = cb.message?.message_id;
  if (!chatId || !messageId || String(chatId) !== allowedChat) {
    await answerCallbackQuery(cb.id);
    return;
  }

  const data = cb.data || "";

  if (data === "menu") {
    const view = buildMainMenuMessage();
    await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    await answerCallbackQuery(cb.id);
    return;
  }

  if (data === "today") {
    const view = await buildDailySummaryMessage();
    await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    await answerCallbackQuery(cb.id, "Ringkasan diperbarui.");
    return;
  }

  if (data.startsWith("orders:")) {
    const rawFilter = data.slice(7);
    const filter: OrderQueueFilter =
      rawFilter === "unread" || rawFilter === "consult" || rawFilter === "progress"
        ? rawFilter
        : "all";
    const view = await buildOrderQueueMessage(filter);
    await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    await answerCallbackQuery(cb.id);
    return;
  }

  if (data.startsWith("tickets:")) {
    const rawFilter = data.slice(8);
    const filter: TicketQueueFilter =
      rawFilter === "unread" || rawFilter === "keluhan" ? rawFilter : "open";
    const view = await buildTicketQueueMessage(filter);
    await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    await answerCallbackQuery(cb.id);
    return;
  }

  if (data.startsWith("tkt:")) {
    const code = data.slice(4);
    const view = await buildTicketDetailMessage(code);
    await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    await answerCallbackQuery(cb.id);
    return;
  }

  if (data.startsWith("tkst:")) {
    const parts = data.split(":");
    const code = parts[1];
    const st = resolveTicketStatusAlias(parts[2] ?? "");
    if (!code || !st) {
      await answerCallbackQuery(cb.id, "Status tiket tidak dikenal.", true);
      return;
    }
    const res = await tgUpdateTicketStatus(code, st);
    await answerCallbackQuery(cb.id, res.text, !res.ok);
    if (res.ok) {
      const view = await buildTicketDetailMessage(code);
      await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    }
    return;
  }

  if (data.startsWith("ord:")) {
    const code = data.slice(4);
    const view = await buildOrderDetailMessage(code);
    await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    await answerCallbackQuery(cb.id);
    return;
  }

  if (data.startsWith("st:")) {
    const parts = data.split(":");
    const code = parts[1];
    const st = resolveStatusAlias(parts[2] ?? "");
    if (!code || !st) {
      await answerCallbackQuery(cb.id, "Status tidak dikenal.", true);
      return;
    }
    const res = await tgUpdateOrderStatus(code, st);
    await answerCallbackQuery(cb.id, res.text, !res.ok);
    if (res.ok) {
      const view = await buildOrderDetailMessage(code);
      await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    }
    return;
  }

  if (data.startsWith("lunas:")) {
    const code = data.slice(6);
    const res = await tgRecordFullSettlement(code);
    await answerCallbackQuery(cb.id, res.text, !res.ok);
    if (res.ok) {
      const view = await buildOrderDetailMessage(code);
      await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    }
    return;
  }

  if (data.startsWith("topup:")) {
    const orderId = data.slice(6);
    const view = await buildOrderDetailMessage(orderId);
    await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    await answerCallbackQuery(cb.id);
    return;
  }

  if (data.startsWith("topup_chk:")) {
    const orderId = data.slice(10);
    const res = await tgCheckTopupStatus(orderId);
    await answerCallbackQuery(cb.id, res.text, !res.ok);
    const view = await buildOrderDetailMessage(orderId);
    await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    return;
  }

  if (data === "saldo" || data === "saldo_live") {
    const live = data === "saldo_live";
    const view = await buildBalanceAndLockMessage(live);
    await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    await answerCallbackQuery(cb.id, live ? "Saldo live diperbarui." : undefined);
    return;
  }

  if (data === "lock:toggle") {
    const next = await tgToggleBalanceLock();
    await answerCallbackQuery(cb.id, next ? "Smart Balance Lock diaktifkan." : "Smart Balance Lock dimatikan.");
    const view = await buildBalanceAndLockMessage(false);
    await editTelegramMessage(chatId, messageId, view.text, view.keyboard);
    return;
  }

  if (data === "rescue") {
    await answerCallbackQuery(cb.id, "Memeriksa transaksi stuck...");
    const outcome = await rescueStuckTopups();
    const lines = [
      "🚑 <b>Hasil Rescue Top-Up Stuck</b>",
      outcome.total === 0
        ? "Tidak ada transaksi berstatus PAID (&gt;2 menit) yang perlu diselamatkan."
        : `Diperiksa: <b>${outcome.total}</b> · Berubah status: <b>${outcome.rescued}</b>`,
      ...outcome.results.slice(0, 10).map((r) => `• <code>${escapeHtml(r.orderId)}</code>: ${r.from} → <b>${r.to}</b>${r.note ? ` (${escapeHtml(r.note.slice(0, 80))})` : ""}`),
    ];
    await editTelegramMessage(chatId, messageId, lines.join("\n"), [
      [{ text: "📊 Ringkasan", callback_data: "today" }, { text: "🏠 Menu Utama", callback_data: "menu" }],
    ]);
    return;
  }

  await answerCallbackQuery(cb.id);
}

async function handleReplyAttachmentOrText(msg: TelegramMessage, chatId: string | number, code: string) {
  const order = await prisma.shopOrder.findUnique({ where: { code } });
  if (!order) {
    await sendTelegramMessage(chatId, `❌ Pesanan <code>${escapeHtml(code)}</code> tidak ditemukan.`, {
      replyTo: msg.message_id,
    });
    return;
  }

  const text = cleanBody(msg.text ?? msg.caption);
  const largestPhoto = msg.photo?.length ? msg.photo[msg.photo.length - 1] : null;
  const doc = msg.document ?? null;

  if (largestPhoto || doc) {
    const fileId = doc ? doc.file_id : largestPhoto!.file_id;
    const declaredSize = doc ? doc.file_size : largestPhoto!.file_size;
    if (declaredSize && declaredSize > MAX_FILE_BYTES) {
      await sendTelegramMessage(
        chatId,
        "❌ File terlalu besar (maks 4 MB). Untuk file besar, kirim link Google Drive sebagai teks.",
        { replyTo: msg.message_id }
      );
      return;
    }

    const dl = await downloadTelegramFile(fileId, MAX_FILE_BYTES);
    if (!dl) {
      await sendTelegramMessage(chatId, "❌ Gagal mengunduh lampiran dari Telegram.", {
        replyTo: msg.message_id,
      });
      return;
    }

    const rawName = doc?.file_name || `telegram-${Date.now()}${path.extname(dl.filePath) || ".jpg"}`;
    try {
      const meta = await storeFileBuffer(order.id, rawName, dl.buffer, "ADMIN");
      await postAdminMessage(order.id, text, true, meta);
      await sendTelegramMessage(
        chatId,
        `✅ File <b>${escapeHtml(meta.name)}</b> terkirim ke <code>${code}</code> (${escapeHtml(order.customerName)}).`,
        { replyTo: msg.message_id }
      );
    } catch (e) {
      const replyErr = e instanceof FileError ? e.message : "Gagal menyimpan lampiran.";
      await sendTelegramMessage(chatId, `❌ ${escapeHtml(replyErr)}`, { replyTo: msg.message_id });
    }
    return;
  }

  if (!text) {
    await sendTelegramMessage(
      chatId,
      "Balas pakai teks, foto, atau dokumen (maks 4 MB). Untuk file besar kirim link Google Drive.",
      { replyTo: msg.message_id }
    );
    return;
  }

  await postAdminMessage(order.id, text, true);
  await sendTelegramMessage(
    chatId,
    `✅ Balasan terkirim ke <code>${code}</code> (${escapeHtml(order.customerName)}).`,
    { replyTo: msg.message_id }
  );
}

async function handleTicketReplyAttachmentOrText(
  msg: TelegramMessage,
  chatId: string | number,
  code: string
) {
  const ticket = await prisma.supportTicket.findUnique({ where: { code } });
  if (!ticket) {
    await sendTelegramMessage(chatId, `❌ Tiket <code>${escapeHtml(code)}</code> tidak ditemukan.`, {
      replyTo: msg.message_id,
    });
    return;
  }

  const text = cleanBody(msg.text ?? msg.caption);
  const largestPhoto = msg.photo?.length ? msg.photo[msg.photo.length - 1] : null;
  const doc = msg.document ?? null;

  if (largestPhoto || doc) {
    const fileId = doc ? doc.file_id : largestPhoto!.file_id;
    const declaredSize = doc ? doc.file_size : largestPhoto!.file_size;
    if (declaredSize && declaredSize > MAX_FILE_BYTES) {
      await sendTelegramMessage(
        chatId,
        "❌ File terlalu besar (maks 4 MB). Untuk file besar, kirim link Google Drive sebagai teks.",
        { replyTo: msg.message_id }
      );
      return;
    }

    const dl = await downloadTelegramFile(fileId, MAX_FILE_BYTES);
    if (!dl) {
      await sendTelegramMessage(chatId, "❌ Gagal mengunduh lampiran dari Telegram.", {
        replyTo: msg.message_id,
      });
      return;
    }

    const rawName = doc?.file_name || `telegram-${Date.now()}${path.extname(dl.filePath) || ".jpg"}`;
    try {
      const meta = await storeTicketFileBuffer(ticket.id, rawName, dl.buffer, "ADMIN");
      await postAdminTicketMessage(ticket.id, text, true, meta);
      await sendTelegramMessage(
        chatId,
        `✅ File <b>${escapeHtml(meta.name)}</b> terkirim ke tiket <code>${code}</code> (${escapeHtml(ticket.reporterName)}).`,
        { replyTo: msg.message_id }
      );
    } catch (e) {
      const replyErr = e instanceof FileError ? e.message : "Gagal menyimpan lampiran.";
      await sendTelegramMessage(chatId, `❌ ${escapeHtml(replyErr)}`, { replyTo: msg.message_id });
    }
    return;
  }

  if (!text) {
    await sendTelegramMessage(
      chatId,
      "Balas pakai teks, foto, atau dokumen (maks 4 MB). Untuk file besar kirim link Google Drive.",
      { replyTo: msg.message_id }
    );
    return;
  }

  await postAdminTicketMessage(ticket.id, text, true);
  await sendTelegramMessage(
    chatId,
    `✅ Balasan terkirim ke tiket <code>${code}</code> (${escapeHtml(ticket.reporterName)}).`,
    { replyTo: msg.message_id }
  );
}

export async function POST(req: NextRequest) {
  const secret = telegramWebhookSecret();
  const got = req.headers.get("x-telegram-bot-api-secret-token") || "";
  if (!secret || !timingSafeEqual(got, secret)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    const update = (await req.json()) as TelegramUpdate;
    const allowedChat = String(process.env.TELEGRAM_CHAT_ID || "");
    if (!allowedChat) return NextResponse.json({ ok: true });

    if (update.callback_query) {
      await handleCallbackQuery(update.callback_query, allowedChat);
      return NextResponse.json({ ok: true });
    }

    const msg = update.message;
    if (!msg?.chat?.id || String(msg.chat.id) !== allowedChat) {
      return NextResponse.json({ ok: true });
    }

    const chatId = msg.chat.id;
    const rawText = (msg.text || "").trim();
    const repliedText = msg.reply_to_message?.text || msg.reply_to_message?.caption || "";
    const repliedOrderCode = repliedText.match(ORDER_CODE_RE)?.[0];
    const repliedTicketCode = repliedText.match(TICKET_CODE_RE)?.[0];

    // Reply-to-notification takes precedence unless user typed a slash command
    if (repliedTicketCode && !rawText.startsWith("/")) {
      await handleTicketReplyAttachmentOrText(msg, chatId, repliedTicketCode);
      return NextResponse.json({ ok: true });
    }
    if (repliedOrderCode && !rawText.startsWith("/")) {
      await handleReplyAttachmentOrText(msg, chatId, repliedOrderCode);
      return NextResponse.json({ ok: true });
    }

    if (!rawText.startsWith("/")) {
      return NextResponse.json({ ok: true });
    }

    const [cmdToken, ...restParts] = rawText.split(/\s+/);
    const cmd = cmdToken.split("@")[0].toLowerCase();

    if (cmd === "/start" || cmd === "/menu" || cmd === "/help") {
      const view = buildMainMenuMessage();
      await sendTelegramMessage(chatId, view.text, { keyboard: view.keyboard });
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/today" || cmd === "/summary" || cmd === "/rekap") {
      const view = await buildDailySummaryMessage();
      await sendTelegramMessage(chatId, view.text, { keyboard: view.keyboard });
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/orders" || cmd === "/antrean") {
      const arg = (restParts[0] || "").toLowerCase();
      const filter: OrderQueueFilter =
        arg === "unread" || arg === "consult" || arg === "progress" ? arg : "all";
      const view = await buildOrderQueueMessage(filter);
      await sendTelegramMessage(chatId, view.text, { keyboard: view.keyboard });
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/tickets" || cmd === "/tiket") {
      const arg = (restParts[0] || "").toLowerCase();
      const filter: TicketQueueFilter =
        arg === "unread" || arg === "keluhan" ? arg : "open";
      const view = await buildTicketQueueMessage(filter);
      await sendTelegramMessage(chatId, view.text, { keyboard: view.keyboard });
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/cek" || cmd === "/order") {
      const code = restParts[0];
      if (!code) {
        await sendTelegramMessage(
          chatId,
          "Format: <code>/cek ETR-XXXXXX</code>, <code>/cek TRX-...</code>, atau <code>/cek TKT-XXXXXX</code>"
        );
        return NextResponse.json({ ok: true });
      }
      const view = await buildOrderDetailMessage(code);
      await sendTelegramMessage(chatId, view.text, { keyboard: view.keyboard });
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/harga") {
      const [code, amountRaw, ...noteParts] = restParts;
      const amount = Number(amountRaw);
      if (!code || !Number.isFinite(amount)) {
        await sendTelegramMessage(chatId, "Format: <code>/harga ETR-XXXXXX 50000 catatan opsional</code>");
        return NextResponse.json({ ok: true });
      }
      const res = await tgSetOrderPrice(code, amount, noteParts.join(" "));
      if (!res.ok) {
        await sendTelegramMessage(chatId, `❌ ${escapeHtml(res.text)}`);
        return NextResponse.json({ ok: true });
      }
      const view = await buildOrderDetailMessage(code);
      await sendTelegramMessage(chatId, `${escapeHtml(res.text)}\n\n${view.text}`, { keyboard: view.keyboard });
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/status") {
      const [codeRaw, statusRaw] = restParts;
      const codeUpper = (codeRaw || "").toUpperCase();
      if (TICKET_CODE_RE.test(codeUpper)) {
        const resolvedTkt = statusRaw ? resolveTicketStatusAlias(statusRaw) : null;
        if (!resolvedTkt) {
          await sendTelegramMessage(
            chatId,
            "Format: <code>/status TKT-XXXXXX DITANGANI</code>\nStatus tiket: TERBUKA, DITANGANI, MENUNGGU_USER, SELESAI, DITUTUP"
          );
          return NextResponse.json({ ok: true });
        }
        const res = await tgUpdateTicketStatus(codeUpper, resolvedTkt);
        if (!res.ok) {
          await sendTelegramMessage(chatId, `❌ ${escapeHtml(res.text)}`);
          return NextResponse.json({ ok: true });
        }
        const view = await buildTicketDetailMessage(codeUpper);
        await sendTelegramMessage(chatId, `${escapeHtml(res.text)}\n\n${view.text}`, { keyboard: view.keyboard });
        return NextResponse.json({ ok: true });
      }

      const resolved = statusRaw ? resolveStatusAlias(statusRaw) : null;
      if (!codeRaw || !resolved) {
        await sendTelegramMessage(
          chatId,
          "Format: <code>/status ETR-XXXXXX DIPROSES</code> atau <code>/status TKT-XXXXXX SELESAI</code>"
        );
        return NextResponse.json({ ok: true });
      }
      const res = await tgUpdateOrderStatus(codeRaw, resolved);
      if (!res.ok) {
        await sendTelegramMessage(chatId, `❌ ${escapeHtml(res.text)}`);
        return NextResponse.json({ ok: true });
      }
      const view = await buildOrderDetailMessage(codeRaw);
      await sendTelegramMessage(chatId, `${escapeHtml(res.text)}\n\n${view.text}`, { keyboard: view.keyboard });
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/lunas") {
      const code = restParts[0];
      if (!code) {
        await sendTelegramMessage(chatId, "Format: <code>/lunas ETR-XXXXXX</code>");
        return NextResponse.json({ ok: true });
      }
      const res = await tgRecordFullSettlement(code);
      if (!res.ok) {
        await sendTelegramMessage(chatId, `❌ ${escapeHtml(res.text)}`);
        return NextResponse.json({ ok: true });
      }
      const view = await buildOrderDetailMessage(code);
      await sendTelegramMessage(chatId, `${escapeHtml(res.text)}\n\n${view.text}`, { keyboard: view.keyboard });
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/balas") {
      const code = (restParts[0] || "").toUpperCase();
      const bodyText = cleanBody(restParts.slice(1).join(" "));
      if (TICKET_CODE_RE.test(code) && bodyText) {
        const ticket = await prisma.supportTicket.findUnique({ where: { code } });
        if (!ticket) {
          await sendTelegramMessage(chatId, `❌ Tiket <code>${escapeHtml(code)}</code> tidak ditemukan.`);
          return NextResponse.json({ ok: true });
        }
        await postAdminTicketMessage(ticket.id, bodyText, true);
        await sendTelegramMessage(chatId, `✅ Balasan terkirim ke tiket <code>${code}</code> (${escapeHtml(ticket.reporterName)}).`);
        return NextResponse.json({ ok: true });
      }
      if (!ORDER_CODE_RE.test(code) || !bodyText) {
        await sendTelegramMessage(chatId, "Format: <code>/balas ETR-XXXXXX pesan</code> atau <code>/balas TKT-XXXXXX pesan</code>");
        return NextResponse.json({ ok: true });
      }
      const order = await prisma.shopOrder.findUnique({ where: { code } });
      if (!order) {
        await sendTelegramMessage(chatId, `❌ Pesanan <code>${escapeHtml(code)}</code> tidak ditemukan.`);
        return NextResponse.json({ ok: true });
      }
      await postAdminMessage(order.id, bodyText, true);
      await sendTelegramMessage(chatId, `✅ Balasan terkirim ke <code>${code}</code> (${escapeHtml(order.customerName)}).`);
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/saldo") {
      const view = await buildBalanceAndLockMessage(true);
      await sendTelegramMessage(chatId, view.text, { keyboard: view.keyboard });
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/lock") {
      const arg = (restParts[0] || "").toLowerCase();
      const target = arg === "on" ? true : arg === "off" ? false : undefined;
      await tgToggleBalanceLock(target);
      const view = await buildBalanceAndLockMessage(false);
      await sendTelegramMessage(chatId, view.text, { keyboard: view.keyboard });
      return NextResponse.json({ ok: true });
    }

    if (cmd === "/rescue" || cmd === "/stuck") {
      const outcome = await rescueStuckTopups();
      const lines = [
        "🚑 <b>Hasil Rescue Top-Up Stuck</b>",
        outcome.total === 0
          ? "Tidak ada transaksi berstatus PAID (&gt;2 menit) yang perlu diselamatkan."
          : `Diperiksa: <b>${outcome.total}</b> · Berubah status: <b>${outcome.rescued}</b>`,
        ...outcome.results.slice(0, 10).map((r) => `• <code>${escapeHtml(r.orderId)}</code>: ${r.from} → <b>${r.to}</b>${r.note ? ` (${escapeHtml(r.note.slice(0, 80))})` : ""}`),
      ];
      await sendTelegramMessage(chatId, lines.join("\n"));
      return NextResponse.json({ ok: true });
    }

    await sendTelegramMessage(chatId, "Perintah tidak dikenali. Ketik <code>/menu</code> untuk melihat daftar perintah.");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[TelegramWebhook]", e);
    return NextResponse.json({ ok: true });
  }
}
