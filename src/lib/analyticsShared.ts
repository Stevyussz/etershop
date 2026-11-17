/** Event names and traffic-source rules shared by the browser tracker and the server. */
export const EVENT_TYPES = [
  "pageview", "product_view", "add_to_cart", "buy_now", "checkout_start", "order_created",
  "voucher_apply", "ask_open", "popup_view", "popup_click", "topup_checkout",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const SOURCE_LABEL: Record<string, string> = {
  whatsapp: "WhatsApp", instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook", youtube: "YouTube",
  google: "Google", bing: "Bing", discord: "Discord", telegram: "Telegram", x: "X / Twitter", direct: "Langsung", other: "Lainnya",
};

/** utm_source wins; otherwise the referrer host is mapped to a known source. */
export function detectSource(utm: string | null, referrer: string, ownHost: string): string {
  const u = (utm || "").toLowerCase().trim();
  const map: [RegExp, string][] = [
    [/whatsapp|wa\.me|^wa$/, "whatsapp"], [/instagram|^ig$/, "instagram"], [/tiktok|^tt$/, "tiktok"], [/facebook|fb\.|^fb$|messenger/, "facebook"],
    [/youtube|youtu\.be|^yt$/, "youtube"], [/google\./, "google"], [/bing\./, "bing"], [/discord/, "discord"], [/telegram|t\.me/, "telegram"], [/twitter|t\.co|x\.com|^x$/, "x"],
  ];
  if (u) return map.find(([re]) => re.test(u))?.[1] ?? (u.replace(/[^a-z0-9_-]/g, "").slice(0, 24) || "other");
  if (!referrer) return "direct";
  let host = "";
  try { host = new URL(referrer).hostname.replace(/^www\./, ""); } catch { return "direct"; }
  if (!host || host === ownHost.replace(/^www\./, "")) return "direct";
  return map.find(([re]) => re.test(host))?.[1] ?? "other";
}
