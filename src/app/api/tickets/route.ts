/**
 * @file src/app/api/tickets/route.ts
 * @description Creates a support/complaint/suggestion ticket (multipart with optional proof file or JSON).
 */

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ALLOWED_FILE_TYPES, MAX_FILE_BYTES, fileExt } from "@/lib/fileTypes";
import { isValidEmail } from "@/lib/email";
import { clientIp, createRateLimiter } from "@/lib/rateLimit";
import { appBaseUrl } from "@/lib/site";
import { escapeHtml, notifyAdmin } from "@/lib/telegram";
import { cleanName } from "@/lib/shopFiles";
import { storeTicketFile } from "@/lib/ticketFiles";
import { emailTicketCreated } from "@/lib/ticketEmails";
import {
  cleanTicketBody,
  newTicketCode,
  newTicketToken,
  ticketLink,
} from "@/lib/tickets";
import {
  defaultPriorityFor,
  TICKET_PRIORITY_INFO,
  TICKET_TYPE_INFO,
  TICKET_TYPES,
  type TicketType,
} from "@/lib/ticketStatus";
import { normalizeWa } from "@/lib/utils";

export const dynamic = "force-dynamic";
const ticketLimiter = createRateLimiter({ windowMs: 10 * 60_000, max: 6 });

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (ticketLimiter.isLimited(ip)) {
    return NextResponse.json(
      { error: "Terlalu banyak pengajuan tiket dalam waktu singkat. Coba beberapa menit lagi." },
      { status: 429 }
    );
  }

  try {
    let rawType = "";
    let rawSubject = "";
    let rawMessage = "";
    let rawOrderCode = "";
    let rawName = "";
    let rawWa = "";
    let rawEmail = "";
    let rawDiscord = "";
    let attachedFile: File | null = null;

    const ct = req.headers.get("content-type") || "";
    if (ct.includes("multipart/form-data")) {
      const form = await req.formData().catch(() => null);
      if (!form) return NextResponse.json({ error: "Data formulir tidak terbaca." }, { status: 400 });
      rawType = String(form.get("type") ?? "");
      rawSubject = String(form.get("subject") ?? "");
      rawMessage = String(form.get("message") ?? "");
      rawOrderCode = String(form.get("orderCode") ?? "");
      rawName = String(form.get("reporterName") ?? "");
      rawWa = String(form.get("whatsapp") ?? "");
      rawEmail = String(form.get("email") ?? "");
      rawDiscord = String(form.get("discord") ?? "");
      const maybeFile = form.get("file");
      if (maybeFile instanceof File && maybeFile.size > 0) attachedFile = maybeFile;
    } else {
      const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
      rawType = String(body.type ?? "");
      rawSubject = String(body.subject ?? "");
      rawMessage = String(body.message ?? "");
      rawOrderCode = String(body.orderCode ?? "");
      rawName = String(body.reporterName ?? "");
      rawWa = String(body.whatsapp ?? "");
      rawEmail = String(body.email ?? "");
      rawDiscord = String(body.discord ?? "");
    }

    const cleanType = rawType.trim().toUpperCase();
    const type: TicketType = TICKET_TYPES.includes(cleanType as TicketType)
      ? (cleanType as TicketType)
      : "BANTUAN";

    const subject = rawSubject.replace(/\s+/g, " ").trim().slice(0, 120);
    if (subject.length < 4) {
      return NextResponse.json({ error: "Subjek tiket terlalu singkat (minimal 4 karakter)." }, { status: 400 });
    }

    const messageBody = cleanTicketBody(rawMessage, 2000);
    if (messageBody.length < 10) {
      return NextResponse.json({ error: "Jelaskan detail kendala atau saranmu minimal 10 karakter." }, { status: 400 });
    }

    const reporterName = rawName.replace(/\s+/g, " ").trim().slice(0, 60);
    if (reporterName.length < 2) {
      return NextResponse.json({ error: "Nama lengkap atau panggilan wajib diisi (minimal 2 huruf)." }, { status: 400 });
    }

    const whatsapp = normalizeWa(rawWa);
    if (whatsapp.length < 9 || whatsapp.length > 16) {
      return NextResponse.json({ error: "Nomor WhatsApp tidak valid (contoh: 081234567890)." }, { status: 400 });
    }

    const emailRaw = rawEmail.trim();
    if (emailRaw && !isValidEmail(emailRaw)) {
      return NextResponse.json({ error: "Format alamat email tidak valid." }, { status: 400 });
    }
    const email = emailRaw || null;
    const discord = rawDiscord.trim().slice(0, 50) || null;
    const orderCode = rawOrderCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 40) || null;

    // Pre-validate optional proof file before creating the ticket document
    if (attachedFile) {
      if (attachedFile.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: "Lampiran terlalu besar (maks 4 MB). Kirim file besar lewat link Google Drive di deskripsi." },
          { status: 400 }
        );
      }
      const ext = fileExt(cleanName(attachedFile.name));
      if (!ALLOWED_FILE_TYPES[ext]) {
        return NextResponse.json(
          { error: "Format lampiran belum didukung. Gunakan gambar (PNG/JPG/WEBP), PDF, atau ZIP." },
          { status: 400 }
        );
      }
    }

    let code = newTicketCode();
    for (let i = 0; i < 4; i++) {
      const exists = await prisma.supportTicket.findUnique({ where: { code }, select: { id: true } });
      if (!exists) break;
      code = newTicketCode();
    }

    const token = newTicketToken();
    const priority = defaultPriorityFor(type, Boolean(orderCode));

    const ticket = await prisma.supportTicket.create({
      data: {
        code,
        accessToken: token,
        type,
        priority,
        status: "TERBUKA",
        subject,
        orderCode,
        reporterName,
        whatsapp,
        email,
        discord,
      },
    });

    ticketLimiter.record(ip);

    let fileMeta: { id: string; name: string; mime: string; size: number } | undefined;
    if (attachedFile) {
      fileMeta = await storeTicketFile(ticket.id, attachedFile, "USER");
    }

    await prisma.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        sender: "USER",
        body: messageBody,
        readByUser: true,
        ...(fileMeta
          ? {
              fileId: fileMeta.id,
              fileName: fileMeta.name,
              fileMime: fileMeta.mime,
              fileSize: fileMeta.size,
            }
          : {}),
      },
    });

    const typeLabel = TICKET_TYPE_INFO[type].short;
    const priorityLabel = TICKET_PRIORITY_INFO[priority].label;
    const typeEmoji = type === "KELUHAN" ? "🛡️" : type === "SARAN" ? "💡" : "🧭";

    await notifyAdmin(
      [
        `${typeEmoji} <b>Tiket Baru (${escapeHtml(typeLabel)})</b> · <code>${escapeHtml(ticket.code)}</code>`,
        `Prioritas: <b>${escapeHtml(priorityLabel)}</b>${ticket.orderCode ? ` · Order: <code>${escapeHtml(ticket.orderCode)}</code>` : ""}`,
        `Pelapor: <b>${escapeHtml(reporterName)}</b> · WA <code>${escapeHtml(whatsapp)}</code>`,
        `Subjek: <b>${escapeHtml(subject)}</b>`,
        fileMeta ? `📎 <b>${escapeHtml(fileMeta.name)}</b>` : null,
        escapeHtml(messageBody.slice(0, 400)),
        "",
        "<i>Reply pesan ini (teks/foto/file) untuk langsung membalas ke halaman tiket.</i>",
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

    await emailTicketCreated(ticket);

    return NextResponse.json({
      code: ticket.code,
      token,
      url: `/tiket/${ticket.code}?t=${token}`,
      publicUrl: ticketLink(ticket.code, token),
    });
  } catch (e) {
    console.error("[TicketsCreate]", e);
    return NextResponse.json({ error: "Gagal mengirim tiket. Coba lagi sebentar." }, { status: 500 });
  }
}
