/**
 * Remembers the buyer's shop order / question links in this browser, so they can find them again
 * from the Lacak Pesanan page without keeping the URL themselves.
 */
export const HISTORY_KEY = "etershop-orders";
export const HISTORY_EVENT = "etershop-orders-change";

export interface SavedOrder {
  code: string;
  token: string;
  label: string;
  status: string;
  savedAt: number;
}

export function readOrderHistory(): SavedOrder[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((o) => o && typeof o.code === "string" && typeof o.token === "string").slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function saveOrderHistory(entry: Omit<SavedOrder, "savedAt">) {
  try {
    const rest = readOrderHistory().filter((o) => o.code !== entry.code);
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{ ...entry, savedAt: Date.now() }, ...rest].slice(0, 20)));
    window.dispatchEvent(new Event(HISTORY_EVENT));
  } catch {}
}

export function removeOrderHistory(code: string) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(readOrderHistory().filter((o) => o.code !== code)));
    window.dispatchEvent(new Event(HISTORY_EVENT));
  } catch {}
}
