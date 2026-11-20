/**
 * @file src/lib/shopChat.ts
 * @description Per-order chat between buyer and admin, with Telegram notifications and replies.
 */
import crypto from "crypto";
import prisma from "@/lib/prisma";
import { notifyAdmin, escapeHtml } from "@/lib/telegram";
import { appUrl } from "@/lib/shopOrders";
import { emailAdminReplied } from "@/lib/shopEmails";

export const MAX_MESSAGE_LENGTH = 1000;
export const ORDER_CODE_RE = /ETR-[A-Z0-9]{6}/;

export interface ChatMessage {
  id: string;
  sender: "BUYER" | "ADMIN";
  body: string;
  createdAt: string;
  viaTelegram: boolean;
  file?: { id: string; name: string; mime: string; size: number } | null;
}

type Row = { id: string; sender: string; body: string; createdAt: Date; viaTelegram: boolean; fileId?: string | null; fileName?: string | null; fileMime?: string | null; fileSize?: number | null };
const toClient = (m: Row): ChatMessage => ({
  id: m.id, sender: m.sender === "ADMIN" ? "ADMIN" : "BUYER", body: m.body, createdAt: m.createdAt.toISOString(), viaTelegram: m.viaTelegram,
  file: m.fileId ? { id: m.fileId, name: m.fileName ?? "file", mime: m.fileMime ?? "application/octet-stream", size: m.fileSize ?? 0 } : null,
});
type FileMeta = { id: string; name: string; mime: string; size: number };
const fileData = (f?: FileMeta) => (f ? { fileId: f.id, fileName: f.name, fileMime: f.mime, fileSize: f.size } : {});

export function cleanBody(raw: unknown) {
  return String(raw ?? "").replace(/\r\n/g, "\n").trim().slice(0, MAX_MESSAGE_LENGTH);
}

export async function listMessages(orderId: string, markReadFor: "BUYER" | "ADMIN") {
  const rows = await prisma.shopMessage.findMany({ where: { orderId }, orderBy: { createdAt: "asc" }, take: 300 });
  // The reader marks the other side's messages as read
  if (markReadFor === "BUYER") {
    await prisma.shopMessage.updateMany({ where: { orderId, sender: "ADMIN", readByBuyer: false }, data: { readByBuyer: true } });
  } else {
    await prisma.shopMessage.updateMany({ where: { orderId, sender: "BUYER", readByAdmin: false }, data: { readByAdmin: true } });
  }
  return rows.map(toClient);
}

export async function postBuyerMessage(order: { id: string; code: string; customerName: string }, body: string, file?: FileMeta) {
  const msg = await prisma.shopMessage.create({ data: { orderId: order.id, sender: "BUYER", body, ...fileData(file) } });
  await notifyAdmin(
    [
      `💬 <b>Pesan dari ${escapeHtml(order.customerName)}</b> · ${order.code}`,
      "",
      file ? `📎 <b>${escapeHtml(file.name)}</b> (${Math.max(1, Math.round(file.size / 1024))} KB), buka di admin untuk melihat` : null,
      body ? escapeHtml(body) : null,
      "",
      "<i>Reply pesan ini untuk membalas langsung ke pembeli.</i>",
    ],
    {
      keyboard: [
        [
          { text: "📋 Detail & Aksi", callback_data: `ord:${order.code}` },
          { text: "🌐 Buka chat di admin", url: `${appUrl()}/admin/shop-orders?o=${order.code}` },
        ],
      ],
    }
  );
  return toClient(msg);
}

export async function postAdminMessage(orderId: string, body: string, viaTelegram = false, file?: FileMeta) {
  const msg = await prisma.shopMessage.create({ data: { orderId, sender: "ADMIN", body, viaTelegram, readByAdmin: true, ...fileData(file) } });
  // Email the buyer, at most once every 10 minutes per order
  const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
  if (order?.email && (!order.lastChatEmailAt || Date.now() - order.lastChatEmailAt.getTime() > 10 * 60 * 1000)) {
    await prisma.shopOrder.update({ where: { id: orderId }, data: { lastChatEmailAt: new Date() } });
    await emailAdminReplied(order, body || (file ? `Admin mengirim file: ${file.name}` : ""));
  }
  return toClient(msg);
}

/** Secret Telegram must send back in X-Telegram-Bot-Api-Secret-Token. */
export function telegramWebhookSecret() {
  const explicit = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (explicit) return explicit;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  return crypto.createHash("sha256").update(`etershop-tg:${token}`).digest("hex").slice(0, 48);
}
