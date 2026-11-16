/**
 * @file src/lib/telegram.ts
 * @description Admin notifications via a Telegram bot.
 * Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID. Without them, notifications are skipped silently.
 */

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Sends an HTML-formatted message. Never throws: a failed notification must not break checkout. */
export async function notifyAdmin(lines: (string | null | undefined | false)[], link?: { text: string; url: string }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  const text = lines.filter(Boolean).join("\n");
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        ...(link ? { reply_markup: { inline_keyboard: [[{ text: link.text, url: link.url }]] } } : {}),
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (e) {
    console.warn("[Telegram] Notification failed:", e);
  }
}

export { escapeHtml };
