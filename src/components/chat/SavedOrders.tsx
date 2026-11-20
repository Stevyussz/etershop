"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { HISTORY_EVENT, HISTORY_KEY, readOrderHistory, removeOrderHistory, type SavedOrder } from "@/lib/orderHistory";
import { STATUS_INFO, type OrderStatus } from "@/lib/shopOrderStatus";

const EMPTY: SavedOrder[] = [];
let cachedRaw: string | null = null;
let cachedList: SavedOrder[] = EMPTY;

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(HISTORY_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(HISTORY_EVENT, onStoreChange);
  };
}

function getSnapshot(): SavedOrder[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw === cachedRaw) return cachedList;
    cachedRaw = raw;
    cachedList = readOrderHistory();
    return cachedList;
  } catch {
    return EMPTY;
  }
}

const getServerSnapshot = () => EMPTY;

/** Shop orders and questions opened on this device (links kept in localStorage). */
export function SavedOrders() {
  const list = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (list.length === 0) return null;

  return (
    <section className="px-panel mt-8 p-5" aria-labelledby="saved-orders">
      <h2 id="saved-orders" className="flex items-center gap-2 font-pixel text-xl"><PixelIcon name="chest" size={16} /> Toko Minecraft di perangkat ini</h2>
      <p className="mt-1 text-sm text-ink-2">Pesanan dan pertanyaan yang pernah kamu buka dari browser ini. Status terbaru ada di halamannya.</p>
      <ul className="mt-4 space-y-3">
        {list.map((o) => {
          const st = STATUS_INFO[o.status as OrderStatus];
          return (
            <li key={o.code} className="flex items-center gap-3">
              <Link href={`/pesanan/${o.code}?t=${o.token}`} className="px-slot flex min-h-14 flex-1 items-center justify-between gap-3 px-3 py-2 text-left">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{o.label}</span>
                  <span className="font-mono text-xs text-ink-2">{o.code}</span>
                </span>
                {st && <span className={`px-chip shrink-0 text-[11px] font-bold ${st.tone}`}>{st.label}</span>}
              </Link>
              <button type="button" aria-label={`Hapus ${o.code} dari perangkat ini`} onClick={() => removeOrderHistory(o.code)}
                className="grid h-11 w-11 shrink-0 place-items-center text-ink-2 hover:text-redstone"><PixelIcon name="trash" size={14} /></button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
