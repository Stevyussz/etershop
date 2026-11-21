/**
 * Remembers the buyer's submitted support tickets in localStorage so they can reopen them from /lacak or /bantuan.
 */
export const TICKET_HISTORY_KEY = "etershop-tickets";
export const TICKET_HISTORY_EVENT = "etershop-tickets-change";

export interface SavedTicket {
  code: string;
  token: string;
  subject: string;
  type: string;
  status: string;
  savedAt: number;
}

export function readTicketHistory(): SavedTicket[] {
  try {
    const raw = JSON.parse(localStorage.getItem(TICKET_HISTORY_KEY) || "[]");
    return Array.isArray(raw)
      ? raw.filter((t) => t && typeof t.code === "string" && typeof t.token === "string").slice(0, 20)
      : [];
  } catch {
    return [];
  }
}

export function saveTicketHistory(entry: Omit<SavedTicket, "savedAt">) {
  try {
    const rest = readTicketHistory().filter((t) => t.code !== entry.code);
    localStorage.setItem(
      TICKET_HISTORY_KEY,
      JSON.stringify([{ ...entry, savedAt: Date.now() }, ...rest].slice(0, 20))
    );
    window.dispatchEvent(new Event(TICKET_HISTORY_EVENT));
  } catch {}
}

export function removeTicketHistory(code: string) {
  try {
    localStorage.setItem(
      TICKET_HISTORY_KEY,
      JSON.stringify(readTicketHistory().filter((t) => t.code !== code))
    );
    window.dispatchEvent(new Event(TICKET_HISTORY_EVENT));
  } catch {}
}
