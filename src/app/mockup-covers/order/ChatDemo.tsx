"use client";

import { useCallback, useRef } from "react";
import { OrderChat, type ChatMsg } from "@/components/chat/OrderChat";

/** In-memory chat for the preview page: exercises the real OrderChat UI without any server. */
export default function ChatDemo() {
  const store = useRef<ChatMsg[]>([
    { id: "1", sender: "BUYER", body: "[PRATINJAU] Halo admin, ini referensinya https://contoh.link/ref", createdAt: new Date(0).toISOString() },
    { id: "2", sender: "ADMIN", body: "[PRATINJAU] Siap, sedang dikerjakan.", createdAt: new Date(60000).toISOString(), viaTelegram: true },
  ]);
  const load = useCallback(async () => [...store.current], []);
  const send = useCallback(async (body: string) => {
    const m: ChatMsg = { id: String(Date.now()), sender: "BUYER", body, createdAt: new Date().toISOString() };
    store.current = [...store.current, m];
    return { ok: true as const, message: m };
  }, []);
  return (
    <div className="container mx-auto max-w-2xl px-4 pt-10">
      <OrderChat me="BUYER" title="Chat dengan admin (demo)" load={load} send={send} emptyHint="Belum ada pesan." />
    </div>
  );
}
