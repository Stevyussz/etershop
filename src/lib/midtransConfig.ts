/**
 * Midtrans settings read from env, tolerant of common paste mistakes in the Vercel dashboard
 * (surrounding quotes, spaces, trailing newline, "TRUE"/"1").
 */
const clean = (v: string | undefined) => (v ?? "").trim().replace(/^["']+|["']+$/g, "").trim();

export const midtransServerKey = () => clean(process.env.MIDTRANS_SERVER_KEY);
export const midtransIsProduction = () => ["true", "1", "yes", "production"].includes(clean(process.env.MIDTRANS_IS_PRODUCTION).toLowerCase());

/** Safe description of the configured key for admin alerts (never the key itself). */
export function midtransKeyHint() {
  const k = midtransServerKey();
  if (!k) return "MIDTRANS_SERVER_KEY kosong di env.";
  const sandboxKey = k.startsWith("SB-");
  const prod = midtransIsProduction();
  const mismatch = sandboxKey && prod ? " Key Sandbox (SB-...) dipakai di mode Production." : !sandboxKey && !prod ? " Key Production dipakai di mode Sandbox (MIDTRANS_IS_PRODUCTION bukan true)." : "";
  return `Key diawali "${k.slice(0, 11)}…", panjang ${k.length} karakter, mode ${prod ? "Production" : "Sandbox"}.${mismatch}`;
}
