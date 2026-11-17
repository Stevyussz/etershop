/**
 * Transactional email via Resend's HTTP API (no SDK needed).
 * Env: RESEND_API_KEY, EMAIL_FROM (e.g. "EterShop <halo@domainmu.com>", the domain must be verified in Resend).
 * Without them every send is a silent no-op, so the shop keeps working.
 */
export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export function isValidEmail(v: string) {
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(v);
}

export async function sendEmail(to: string, subject: string, html: string, text: string) {
  if (!emailEnabled() || !isValidEmail(to)) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("[email] Resend error", res.status, (await res.text()).slice(0, 200));
    return res.ok;
  } catch (e) {
    console.error("[email] send failed", e);
    return false;
  }
}
