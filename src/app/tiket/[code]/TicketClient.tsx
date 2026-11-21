"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { OrderChat, type ChatFiles, type ChatMsg } from "@/components/chat/OrderChat";
import { PixelIcon, type PixelIconName } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { PixelStar, Stars } from "@/components/review/Stars";
import { saveTicketHistory } from "@/lib/ticketHistory";
import {
  TICKET_PRIORITY_INFO,
  TICKET_STATUS_INFO,
  TICKET_TYPE_INFO,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticketStatus";
import { waLink } from "@/lib/site";
import { formatDate } from "@/lib/utils";
import { achievement } from "@/lib/toastStore";

export interface PublicTicketView {
  code: string;
  type: TicketType;
  priority: TicketPriority;
  status: TicketStatus;
  subject: string;
  orderCode: string | null;
  reporterName: string;
  whatsapp: string;
  satisfactionRating: number | null;
  satisfactionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

function stepStateFor(step: number, status: TicketStatus) {
  if (status === "SELESAI" || status === "DITUTUP") return "completed";
  if (status === "DITANGANI" || status === "MENUNGGU_USER") {
    if (step === 0) return "completed";
    if (step === 1) return "processing";
    return "waiting";
  }
  return step === 0 ? "processing" : "waiting";
}

export default function TicketClient({
  ticket: initialTicket,
  token,
}: {
  ticket: PublicTicketView;
  token: string;
}) {
  const [status, setStatus] = useState<TicketStatus>(initialTicket.status);
  const [copied, setCopied] = useState(false);

  // Satisfaction rating state
  const [rating, setRating] = useState<number>(initialTicket.satisfactionRating ?? 5);
  const [ratingNote, setRatingNote] = useState(initialTicket.satisfactionNote ?? "");
  const [savedRating, setSavedRating] = useState<number | null>(initialTicket.satisfactionRating);
  const [savingRating, setSavingRating] = useState(false);
  const [ratingMsg, setRatingMsg] = useState<string | null>(null);

  useEffect(() => {
    saveTicketHistory({
      code: initialTicket.code,
      token,
      subject: initialTicket.subject,
      type: initialTicket.type,
      status,
    });
  }, [initialTicket.code, initialTicket.subject, initialTicket.type, token, status]);

  const loadChat = useCallback(async (): Promise<ChatMsg[] | null> => {
    try {
      const r = await fetch(`/api/tickets/${initialTicket.code}/messages?t=${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      if (!r.ok) return null;
      const d = (await r.json()) as { messages: ChatMsg[]; status?: TicketStatus };
      if (d.status) setStatus(d.status);
      return d.messages;
    } catch {
      return null;
    }
  }, [initialTicket.code, token]);

  const sendChat = useCallback(
    async (body: string) => {
      try {
        const r = await fetch(`/api/tickets/${initialTicket.code}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ t: token, body }),
        });
        const d = (await r.json()) as { message?: ChatMsg; error?: string };
        return r.ok && d.message
          ? { ok: true as const, message: d.message }
          : { ok: false as const, error: d.error || "Pesan gagal terkirim." };
      } catch {
        return { ok: false as const, error: "Koneksi terputus. Coba lagi." };
      }
    },
    [initialTicket.code, token]
  );

  const chatFiles = useMemo<ChatFiles>(
    () => ({
      uploadUrl: `/api/tickets/${initialTicket.code}/files`,
      fields: { t: token },
      href: (id, dl) => `/api/tickets/files/${id}?t=${encodeURIComponent(token)}${dl ? "&dl=1" : ""}`,
    }),
    [initialTicket.code, token]
  );

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  const submitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRating(true);
    setRatingMsg(null);
    try {
      const r = await fetch(`/api/tickets/${initialTicket.code}/rating`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t: token, rating, note: ratingNote }),
      });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; rating?: number; error?: string };
      if (!r.ok || !d.ok) {
        setRatingMsg(d.error || "Gagal menyimpan rating.");
      } else {
        setSavedRating(d.rating ?? rating);
        setRatingMsg("Terima kasih! Penilaianmu sudah tersimpan.");
        achievement({ title: "Feedback tersimpan", detail: `${rating}/5 bintang untuk ${initialTicket.code}`, sprite: "gold" });
      }
    } catch {
      setRatingMsg("Gagal terhubung ke server.");
    } finally {
      setSavingRating(false);
    }
  };

  const typeInfo = TICKET_TYPE_INFO[initialTicket.type] ?? TICKET_TYPE_INFO.BANTUAN;
  const statusInfo = TICKET_STATUS_INFO[status] ?? TICKET_STATUS_INFO.TERBUKA;
  const priorityInfo = TICKET_PRIORITY_INFO[initialTicket.priority] ?? TICKET_PRIORITY_INFO.NORMAL;
  const canRate = status === "SELESAI" || status === "DITUTUP";

  const steps: { label: string; icon: PixelIconName }[] = [
    { label: "Tiket masuk", icon: "scroll" },
    { label: "Ditangani admin", icon: "chat" },
    { label: status === "DITUTUP" ? "Ditutup" : "Selesai", icon: status === "DITUTUP" ? "shield" : "check" },
  ];

  return (
    <div className="container mx-auto px-4 pb-24 pt-10 sm:pb-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header Card */}
        <section className="px-panel bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-bold text-ink">{initialTicket.code}</span>
                <span className={`px-chip text-xs font-bold ${typeInfo.tone}`}>{typeInfo.short}</span>
                <span className={`px-chip text-xs font-bold ${statusInfo.tone}`}>{statusInfo.label}</span>
                <span className={`px-chip text-xs font-bold ${priorityInfo.tone}`}>Prioritas {priorityInfo.label}</span>
              </div>
              <h1 className="px-title text-2xl sm:text-3xl leading-snug">{initialTicket.subject}</h1>
              <p className="text-sm text-ink-2">
                Pelapor: <strong className="text-ink">{initialTicket.reporterName}</strong> · Dibuat{" "}
                {formatDate(initialTicket.createdAt)}
              </p>
              <p className="text-sm text-ink-2">{statusInfo.hint}</p>
            </div>
            <div className="px-slot hidden h-16 w-16 shrink-0 place-items-center sm:grid">
              <Sprite name={typeInfo.sprite} size={44} />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3 border-t-2 border-dashed border-ink/20 pt-4">
            <button type="button" onClick={copyLink} className="px-btn px-btn-cream px-btn-sm">
              <PixelIcon name="copy" size={12} /> {copied ? "Link tersalin!" : "Salin link tiket"}
            </button>
            {initialTicket.orderCode && (
              <Link
                href={`/lacak?code=${encodeURIComponent(initialTicket.orderCode)}`}
                className="px-btn px-btn-gold px-btn-sm"
              >
                <PixelIcon name="map" size={12} /> Cek Order {initialTicket.orderCode}
              </Link>
            )}
            <Link href="/bantuan" className="px-btn px-btn-cream px-btn-sm">
              <PixelIcon name="plus" size={12} /> Buat Tiket Baru
            </Link>
            <a
              href={waLink(`Halo Admin EterShop, saya mau konfirmasi tiket ${initialTicket.code} (${initialTicket.subject}).`)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-btn px-btn-cream px-btn-sm"
            >
              <PixelIcon name="chat" size={12} /> Chat WA
            </a>
          </div>
        </section>

        {/* Progress Quest Log */}
        <ol className="px-panel grid grid-cols-3 gap-3 p-4 sm:p-5" aria-label="Progres tiket">
          {steps.map((s, i) => {
            const st = stepStateFor(i, status);
            const cls =
              st === "completed"
                ? "is-selected text-grass-d"
                : st === "processing"
                ? "text-gold-d"
                : "text-ink-3";
            return (
              <li key={s.label} className="flex flex-col items-center gap-2 text-center">
                <span className={`px-slot grid h-12 w-12 place-items-center ${cls}`}>
                  <PixelIcon
                    name={st === "processing" ? "refresh" : st === "completed" ? "check" : s.icon}
                    size={20}
                    className={st === "processing" ? "animate-spin [animation-timing-function:steps(8)]" : ""}
                  />
                </span>
                <span className={`text-xs sm:text-sm ${st === "waiting" ? "text-ink-2" : "font-semibold"}`}>
                  {s.label}
                </span>
              </li>
            );
          })}
        </ol>

        {/* Live Two-Way Chat */}
        <OrderChat
          me="BUYER"
          otherLabel={initialTicket.reporterName}
          title="Ruang Penanganan & Chat"
          load={loadChat}
          send={sendChat}
          files={chatFiles}
          emptyHint="Tunggu balasan admin di sini, atau kirim detail tambahan / screenshot."
          disabled={status === "DITUTUP"}
          disabledHint="Tiket ini sudah ditutup. Buat tiket baru di /bantuan bila ada kendala lain."
        />

        {/* Satisfaction Rating Card once resolved/closed */}
        {canRate && (
          <section className="px-panel bg-gold-l p-5 sm:p-6" aria-labelledby="tkt-rating-title">
            <h2 id="tkt-rating-title" className="font-pixel text-2xl">
              {savedRating ? "Penilaian Penanganan" : "Bagaimana penanganan tiketmu?"}
            </h2>
            {savedRating ? (
              <div className="mt-2 space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Stars value={savedRating} size={20} />
                  <span className="font-bold text-ink">{savedRating}/5 bintang</span>
                </div>
                {ratingNote && <p className="px-flat bg-card p-3 text-ink-2">&ldquo;{ratingNote}&rdquo;</p>}
              </div>
            ) : (
              <form onSubmit={submitRating} className="mt-3 space-y-4">
                <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Pilih rating bintang">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      onClick={() => setRating(n)}
                      aria-label={`${n} bintang`}
                      aria-checked={rating === n}
                      className="px-slot grid h-11 w-11 place-items-center"
                    >
                      <PixelStar size={22} fill={n <= rating ? 1 : 0} />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-bold text-ink">{rating} / 5</span>
                </div>
                <div>
                  <label htmlFor="tkt-rate-note" className="mb-1 block text-xs font-semibold text-ink-2">
                    Catatan singkat (opsional)
                  </label>
                  <input
                    id="tkt-rate-note"
                    type="text"
                    maxLength={500}
                    value={ratingNote}
                    onChange={(e) => setRatingNote(e.target.value)}
                    placeholder="Pelayanan admin cepat dan membantu..."
                    className="px-input"
                  />
                </div>
                <button type="submit" disabled={savingRating} className="px-btn px-btn-sm">
                  {savingRating ? "Menyimpan..." : "Kirim Penilaian"}
                </button>
              </form>
            )}
            {ratingMsg && <p className="mt-2 text-xs font-semibold text-grass-d">{ratingMsg}</p>}
          </section>
        )}
      </div>
    </div>
  );
}
