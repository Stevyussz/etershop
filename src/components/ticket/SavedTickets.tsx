"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import {
  readTicketHistory,
  removeTicketHistory,
  TICKET_HISTORY_EVENT,
  TICKET_HISTORY_KEY,
  type SavedTicket,
} from "@/lib/ticketHistory";
import {
  TICKET_STATUS_INFO,
  TICKET_TYPE_INFO,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticketStatus";

const EMPTY: SavedTicket[] = [];
let cachedRaw: string | null = null;
let cachedList: SavedTicket[] = EMPTY;

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(TICKET_HISTORY_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(TICKET_HISTORY_EVENT, onStoreChange);
  };
}

function getSnapshot(): SavedTicket[] {
  try {
    const raw = localStorage.getItem(TICKET_HISTORY_KEY);
    if (raw === cachedRaw) return cachedList;
    cachedRaw = raw;
    cachedList = readTicketHistory();
    return cachedList;
  } catch {
    return EMPTY;
  }
}

const getServerSnapshot = () => EMPTY;

/** Support tickets created or opened on this browser (private links stored in localStorage). */
export function SavedTickets({ title = "Tiket bantuan di perangkat ini" }: { title?: string }) {
  const list = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (list.length === 0) return null;

  return (
    <section className="px-panel mt-8 p-5" aria-labelledby="saved-tickets">
      <h2 id="saved-tickets" className="flex items-center gap-2 font-pixel text-xl">
        <PixelIcon name="chat" size={16} /> {title}
      </h2>
      <p className="mt-1 text-sm text-ink-2">
        Tiket bantuan, keluhan, dan saran yang pernah kamu buka dari browser ini.
      </p>
      <ul className="mt-4 space-y-3">
        {list.map((t) => {
          const st = TICKET_STATUS_INFO[t.status as TicketStatus];
          const tp = TICKET_TYPE_INFO[t.type as TicketType];
          return (
            <li key={t.code} className="flex items-center gap-3">
              <Link
                href={`/tiket/${t.code}?t=${t.token}`}
                className="px-slot flex min-h-14 flex-1 items-center justify-between gap-3 px-3 py-2 text-left"
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs font-bold">{t.code}</span>
                    {tp && <span className={`px-chip text-[10px] font-bold ${tp.tone}`}>{tp.short}</span>}
                  </span>
                  <span className="mt-0.5 block truncate text-sm font-bold">{t.subject}</span>
                </span>
                {st && (
                  <span className={`px-chip shrink-0 text-[11px] font-bold ${st.tone}`}>{st.label}</span>
                )}
              </Link>
              <button
                type="button"
                aria-label={`Hapus ${t.code} dari perangkat ini`}
                onClick={() => removeTicketHistory(t.code)}
                className="grid h-11 w-11 shrink-0 place-items-center text-ink-2 hover:text-redstone"
              >
                <PixelIcon name="trash" size={14} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
