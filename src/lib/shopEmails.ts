/**
 * Buyer emails for shop orders. Pixel-styled, table-based HTML with inline styles (works in Gmail & phone apps).
 * Every function is fire-and-forget safe: it never throws.
 */
import { sendEmail } from "@/lib/email";
import { appBaseUrl } from "@/lib/site";

type OrderLike = { code: string; accessToken: string; customerName: string; email?: string | null; totalPrice: number; paidAmount: number; itemsJson: string };

const base = () => appBaseUrl();
const link = (o: OrderLike) => `${base()}/pesanan/${o.code}?t=${o.accessToken}`;
const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const items = (o: OrderLike) => {
  try { return JSON.parse(o.itemsJson) as { title: string; variant: string | null; qty: number }[]; } catch { return []; }
};

function layout(o: OrderLike, heading: string, intro: string, cta: string, extra = "") {
  const list = items(o).map((i) => `<li style="margin:0 0 4px">${esc(i.title)}${i.variant ? ` (${esc(i.variant)})` : ""} x${i.qty}</li>`).join("");
  const html = `<!doctype html><html><body style="margin:0;background:#F2EAD3;font-family:Arial,Helvetica,sans-serif;color:#2E2216">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2EAD3;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFBF0;border:3px solid #2E2216;box-shadow:6px 6px 0 #2E2216">
<tr><td style="background:#2D6914;padding:14px 22px;border-bottom:3px solid #2E2216;font-size:22px;font-weight:bold;letter-spacing:1px;color:#FFFBF0">Eter<span style="color:#F2B318">Shop</span></td></tr>
<tr><td style="padding:24px 22px">
<p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:2px;color:#8A5A00;text-transform:uppercase">Pesanan ${esc(o.code)}</p>
<h1 style="margin:0 0 12px;font-size:24px;line-height:1.25">${heading}</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#5E4A33">Hai ${esc(o.customerName)}, ${intro}</p>
${extra}
${list ? `<ul style="margin:0 0 18px;padding:12px 12px 12px 30px;background:#F7EFDC;border:2px dashed #C9B48A;font-size:14px">${list}</ul>` : ""}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 18px"><tr><td style="background:#F2B318;border:3px solid #2E2216;box-shadow:4px 4px 0 #2E2216">
<a href="${link(o)}" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:bold;color:#2E2216;text-decoration:none">${cta} &rarr;</a></td></tr></table>
<p style="margin:0;font-size:12px;line-height:1.6;color:#7A644A">Simpan link pesanan ini. Siapa pun yang punya link bisa melihat pesananmu, jadi jangan dibagikan.</p>
</td></tr>
<tr><td style="padding:12px 22px;border-top:3px solid #2E2216;background:#4E3420;font-size:12px;color:#E8D9B5">EterShop · Toko digital gamer &amp; pelajar · <a href="${base()}" style="color:#F2B318">${base().replace(/^https?:\/\//, "")}</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = `EterShop - Pesanan ${o.code}\n\nHai ${o.customerName}, ${intro.replace(/<[^>]+>/g, "")}\n\n${cta}: ${link(o)}`;
  return { html, text };
}

async function send(o: OrderLike, subject: string, heading: string, intro: string, cta: string, extra?: string) {
  if (!o.email) return;
  const { html, text } = layout(o, heading, intro, cta, extra);
  await sendEmail(o.email, subject, html, text);
}

const box = (label: string, value: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#FFF1C2;border:2px solid #8A5A00"><tr><td style="padding:12px 14px;font-size:14px">${label}<br><strong style="font-size:22px">${value}</strong></td></tr></table>`;

export const emailOrderCreated = (o: OrderLike, consult: boolean) =>
  send(o, `Pesanan ${o.code} diterima`, consult ? "Permintaanmu sudah masuk" : "Pesananmu sudah dibuat",
    consult ? "admin akan meninjau permintaanmu dan menentukan harga. Kamu akan dapat email lagi saat harganya siap." : "pesananmu sudah tercatat. Kalau belum bayar, kamu bisa bayar kapan saja dari halaman pesanan.",
    "Buka halaman pesanan");

export const emailQuestionReceived = (o: OrderLike) =>
  send(o, `Pertanyaanmu sudah masuk (${o.code})`, "Pertanyaanmu sudah kami terima", "admin akan membalas di halaman chat pribadimu. Kamu akan dapat email saat ada balasan.", "Buka chat");

export const emailPriceSet = (o: OrderLike) =>
  send(o, `Harga pesanan ${o.code} sudah siap`, "Harganya sudah ditentukan", "admin sudah menentukan harga untuk pesananmu. Kamu bisa bayar penuh atau DP lewat QRIS.", "Lihat & bayar", box("Total", rp(o.totalPrice)));

export const emailPaymentReceived = (o: OrderLike, amount: number) => {
  const left = Math.max(0, o.totalPrice - o.paidAmount);
  return send(o, `Pembayaran ${o.code} diterima`, "Pembayaran diterima!", left > 0 ? `kami sudah menerima ${rp(amount)}. Sisa pembayaran bisa dilunasi nanti dari halaman pesanan.` : `kami sudah menerima ${rp(amount)} dan pesananmu sudah lunas. Admin sedang mengerjakannya.`,
    "Pantau pesanan", left > 0 ? box("Sisa pembayaran", rp(left)) : box("Status", "Lunas"));
};

export const emailAdminReplied = (o: OrderLike, preview: string) =>
  send(o, `Balasan admin untuk ${o.code}`, "Admin membalas pesanmu", "ada balasan baru dari admin EterShop:", "Buka chat",
    `<blockquote style="margin:0 0 16px;padding:12px 14px;background:#F7EFDC;border-left:4px solid #2D6914;font-size:15px;line-height:1.5">${esc(preview.slice(0, 300))}</blockquote>`);

export const emailOrderCompleted = (o: OrderLike) =>
  send(o, `Pesanan ${o.code} selesai`, "Pesananmu sudah selesai! 🎉", "hasil pesananmu sudah bisa diambil di halaman pesanan. Kalau puas, kasih ulasan ya, itu sangat membantu kami.", "Ambil hasil & beri ulasan");

/** Sends direct order links when a buyer recovers lost codes via WhatsApp + Email. */
export async function emailOrderRecovery(to: string, orders: OrderLike[]) {
  if (!to || orders.length === 0) return;
  const shown = orders.slice(0, 5);
  const rowsHtml = shown
    .map(
      (o) =>
        `<li style="margin:0 0 10px"><strong>${esc(o.code)}</strong> — ${o.totalPrice > 0 ? rp(o.totalPrice) : "Konsultasi"}<br><a href="${link(o)}" style="color:#2D6914;font-weight:bold">Buka halaman pesanan &rarr;</a></li>`
    )
    .join("");
  const html = `<!doctype html><html><body style="margin:0;background:#F2EAD3;font-family:Arial,Helvetica,sans-serif;color:#2E2216">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2EAD3;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFBF0;border:3px solid #2E2216;box-shadow:6px 6px 0 #2E2216">
<tr><td style="background:#2D6914;padding:14px 22px;border-bottom:3px solid #2E2216;font-size:22px;font-weight:bold;letter-spacing:1px;color:#FFFBF0">Eter<span style="color:#F2B318">Shop</span></td></tr>
<tr><td style="padding:24px 22px">
<p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:2px;color:#8A5A00;text-transform:uppercase">Pemulihan Link Pesanan</p>
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.25">Daftar pesanan Toko Minecraft kamu</h1>
<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#5E4A33">Ini link pribadi untuk membuka kembali halaman pesanan dan chat kamu:</p>
<ul style="margin:0 0 18px;padding:14px 14px 6px 30px;background:#F7EFDC;border:2px dashed #C9B48A;font-size:14px">${rowsHtml}</ul>
<p style="margin:0;font-size:12px;line-height:1.6;color:#7A644A">Jangan bagikan link ini kepada orang lain selain admin EterShop.</p>
</td></tr>
<tr><td style="padding:12px 22px;border-top:3px solid #2E2216;background:#4E3420;font-size:12px;color:#E8D9B5">EterShop · <a href="${base()}" style="color:#F2B318">${base().replace(/^https?:\/\//, "")}</a></td></tr>
</table></td></tr></table></body></html>`;

  const textLines = shown.map((o) => `- ${o.code}: ${link(o)}`).join("\n");
  await sendEmail(
    to,
    "Link pesanan Toko Minecraft kamu di EterShop",
    html,
    `EterShop - Link pesanan kamu:\n\n${textLines}`
  );
}

/** Preview helper for the internal mockup route (no email is sent). */
export function previewEmail(kind: string) {
  const o: OrderLike = { code: "ETR-CONTOH", accessToken: "x", customerName: "Raka", email: "contoh@example.com", totalPrice: 150000, paidAmount: 75000, itemsJson: JSON.stringify([{ title: "Jasa Bikin Website Komunitas", variant: "Pro", qty: 1 }]) };
  if (kind === "price") return layout(o, "Harganya sudah ditentukan", "admin sudah menentukan harga untuk pesananmu. Kamu bisa bayar penuh atau DP lewat QRIS.", "Lihat & bayar", box("Total", rp(o.totalPrice))).html;
  if (kind === "reply") return layout(o, "Admin membalas pesanmu", "ada balasan baru dari admin EterShop:", "Buka chat", `<blockquote style="margin:0 0 16px;padding:12px 14px;background:#F7EFDC;border-left:4px solid #2D6914;font-size:15px;line-height:1.5">Desain awalnya sudah jadi, cek di halaman pesanan ya!</blockquote>`).html;
  if (kind === "done") return layout(o, "Pesananmu sudah selesai! 🎉", "hasil pesananmu sudah bisa diambil di halaman pesanan. Kalau puas, kasih ulasan ya, itu sangat membantu kami.", "Ambil hasil & beri ulasan").html;
  return layout(o, "Pembayaran diterima!", `kami sudah menerima ${rp(75000)}. Sisa pembayaran bisa dilunasi nanti dari halaman pesanan.`, "Pantau pesanan", box("Sisa pembayaran", rp(75000))).html;
}
