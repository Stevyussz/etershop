/**
 * @file src/lib/tickets.ts
 * @description Server-side ticket creation, two-way chat, Telegram alerts, and email sync.
 */
import crypto from "crypto";
import prisma from "@/lib/prisma";
import { appBaseUrl } from "@/lib/site";
import { notifyAdmin, escapeHtml } from "@/lib/telegram";
import { cleanBody } from "@/lib/shopChat";
import { emailTicketAdminReplied } from "@/lib/ticketEmails";
import { TICKET_TYPE_INFO, type TicketType } from "@/lib/ticketStatus";

export const TICKET_CODE_RE = /TKT-[A-Z0-9]{6}/;
export const MAX_TICKET_BODY = 2000;

export function newTicketCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  return "TKT-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export const newTicketToken = () => crypto.randomBytes(16).toString("hex");
export const ticketLink = (code: string, token: string) =>
  `${appBaseUrl()}/tiket/${code}?t=${token}`;

export interface TicketChatMessage {
  id: string;
  sender: "BUYER" | "ADMIN";
  body: string;
  createdAt: string;
  viaTelegram: boolean;
  file?: { id: string; name: string; mime: string; size: number } | null;
}

type TicketMsgRow = {
  id: string;
  sender: string;
  body: string;
  createdAt: Date;
  viaTelegram: boolean;
  fileId?: string | null;
  fileName?: string | null;
  fileMime?: string | null;
  fileSize?: number | null;
};

const toClientMsg = (m: TicketMsgRow): TicketChatMessage => ({
  id: m.id,
  sender: m.sender === "ADMIN" ? "ADMIN" : "BUYER",
  body: m.body,
  createdAt: m.createdAt.toISOString(),
  viaTelegram: m.viaTelegram,
  file: m.fileId
    ? {
        id: m.fileId,
        name: m.fileName ?? "file",
        mime: m.fileMime ?? "application/octet-stream",
        size: m.fileSize ?? 0,
      }
    : null,
});

type TicketFileMeta = { id: string; name: string; mime: string; size: number };
const fileData = (f?: TicketFileMeta) =>
  f ? { fileId: f.id, fileName: f.name, fileMime: f.mime, fileSize: f.size } : {};

export function cleanTicketBody(raw: unknown, max = 1000) {
  return cleanBody(raw).slice(0, max);
}

export async function listTicketMessages(
  ticketId: string,
  markReadFor: "USER" | "ADMIN"
): Promise<TicketChatMessage[]> {
  const rows = await prisma.ticketMessage.findMany({
    where: { ticketId },
    orderBy: { createdAt: "asc" },
    take: 300,
  });

  if (markReadFor === "USER") {
    await prisma.ticketMessage.updateMany({
      where: { ticketId, sender: "ADMIN", readByUser: false },
      data: { readByUser: true },
    });
  } else {
    await prisma.ticketMessage.updateMany({
      where: { ticketId, sender: "USER", readByAdmin: false },
      data: { readByAdmin: true },
    });
  }

  return rows.map(toClientMsg);
}

export async function postUserTicketMessage(
  ticket: {
    id: string;
    code: string;
    reporterName: string;
    type: string;
    subject: string;
    orderCode?: string | null;
    status: string;
  },
  body: string,
  file?: TicketFileMeta
): Promise<TicketChatMessage> {
  const msg = await prisma.ticketMessage.create({
    data: {
      ticketId: ticket.id,
      sender: "USER",
      body,
      readByUser: true,
      ...fileData(file),
    },
  });

  if (ticket.status === "MENUNGGU_USER" || ticket.status === "SELESAI") {
    await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { status: "DITANGANI", resolvedAt: null },
    });
  } else {
    await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { updatedAt: new Date() },
    });
  }

  const typeLabel = TICKET_TYPE_INFO[ticket.type as TicketType]?.short ?? ticket.type;
  await notifyAdmin(
    [
      `🎫 <b>Balasan Tiket</b> ${escapeHtml(ticket.code)} (${escapeHtml(typeLabel)})`,
      `Dari: <b>${escapeHtml(ticket.reporterName)}</b>${ticket.orderCode ? ` · Order <code>${escapeHtml(ticket.orderCode)}</code>` : ""}`,
      `Subjek: ${escapeHtml(ticket.subject)}`,
      file ? `📎 <b>${escapeHtml(file.name)}</b> (${Math.max(1, Math.round(file.size / 1024))} KB)` : null,
      body ? escapeHtml(body) : null,
      "",
      "<i>Reply pesan ini (teks/foto/file) untuk membalas langsung ke halaman tiket.</i>",
    ],
    {
      keyboard: [
        [
          { text: "🎫 Detail & Aksi", callback_data: `tkt:${ticket.code}` },
          { text: "🌐 Buka di Admin", url: `${appBaseUrl()}/admin/tickets?t=${ticket.code}` },
        ],
      ],
    }
  );

  return toClientMsg(msg);
}

export async function postAdminTicketMessage(
  ticketId: string,
  body: string,
  viaTelegram = false,
  file?: TicketFileMeta
): Promise<TicketChatMessage> {
  const msg = await prisma.ticketMessage.create({
    data: {
      ticketId,
      sender: "ADMIN",
      body,
      viaTelegram,
      readByAdmin: true,
      ...fileData(file),
    },
  });

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (ticket) {
    const nextStatus =
      ticket.status === "TERBUKA" || ticket.status === "DITANGANI" ? "MENUNGGU_USER" : ticket.status;
    const shouldEmail =
      Boolean(ticket.email) &&
      (!ticket.lastReplyEmailAt || Date.now() - ticket.lastReplyEmailAt.getTime() > 10 * 60_000);

    await prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        status: nextStatus,
        ...(shouldEmail ? { lastReplyEmailAt: new Date() } : {}),
      },
    });

    if (shouldEmail) {
      await emailTicketAdminReplied(ticket, body || (file ? `Admin mengirim file: ${file.name}` : ""));
    }
  }

  return toClientMsg(msg);
}
