"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { ACCEPT, ALLOWED_FILE_TYPES, INLINE_IMAGE, MAX_FILE_BYTES, fileExt, formatBytes } from "@/lib/fileTypes";

export interface ChatMsg {
  id: string;
  sender: "BUYER" | "ADMIN";
  body: string;
  createdAt: string;
  viaTelegram?: boolean;
  file?: { id: string; name: string; mime: string; size: number } | null;
}

/** Where and how files are uploaded/served for this chat. */
export interface ChatFiles {
  uploadUrl: string;
  fields?: Record<string, string>;
  href: (id: string, download?: boolean) => string;
}

/** Shrinks big photos in the browser before upload (keeps GIFs and small files as they are). */
async function compressImage(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 700 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/webp", 0.86));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

function FileBubble({ file, files }: { file: NonNullable<ChatMsg["file"]>; files?: ChatFiles }) {
  if (!files) return <p className="text-sm font-semibold">📎 {file.name}</p>;
  if (INLINE_IMAGE.test(file.mime)) {
    return (
      <a href={files.href(file.id)} target="_blank" rel="noopener noreferrer" className="block" aria-label={`Buka gambar ${file.name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={files.href(file.id)} alt={file.name} loading="lazy" className="max-h-64 w-auto max-w-full" style={{ boxShadow: "0 0 0 2px #2E2216", imageRendering: "auto" }} />
      </a>
    );
  }
  return (
    <a href={files.href(file.id, true)} className="flex min-w-[14rem] items-center gap-3 bg-panel-2 p-2.5 hover:bg-gold-l" style={{ boxShadow: "0 0 0 2px #2E2216" }}>
      <span className="grid h-10 w-10 shrink-0 place-items-center bg-gold-l font-pixel text-[11px] uppercase" style={{ boxShadow: "0 0 0 2px #2E2216" }}>{fileExt(file.name).slice(0, 4) || "file"}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{file.name}</span>
        <span className="text-xs text-ink-2">{formatBytes(file.size)} · ketuk untuk unduh</span>
      </span>
      <PixelIcon name="download" size={14} />
    </a>
  );
}

type SendResult = { ok: true; message: ChatMsg } | { ok: false; error: string };

const URL_RE = /(https?:\/\/[^\s<]+)/g;
const IMG_RE = /\.(png|jpe?g|gif|webp)(\?.*)?$/i;
const MAX = 1000;

function Body({ text }: { text: string }) {
  if (!text) return null;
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
  me, load, send, files, title = "Chat", emptyHint, intervalMs = 5000, disabled, disabledHint, otherLabel = "Pembeli", className = "",
}: {
  files?: ChatFiles;
  me: "BUYER" | "ADMIN";
  load: () => Promise<ChatMsg[] | null>;
  send: (body: string) => Promise<SendResult>;
  title?: string;
  emptyHint: string;
  intervalMs?: number;
  disabled?: boolean;
  disabledHint?: string;
  otherLabel?: string;
  className?: string;
}) {
  const [messages, setMessages] = useState<ChatMsg[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ file: File; preview: string | null } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (f: File | null | undefined) => {
    if (!f) return;
    setError(null);
    if (!ALLOWED_FILE_TYPES[fileExt(f.name)] && !/^image\/(png|jpeg|webp|gif)$/.test(f.type)) { setError("Jenis file ini belum didukung. Kirim gambar, PDF, ZIP, atau file Minecraft."); return; }
    // Pasted screenshots arrive as "image.png" with no useful name
    const file = fileExt(f.name) ? f : new File([f], `gambar.${f.type.split("/")[1] || "png"}`, { type: f.type });
    if (pending?.preview) URL.revokeObjectURL(pending.preview);
    setPending({ file, preview: INLINE_IMAGE.test(file.type) ? URL.createObjectURL(file) : null });
  };
  const clearPending = () => { if (pending?.preview) URL.revokeObjectURL(pending.preview); setPending(null); if (fileInput.current) fileInput.current.value = ""; };

  const uploadFile = async (caption: string) => {
    if (!pending || !files) return;
    const file = await compressImage(pending.file);
    if (file.size > MAX_FILE_BYTES) { setError(`File terlalu besar (${formatBytes(file.size)}, maks 4 MB). Untuk file besar, kirim link Google Drive.`); return; }
    const fd = new FormData();
    Object.entries(files.fields ?? {}).forEach(([k, v]) => fd.append(k, v));
    fd.append("caption", caption);
    fd.append("file", file);
    setProgress(0);
    const res = await new Promise<{ status: number; data: { message?: ChatMsg; error?: string } }>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", files.uploadUrl);
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100)); };
      xhr.onload = () => { let data = {}; try { data = JSON.parse(xhr.responseText); } catch {} resolve({ status: xhr.status, data }); };
      xhr.onerror = () => resolve({ status: 0, data: { error: "Koneksi terputus saat mengunggah. Coba lagi." } });
      xhr.send(fd);
    });
    setProgress(null);
    if (res.status === 200 && res.data.message) {
      setText("");
      clearPending();
      setMessages((m) => [...(m ?? []), res.data.message!]);
    } else setError(res.data.error || (res.status === 413 ? "File terlalu besar (maks 4 MB)." : "File gagal terkirim. Coba lagi."));
  };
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
    if ((!body && !pending) || sending) return;
    setSending(true);
    setError(null);
    try {
      if (pending) { await uploadFile(body); return; }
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
    <section className={`px-panel relative flex flex-col ${className}`} aria-label={title}
      onDragOver={files && !disabled ? (e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragging(true); } } : undefined}
      onDragLeave={files ? (e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false); } : undefined}
      onDrop={files && !disabled ? (e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files?.[0]); } : undefined}>
      {dragging && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-2 z-10 flex flex-col items-center justify-center gap-2 bg-gold-l/95" style={{ boxShadow: "0 0 0 3px #2E2216", outline: "3px dashed #2E2216", outlineOffset: -12 }}>
          <Sprite name="chestOpen" size={56} />
          <p className="font-pixel text-xl">Lepas file di sini</p>
        </div>
      )}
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
                {m.sender === "ADMIN" ? "Admin EterShop" : otherLabel}{m.viaTelegram ? " · via Telegram" : ""} · {time(m.createdAt)}
              </span>
              <div className={`px-3 py-2 ${mine ? "bg-[#E8F5DF]" : "bg-panel"}`} style={{ boxShadow: `0 0 0 2px ${mine ? "#2D6914" : "#2E2216"}` }}>
                {m.file && <div className={m.body ? "mb-2" : ""}><FileBubble file={m.file} files={files} /></div>}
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
          {pending && (
            <div className="px-pop flex items-center gap-3 bg-panel-2 p-2" style={{ boxShadow: "0 0 0 2px #2E2216" }}>
              {pending.preview
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={pending.preview} alt="" className="h-12 w-12 object-cover" style={{ boxShadow: "0 0 0 2px #2E2216" }} />
                : <span className="grid h-12 w-12 shrink-0 place-items-center bg-gold-l font-pixel text-xs uppercase" style={{ boxShadow: "0 0 0 2px #2E2216" }}>{fileExt(pending.file.name).slice(0, 4)}</span>}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{pending.file.name}</p>
                {progress === null ? <p className="text-xs text-ink-2">{formatBytes(pending.file.size)}{pending.file.size > MAX_FILE_BYTES && /^image\//.test(pending.file.type) ? " · akan dikecilkan otomatis" : ""}</p> : (
                  <div className="mt-1 flex items-center gap-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Mengunggah file">
                    <span className="relative h-3 flex-1 bg-slot" style={{ boxShadow: "0 0 0 2px #2E2216" }}>
                      <span className="absolute inset-y-0 left-0 bg-grass" style={{ width: `${Math.round(progress / 10) * 10}%`, transition: "width 120ms steps(2)" }} />
                    </span>
                    <span className="w-9 text-right text-xs font-bold tabular">{progress}%</span>
                  </div>
                )}
              </div>
              {progress === null && <button type="button" onClick={clearPending} aria-label="Batalkan lampiran" className="grid h-10 w-10 place-items-center text-ink-2 hover:text-redstone"><PixelIcon name="close" size={12} /></button>}
            </div>
          )}
          <textarea
            id={`chat-input-${me}`}
            rows={2}
            maxLength={MAX}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            onPaste={files ? (e) => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); pick(f); } } : undefined}
            placeholder={pending ? "Tambahkan keterangan (opsional)..." : me === "BUYER" ? (files ? "Tulis pesan untuk admin, atau lampirkan file..." : "Tulis pesan untuk admin...") : `Balas ${otherLabel.toLowerCase()}...`}
            className="px-input min-h-16 resize-none text-sm"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 text-xs text-ink-2">
              {files && (
                <>
                  <input ref={fileInput} type="file" accept={`${ACCEPT},image/*`} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => pick(e.target.files?.[0])} />
                  <button type="button" onClick={() => fileInput.current?.click()} disabled={sending} aria-label="Lampirkan file" title="Lampirkan file (maks 4 MB)" className="grid h-10 w-10 shrink-0 place-items-center bg-panel-2 text-ink hover:bg-gold-l" style={{ boxShadow: "0 0 0 2px #2E2216" }}>
                    <PixelIcon name="clip" size={16} />
                  </button>
                </>
              )}
              {error ? <span className="font-semibold text-redstone" role="alert">{error}</span> : <span className="hidden sm:inline">{files ? "Enter kirim · tarik file ke sini" : `Enter untuk kirim · ${text.length}/${MAX}`}</span>}
            </span>
            <button type="submit" disabled={sending || (!text.trim() && !pending)} className="px-btn px-btn-sm shrink-0">
              {sending ? (progress !== null ? "Mengunggah..." : "Mengirim...") : <><PixelIcon name="arrow" rotate={180} size={12} /> Kirim</>}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
