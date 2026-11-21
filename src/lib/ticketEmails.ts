/**
 * Transactional emails for support tickets via Resend. Pixel-styled & fire-and-forget safe.
 */
import { sendEmail } from "@/lib/email";
import { appBaseUrl } from "@/lib/site";
import { TICKET_TYPE_INFO, type TicketType } from "@/lib/ticketStatus";

type TicketLike = {
  code: string;
  accessToken: string;
  reporterName: string;
  email?: string | null;
  type: string;
  subject: string;
  orderCode?: string | null;
};

const base = () => appBaseUrl();
const link = (t: TicketLike) => `${base()}/tiket/${t.code}?t=${t.accessToken}`;
const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

function ticketLayout(t: TicketLike, heading: string, intro: string, cta: string, extra = "") {
  const typeLabel = TICKET_TYPE_INFO[t.type as TicketType]?.short ?? t.type;
  const html = `<!doctype html><html><body style="margin:0;background:#F2EAD3;font-family:Arial,Helvetica,sans-serif;color:#2E2216">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2EAD3;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFBF0;border:3px solid #2E2216;box-shadow:6px 6px 0 #2E2216">
<tr><td style="background:#2D6914;padding:14px 22px;border-bottom:3px solid #2E2216;font-size:22px;font-weight:bold;letter-spacing:1px;color:#FFFBF0">Eter<span style="color:#F2B318">Shop</span></td></tr>
<tr><td style="padding:24px 22px">
<p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:2px;color:#8A5A00;text-transform:uppercase">Tiket ${esc(t.code)} · ${esc(typeLabel)}</p>
<h1 style="margin:0 0 12px;font-size:24px;line-height:1.25">${heading}</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#5E4A33">Hai ${esc(t.reporterName)}, ${intro}</p>
${extra}
<div style="margin:0 0 18px;padding:12px 14px;background:#F7EFDC;border:2px dashed #C9B48A;font-size:14px">
<strong>Subjek:</strong> ${esc(t.subject)}${t.orderCode ? `<br><strong>Tautan Order:</strong> ${esc(t.orderCode)}` : ""}
</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 18px"><tr><td style="background:#F2B318;border:3px solid #2E2216;box-shadow:4px 4px 0 #2E2216">
<a href="${link(t)}" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:bold;color:#2E2216;text-decoration:none">${cta} &rarr;</a></td></tr></table>
<p style="margin:0;font-size:12px;line-height:1.6;color:#7A644A">Simpan link tiket ini untuk memantau status penanganan dan membalas chat admin.</p>
</td></tr>
<tr><td style="padding:12px 22px;border-top:3px solid #2E2216;background:#4E3420;font-size:12px;color:#E8D9B5">EterShop · Pos Bantuan · <a href="${base()}" style="color:#F2B318">${base().replace(/^https?:\/\//, "")}</a></td></tr>
</table></td></tr></table></body></html>`;

  const text = `EterShop - Tiket ${t.code}\n\nHai ${t.reporterName}, ${intro.replace(/<[^>]+>/g, "")}\nSubjek: ${t.subject}\n\n${cta}: ${link(t)}`;
  return { html, text };
}

async function send(t: TicketLike, subject: string, heading: string, intro: string, cta: string, extra?: string) {
  if (!t.email) return;
  const { html, text } = ticketLayout(t, heading, intro, cta, extra);
  await sendEmail(t.email, subject, html, text);
}

export const emailTicketCreated = (t: TicketLike) =>
  send(
    t,
    `Tiket ${t.code} diterima · EterShop`,
    "Tiketmu sudah masuk antrean",
    "laporan atau permintaanmu sudah kami catat. Admin akan segera meninjau dan membalas di halaman tiketmu.",
    "Buka halaman tiket"
  );

export const emailTicketAdminReplied = (t: TicketLike, preview: string) =>
  send(
    t,
    `Balasan admin untuk tiket ${t.code}`,
    "Admin membalas tiketmu",
    "ada balasan terbaru dari tim admin EterShop:",
    "Baca & balas chat",
    `<blockquote style="margin:0 0 16px;padding:12px 14px;background:#F7EFDC;border-left:4px solid #2D6914;font-size:15px;line-height:1.5">${esc(preview.slice(0, 300))}</blockquote>`
  );

export const emailTicketResolved = (t: TicketLike) =>
  send(
    t,
    `Tiket ${t.code} ditandai selesai`,
    "Tiketmu sudah selesai ditangani",
    "tiket ini telah ditandai selesai oleh admin. Kalau masih ada kendala terkait, kamu bisa memberi rating atau mengirim balasan di halaman tiket.",
    "Lihat ringkasan & beri rating"
  );

export async function emailTicketRecovery(to: string, tickets: TicketLike[]) {
  if (!to || tickets.length === 0) return;
  const shown = tickets.slice(0, 5);
  const rowsHtml = shown
    .map(
      (t) =>
        `<li style="margin:0 0 10px"><strong>${esc(t.code)}</strong> — ${esc(t.subject)}<br><a href="${link(t)}" style="color:#2D6914;font-weight:bold">Buka halaman tiket &rarr;</a></li>`
    )
    .join("");
  const html = `<!doctype html><html><body style="margin:0;background:#F2EAD3;font-family:Arial,Helvetica,sans-serif;color:#2E2216">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2EAD3;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFBF0;border:3px solid #2E2216;box-shadow:6px 6px 0 #2E2216">
<tr><td style="background:#2D6914;padding:14px 22px;border-bottom:3px solid #2E2216;font-size:22px;font-weight:bold;letter-spacing:1px;color:#FFFBF0">Eter<span style="color:#F2B318">Shop</span></td></tr>
<tr><td style="padding:24px 22px">
<p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:2px;color:#8A5A00;text-transform:uppercase">Pemulihan Link Tiket</p>
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.25">Daftar tiket bantuan kamu</h1>
<ul style="margin:0 0 18px;padding:14px 14px 6px 30px;background:#F7EFDC;border:2px dashed #C9B48A;font-size:14px">${rowsHtml}</ul>
<p style="margin:0;font-size:12px;line-height:1.6;color:#7A644A">Jangan bagikan link tiket ini kepada orang lain selain admin EterShop.</p>
</td></tr>
<tr><td style="padding:12px 22px;border-top:3px solid #2E2216;background:#4E3420;font-size:12px;color:#E8D9B5">EterShop · <a href="${base()}" style="color:#F2B318">${base().replace(/^https?:\/\//, "")}</a></td></tr>
</table></td></tr></table></body></html>`;

  const textLines = shown.map((t) => `- ${t.code} (${t.subject}): ${link(t)}`).join("\n");
  await sendEmail(
    to,
    "Link tiket bantuan kamu di EterShop",
    html,
    `EterShop - Link tiket bantuan kamu:\n\n${textLines}`
  );
}
