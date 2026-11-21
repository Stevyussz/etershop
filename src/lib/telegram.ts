/**
 * @file src/lib/telegram.ts
 * @description Admin Command Center & notification client via Telegram Bot API.
 * Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID. Without them, calls skip silently.
 */

import { appBaseUrl } from "@/lib/site";
import { formatRupiah } from "@/lib/utils";

export interface TelegramInlineButton {
  text: string;
  url?: string;
  callback_data?: string;
}

export type TelegramInlineKeyboard = TelegramInlineButton[][];

export const TELEGRAM_COMMANDS = [
  { command: "menu", description: "Buka menu Command Center admin" },
  { command: "today", description: "Ringkasan omzet, laba & saldo hari ini" },
  { command: "orders", description: "Daftar antrean pesanan toko aktif" },
  { command: "tickets", description: "Daftar antrean tiket bantuan aktif" },
  { command: "cek", description: "Cek detail pesanan (/cek KODE)" },
  { command: "harga", description: "Set harga konsultasi (/harga ETR-XXX 50000)" },
  { command: "status", description: "Ubah status toko (/status ETR-XXX DIPROSES)" },
  { command: "lunas", description: "Catat pelunasan manual (/lunas ETR-XXX)" },
  { command: "balas", description: "Kirim balasan chat (/balas ETR-XXX pesan)" },
  { command: "saldo", description: "Cek saldo Digiflazz & status Smart Lock" },
  { command: "lock", description: "On/Off Smart Balance Lock (/lock on|off)" },
  { command: "rescue", description: "Cek & selamatkan top-up stuck" },
  { command: "help", description: "Panduan perintah bot" },
];

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function telegramApi<T = unknown>(
  method: string,
  body: Record<string, unknown>
): Promise<{ ok: boolean; result?: T; description?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, description: "TELEGRAM_BOT_TOKEN belum diset." };

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      result?: T;
      description?: string;
    };
    return {
      ok: Boolean(data.ok),
      result: data.result,
      description: data.description,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.warn(`[Telegram] ${method} failed:`, msg);
    return { ok: false, description: msg };
  }
}

export async function sendTelegramMessage(
  chatId: string | number,
  text: string,
  opts?: { keyboard?: TelegramInlineKeyboard; replyTo?: number }
) {
  return telegramApi("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(opts?.replyTo ? { reply_to_message_id: opts.replyTo } : {}),
    ...(opts?.keyboard ? { reply_markup: { inline_keyboard: opts.keyboard } } : {}),
  });
}

export async function editTelegramMessage(
  chatId: string | number,
  messageId: number,
  text: string,
  keyboard?: TelegramInlineKeyboard
) {
  const res = await telegramApi("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
  if (!res.ok && res.description && !res.description.includes("message is not modified")) {
    console.warn("[Telegram] editMessageText:", res.description);
  }
  return res;
}

export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string,
  showAlert = false
) {
  return telegramApi("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text: text.slice(0, 180) } : {}),
    ...(showAlert ? { show_alert: true } : {}),
  });
}

export async function downloadTelegramFile(
  fileId: string,
  maxBytes = 4 * 1024 * 1024
): Promise<{ buffer: Buffer; filePath: string } | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !fileId) return null;

  const info = await telegramApi<{ file_path?: string; file_size?: number }>("getFile", {
    file_id: fileId,
  });
  const filePath = info.result?.file_path;
  if (!info.ok || !filePath) return null;
  if (info.result?.file_size && info.result.file_size > maxBytes) return null;

  try {
    const res = await fetch(`https://api.telegram.org/file/bot${token}/${filePath}`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0 || buf.length > maxBytes) return null;
    return { buffer: buf, filePath };
  } catch (e) {
    console.warn("[Telegram] downloadFile failed:", e);
    return null;
  }
}

export async function registerTelegramCommands() {
  return telegramApi("setMyCommands", { commands: TELEGRAM_COMMANDS });
}

type NotifyOptions =
  | { text: string; url: string }
  | { keyboard?: TelegramInlineKeyboard; link?: { text: string; url: string } };

/** Sends an HTML-formatted message to the admin chat. Never throws. */
export async function notifyAdmin(
  lines: (string | null | undefined | false)[],
  options?: NotifyOptions
) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  const text = lines.filter(Boolean).join("\n");
  if (!text) return;

  let keyboard: TelegramInlineKeyboard | undefined;
  if (options) {
    if ("text" in options && "url" in options) {
      keyboard = [[{ text: options.text, url: options.url }]];
    } else if ("keyboard" in options || "link" in options) {
      keyboard =
        options.keyboard ??
        (options.link ? [[{ text: options.link.text, url: options.link.url }]] : undefined);
    }
  }

  await sendTelegramMessage(chatId, text, { keyboard });
}

/** Sends a throttled alert (max 1x per 6h) when Digiflazz deposit drops below threshold. */
export async function maybeNotifyLowBalance(balance: number | null | undefined) {
  if (balance == null || !Number.isFinite(balance)) return;
  const rawThresh = Number(process.env.TELEGRAM_LOW_BALANCE_THRESHOLD);
  const threshold = Number.isFinite(rawThresh) && rawThresh > 0 ? rawThresh : 200_000;
  if (balance >= threshold) return;

  const g = globalThis as typeof globalThis & { __etershopLowBalAlertAt?: number };
  const now = Date.now();
  if (g.__etershopLowBalAlertAt && now - g.__etershopLowBalAlertAt < 6 * 3600_000) return;
  g.__etershopLowBalAlertAt = now;

  await notifyAdmin(
    [
      "⚠️ <b>Saldo Digiflazz Menipis</b>",
      `Saldo saat ini: <b>${formatRupiah(balance)}</b>`,
      `Batas peringatan: ${formatRupiah(threshold)}`,
      "<i>Paket dengan modal di atas saldo akan otomatis dikunci jika Smart Lock aktif.</i>",
    ],
    {
      keyboard: [
        [
          { text: "💰 Cek Saldo & Lock", callback_data: "saldo" },
          { text: "🌐 Buka Web Admin", url: `${appBaseUrl()}/admin` },
        ],
      ],
    }
  );
}

/** High-priority alert when a paid top-up fails at Digiflazz or gets stuck. */
export async function notifyTopupFailureAlert(info: {
  orderId: string;
  productName: string;
  gameId: string;
  zoneId?: string | null;
  price: number;
  note: string;
  refundInfo?: string | null;
}) {
  const target = info.zoneId ? `${info.gameId} (${info.zoneId})` : info.gameId;
  await notifyAdmin(
    [
      `🚨 <b>Top-Up Gagal</b> · <code>${escapeHtml(info.orderId)}</code>`,
      `${escapeHtml(info.productName)} · ${formatRupiah(info.price)}`,
      `Tujuan: <code>${escapeHtml(target)}</code>`,
      `Catatan: ${escapeHtml(info.note.slice(0, 300))}`,
      info.refundInfo ? `Refund: ${escapeHtml(info.refundInfo)}` : null,
    ],
    {
      keyboard: [
        [
          { text: "🔍 Detail & Cek", callback_data: `topup:${info.orderId}` },
          { text: "🌐 Log Top-Up", url: `${appBaseUrl()}/admin/transactions` },
        ],
      ],
    }
  );
}
