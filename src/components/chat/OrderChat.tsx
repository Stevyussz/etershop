"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";

export interface ChatMsg {
  id: string;
  sender: "BUYER" | "ADMIN";
  body: string;
  createdAt: string;
  viaTelegram?: boolean;
}

type SendResult = { ok: true; message: ChatMsg } | { ok: false; error: string };

const URL_RE = /(https?:\/\/[^\s<]+)/g;
const IMG_RE = /\.(png|jpe?g|gif|webp)(\?.*)?$/i;
const MAX = 1000;

function Body({ text }: { text: string }) {
  const parts = text.split(URL_RE);
  const images = (text.match(URL_RE) ?? []).filter((u) => IMG_RE.test(u)).slice(0, 2);
  return (
    <>
      <p className="whitespace-pre-line break-words text-sm leading-relaxed">
        {parts.map((p, i) =>
          /^https?:\/\//.test(p) ? (
            <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold underline underline-offset-2">{p}</a>
          ) : (
            <Fragment key={i}>{p}</Fragment>
          )
        )}
      </p>
      {images.map((src) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt="Lampiran gambar" referrerPolicy="no-referrer" loading="lazy" className="mt-2 max-h-56 w-auto max-w-full" style={{ boxShadow: "0 0 0 2px #2E2216" }}
          onError={(e) => { e.currentTarget.style.display = "none"; }} />
      ))}
    </>
  );
}

const time = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/**
 * Chat panel shared by the buyer order page and the admin order detail.
 * `load` fetches all messages; `send` posts one. Polls only while the tab is visible.
 */
export function OrderChat({
  me, load, send, title = "Chat", emptyHint, intervalMs = 5000, disabled, disabledHint, className = "",
}: {
  me: "BUYER" | "ADMIN";
  load: () => Promise<ChatMsg[] | null>;
  send: (body: string) => Promise<SendResult>;
  title?: string;
  emptyHint: string;
  intervalMs?: number;
  disabled?: boolean;
  disabledHint?: string;
  className?: string;
}) {
  const [messages, setMessages] = useState<ChatMsg[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const lastCount = useRef(0);

  const refresh = useCallback(async () => {
    const res = await load();
    if (res) { setMessages(res); setLoadFailed(false); }
    else setLoadFailed(true);
  }, [load]);

  useEffect(() => {
    refresh();
    const t = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, intervalMs);
    const onVis = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [refresh, intervalMs]);

  // Scroll to the newest message when the count grows
  useEffect(() => {
    const n = messages?.length ?? 0;
    if (n > lastCount.current && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    lastCount.current = n;
  }, [messages]);

  const submit = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await send(body);
      if (res.ok) {
        setText("");
        setMessages((m) => [...(m ?? []), res.message]);
      } else setError(res.error);
    } catch {
      setError("Pesan gagal terkirim. Coba lagi.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className={`px-panel flex flex-col ${className}`} aria-label={title}>
      <div className="flex items-center justify-between gap-3 border-b-[3px] border-ink px-4 py-3">
        <h2 className="flex items-center gap-2 font-pixel text-xl"><PixelIcon name="chat" size={16} /> {title}</h2>
        <button type="button" onClick={refresh} aria-label="Muat ulang chat" className="grid h-10 w-10 place-items-center text-ink-2 hover:text-ink"><PixelIcon name="refresh" size={14} /></button>
      </div>

      <ol ref={listRef} role="log" aria-live="polite" aria-label="Riwayat chat" className="flex max-h-[26rem] min-h-[12rem] flex-col gap-3 overflow-y-auto bg-panel-2 p-4">
        {messages === null && <li className="m-auto text-sm text-ink-2">{loadFailed ? "Chat belum bisa dimuat. Periksa koneksi lalu tekan muat ulang." : "Memuat chat..."}</li>}
        {messages?.length === 0 && (
          <li className="m-auto flex max-w-xs flex-col items-center gap-2 text-center text-sm text-ink-2">
            <Sprite name="chest" size={40} />
            {emptyHint}
          </li>
        )}
        {messages?.map((m) => {
          const mine = m.sender === me;
          return (
            <li key={m.id} className={`flex max-w-[85%] flex-col ${mine ? "self-end items-end" : "self-start items-start"}`}>
              <span className="mb-1 text-[11px] font-semibold text-ink-2">
                {m.sender === "ADMIN" ? "Admin EterShop" : "Pembeli"}{m.viaTelegram ? " · via Telegram" : ""} · {time(m.createdAt)}
              </span>
              <div className={`px-3 py-2 ${mine ? "bg-[#E8F5DF]" : "bg-panel"}`} style={{ boxShadow: `0 0 0 2px ${mine ? "#2D6914" : "#2E2216"}` }}>
                <Body text={m.body} />
              </div>
            </li>
          );
        })}
      </ol>

      {disabled ? (
        <p className="border-t-[3px] border-ink p-4 text-sm text-ink-2">{disabledHint}</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-2 border-t-[3px] border-ink p-3">
          <label htmlFor={`chat-input-${me}`} className="sr-only">Tulis pesan</label>
          <textarea
            id={`chat-input-${me}`}
            rows={2}
            maxLength={MAX}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            placeholder={me === "BUYER" ? "Tulis pesan untuk admin. Kirim file lewat link (Google Drive, dll)." : "Balas pembeli..."}
            className="px-input min-h-16 resize-none text-sm"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-ink-2">{error ? <span className="font-semibold text-redstone" role="alert">{error}</span> : `Enter untuk kirim · ${text.length}/${MAX}`}</span>
            <button type="submit" disabled={sending || !text.trim()} className="px-btn px-btn-sm shrink-0">
              {sending ? "Mengirim..." : <><PixelIcon name="arrow" rotate={180} size={12} /> Kirim</>}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
