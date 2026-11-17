"use client";
/**
 * Browser tracker: anonymous per-tab session id + traffic source captured on the first page.
 * Uses sendBeacon so it never slows navigation. Skips admin pages, bots and Do-Not-Track.
 */
import { detectSource, type EventType } from "@/lib/analyticsShared";

const SID = "eter-sid", SRC = "eter-src";

function ctx() {
  try {
    if (navigator.webdriver || navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return null;
    if (location.pathname.startsWith("/admin") || location.pathname.startsWith("/mockup")) return null;
    let sid = sessionStorage.getItem(SID);
    if (!sid) {
      sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      sessionStorage.setItem(SID, sid);
      const utm = new URLSearchParams(location.search).get("utm_source");
      sessionStorage.setItem(SRC, detectSource(utm, document.referrer, location.hostname));
    }
    return { sid, source: sessionStorage.getItem(SRC) ?? "direct", device: matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop" };
  } catch {
    return null;
  }
}

export function track(type: EventType, data: { productId?: string; popupId?: string; value?: number; path?: string } = {}) {
  const c = ctx();
  if (!c) return;
  const body = JSON.stringify({ type, ...c, path: data.path ?? location.pathname, productId: data.productId, popupId: data.popupId, value: data.value });
  try {
    if (!navigator.sendBeacon?.("/api/t", new Blob([body], { type: "application/json" }))) {
      fetch("/api/t", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  } catch {}
}
