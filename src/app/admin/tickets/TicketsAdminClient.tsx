"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { OrderChat, type ChatFiles, type ChatMsg } from "@/components/chat/OrderChat";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { PixelDialog } from "@/components/pixel/PixelDialog";
import { Stars } from "@/components/review/Stars";
import {
  TICKET_PRIORITIES,
  TICKET_PRIORITY_INFO,
  TICKET_STATUSES,
  TICKET_STATUS_INFO,
  TICKET_TYPE_INFO,
  TICKET_TYPES,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticketStatus";
import { achievement } from "@/lib/toastStore";
import { formatDate, normalizeWa } from "@/lib/utils";
import { getTicketMessagesAdmin, sendAdminTicketReply, updateTicketMeta } from "./actions";

export interface AdminTicket {
  id: string;
  code: string;
  accessToken: string;
  type: TicketType;
  priority: TicketPriority;
  status: TicketStatus;
  subject: string;
  orderCode: string | null;
  reporterName: string;
  whatsapp: string;
  email: string | null;
  discord: string | null;
  satisfactionRating: number | null;
  satisfactionNote: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  unread: number;
  lastMessage: {
    body: string;
    sender: "USER" | "ADMIN";
    createdAt: string;
  } | null;
}

const ACTIVE_STATUSES = new Set<TicketStatus>(["TERBUKA", "DITANGANI", "MENUNGGU_USER"]);

export default function TicketsAdminClient({
  tickets: initialTickets,
  loadFailed,
  openCode,
  appUrl,
}: {
  tickets: AdminTicket[];
  loadFailed: boolean;
  openCode: string | null;
  appUrl: string;
}) {
  const [rows, setRows] = useState<AdminTicket[]>(initialTickets);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | TicketStatus>("ACTIVE");
  const [typeFilter, setTypeFilter] = useState<"ALL" | TicketType>("ALL");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (!openCode) return null;
    const target = openCode.trim().toUpperCase();
    return initialTickets.find((t) => t.code === target)?.id ?? null;
  });
  const [busy, setBusy] = useState(false);

  const selected = useMemo(
    () => (selectedId ? rows.find((t) => t.id === selectedId) ?? null : null),
    [rows, selectedId]
  );

  const stats = useMemo(() => {
    const activeCount = rows.filter((r) => ACTIVE_STATUSES.has(r.status)).length;
    const unreadTotal = rows.reduce((sum, r) => sum + r.unread, 0);
    const rated = rows.filter((r) => typeof r.satisfactionRating === "number");
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, r) => sum + (r.satisfactionRating ?? 0), 0) / rated.length
        : null;
    return { total: rows.length, activeCount, unreadTotal, ratedCount: rated.length, avgRating };
  }, [rows]);

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: rows.length, ACTIVE: 0 };
    for (const s of TICKET_STATUSES) map[s] = 0;
    for (const r of rows) {
      map[r.status] = (map[r.status] ?? 0) + 1;
      if (ACTIVE_STATUSES.has(r.status)) map.ACTIVE += 1;
    }
    return map;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter === "ACTIVE" && !ACTIVE_STATUSES.has(r.status)) return false;
      if (statusFilter !== "ALL" && statusFilter !== "ACTIVE" && r.status !== statusFilter) return false;
      if (typeFilter !== "ALL" && r.type !== typeFilter) return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q) ||
        r.reporterName.toLowerCase().includes(q) ||
        r.whatsapp.toLowerCase().includes(q) ||
        (r.orderCode?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [rows, statusFilter, typeFilter, query]);

  const handleMetaUpdate = async (
    ticketId: string,
    patch: { status?: TicketStatus; priority?: TicketPriority }
  ) => {
    setBusy(true);
    try {
      const res = await updateTicketMeta(ticketId, patch);
      if (!res.ok) {
        achievement({ title: "Gagal memperbarui tiket", detail: res.message, tone: "error" });
        return;
      }
      setRows((prev) =>
        prev.map((r) =>
          r.id === ticketId
            ? {
                ...r,
                status: res.data.status,
                priority: res.data.priority,
                resolvedAt: res.data.resolvedAt,
                updatedAt: new Date().toISOString(),
              }
            : r
        )
      );
      achievement({ title: res.message, sprite: "diamond" });
    } finally {
      setBusy(false);
    }
  };

  const loadChat = useCallback(async (): Promise<ChatMsg[] | null> => {
    if (!selectedId) return null;
    const res = await getTicketMessagesAdmin(selectedId);
    if (!res.ok) return null;
    setRows((prev) => prev.map((r) => (r.id === selectedId ? { ...r, unread: 0 } : r)));
    return res.data;
  }, [selectedId]);

  const sendChat = useCallback(
    async (body: string) => {
      if (!selectedId) return { ok: false as const, error: "Tiket belum dipilih." };
      const res = await sendAdminTicketReply(selectedId, body);
      if (!res.ok) return { ok: false as const, error: res.message };
      setRows((prev) =>
        prev.map((r) =>
          r.id === selectedId
            ? {
                ...r,
                status: r.status === "TERBUKA" || r.status === "DITANGANI" ? "MENUNGGU_USER" : r.status,
                unread: 0,
                updatedAt: res.data.createdAt,
                lastMessage: { body: res.data.body, sender: "ADMIN", createdAt: res.data.createdAt },
              }
            : r
        )
      );
      return { ok: true as const, message: res.data };
    },
    [selectedId]
  );

  const chatFiles = useMemo<ChatFiles | undefined>(() => {
    if (!selectedId) return undefined;
    return {
      uploadUrl: `/api/admin/tickets/${selectedId}/files`,
      href: (id, dl) => `/api/tickets/files/${id}${dl ? "?dl=1" : ""}`,
    };
  }, [selectedId]);

  const copyTicketUrl = async (t: AdminTicket) => {
    const full = `${appUrl}/tiket/${t.code}?t=${t.accessToken}`;
    try {
      await navigator.clipboard.writeText(full);
      achievement({ title: "Link tiket disalin", detail: t.code, sprite: "ticket" });
    } catch {}
  };

  const relatedOrderHref = (orderCode: string) => {
    const clean = orderCode.trim().toUpperCase();
    if (clean.startsWith("ETR-")) return `/admin/shop-orders?o=${encodeURIComponent(clean)}`;
    return "/admin/transactions";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-2">Support center</p>
          <h1 className="mt-1 font-display text-[22px] sm:text-[26px] leading-[1.3] text-ink">
            Tiket Pos Bantuan
          </h1>
          <p className="mt-1 text-xs text-ink-2">
            Kelola pertanyaan, keluhan layanan, dan saran fitur dari halaman <code className="font-mono">/bantuan</code>.
          </p>
        </div>
        <Link href="/bantuan" target="_blank" className="px-btn px-btn-cream px-btn-sm">
          <PixelIcon name="arrow" rotate={180} size={13} /> Buka /bantuan
        </Link>
      </div>

      {loadFailed && (
        <div role="status" className="px-flat bg-redstone-l text-redstone px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <PixelIcon name="warning" size={16} />
          Gagal memuat data tiket dari database. Coba refresh halaman.
        </div>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5" aria-label="Ringkasan tiket">
        <div className="px-panel p-4 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">Total Tiket</span>
            <Sprite name="ticket" size={24} />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-ink">{stats.total}</p>
          <p className="mt-0.5 text-xs text-ink-2">Semua kategori tercatat</p>
        </div>

        <div className="px-panel p-4 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">Perlu Ditangani</span>
            <Sprite name="bell" size={24} />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-gold-d">{stats.activeCount}</p>
          <p className="mt-0.5 text-xs text-ink-2">Terbuka &amp; dalam proses</p>
        </div>

        <div className="px-panel p-4 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">Chat Baru</span>
            <PixelIcon name="chat" size={18} className="text-redstone" />
          </div>
          <p className={`mt-2 font-mono text-2xl font-bold ${stats.unreadTotal > 0 ? "text-redstone" : "text-ink"}`}>
            {stats.unreadTotal}
          </p>
          <p className="mt-0.5 text-xs text-ink-2">Pesan pelapor belum dibaca</p>
        </div>

        <div className="px-panel p-4 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">Kepuasan</span>
            <Sprite name="gold" size={24} />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="font-mono text-2xl font-bold text-ink">
              {stats.avgRating !== null ? stats.avgRating.toFixed(1) : "-"}
            </span>
            {stats.avgRating !== null && <Stars value={stats.avgRating} size={15} />}
          </div>
          <p className="mt-0.5 text-xs text-ink-2">{stats.ratedCount} rating masuk</p>
        </div>
      </section>

      {/* Filters & Search */}
      <section className="px-panel p-4 bg-card space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("ACTIVE")}
            className={`px-chip text-xs font-bold cursor-pointer ${
              statusFilter === "ACTIVE" ? "bg-grass-d text-white" : "bg-slot text-ink-2 hover:bg-cream"
            }`}
          >
            Aktif ({statusCounts.ACTIVE})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`px-chip text-xs font-bold cursor-pointer ${
              statusFilter === "ALL" ? "bg-grass-d text-white" : "bg-slot text-ink-2 hover:bg-cream"
            }`}
          >
            Semua ({statusCounts.ALL})
          </button>
          {TICKET_STATUSES.map((st) => {
            const info = TICKET_STATUS_INFO[st];
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-chip text-xs font-bold cursor-pointer ${
                  active ? "bg-grass-d text-white" : "bg-slot text-ink-2 hover:bg-cream"
                }`}
              >
                {info.label} ({statusCounts[st] ?? 0})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTypeFilter("ALL")}
              className={`px-chip text-xs font-bold cursor-pointer ${
                typeFilter === "ALL" ? "bg-gold text-ink" : "bg-slot text-ink-2 hover:bg-cream"
              }`}
            >
              Semua Kategori
            </button>
            {TICKET_TYPES.map((tp) => {
              const info = TICKET_TYPE_INFO[tp];
              const active = typeFilter === tp;
              return (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setTypeFilter(tp)}
                  className={`px-chip text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                    active ? "bg-gold text-ink" : "bg-slot text-ink-2 hover:bg-cream"
                  }`}
                >
                  <Sprite name={info.sprite} size={14} />
                  {info.short}
                </button>
              );
            })}
          </div>

          <div className="relative sm:w-72">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari TKT-, nama, subjek, WA, order..."
              className="px-input text-sm pr-8"
            />
            <PixelIcon name="search" size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-2" />
          </div>
        </div>
      </section>

      {/* Ticket List */}
      {filtered.length === 0 ? (
        <div className="px-panel p-10 bg-card flex flex-col items-center text-center gap-3 text-ink-2">
          <Sprite name="ticket" size={56} />
          <p className="text-sm font-semibold">Tidak ada tiket pada filter ini.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((t) => {
            const typeInfo = TICKET_TYPE_INFO[t.type] ?? TICKET_TYPE_INFO.BANTUAN;
            const statusInfo = TICKET_STATUS_INFO[t.status] ?? TICKET_STATUS_INFO.TERBUKA;
            const priorityInfo = TICKET_PRIORITY_INFO[t.priority] ?? TICKET_PRIORITY_INFO.NORMAL;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className="px-panel w-full text-left p-4 bg-card hover:bg-cream transition-colors cursor-pointer block"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 flex items-start gap-3">
                    <Sprite name={typeInfo.sprite} size={32} className="shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-ink">{t.code}</span>
                        <span className={`px-chip text-[10px] font-bold ${typeInfo.tone}`}>{typeInfo.short}</span>
                        <span className={`px-chip text-[10px] font-bold ${priorityInfo.tone}`}>{priorityInfo.label}</span>
                        <span className={`px-chip text-[10px] font-bold ${statusInfo.tone}`}>{statusInfo.label}</span>
                        {t.unread > 0 && (
                          <span className="px-chip bg-redstone text-white text-[10px] font-bold">
                            {t.unread} pesan baru
                          </span>
                        )}
                      </div>
                      <h2 className="mt-1.5 font-semibold text-sm sm:text-base text-ink truncate">
                        {t.subject}
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-2 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-semibold text-ink">{t.reporterName}</span>
                        <span className="font-mono">{t.whatsapp}</span>
                        {t.orderCode && (
                          <span className="px-chip bg-slot text-ink font-mono text-[10px]">Order {t.orderCode}</span>
                        )}
                      </p>
                      {t.lastMessage && (
                        <p className="mt-1.5 text-xs text-ink-2 truncate">
                          <span className="font-semibold text-ink">
                            {t.lastMessage.sender === "ADMIN" ? "Admin:" : `${t.reporterName}:`}
                          </span>{" "}
                          {t.lastMessage.body}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-1.5">
                    <span className="text-[11px] font-mono text-ink-2">{formatDate(t.updatedAt)}</span>
                    {t.satisfactionRating !== null && (
                      <div className="flex items-center gap-1">
                        <Stars value={t.satisfactionRating} size={13} />
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail & Live Chat Dialog */}
      <PixelDialog
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        labelledBy="ticket-modal-title"
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto px-panel bg-card p-5 sm:p-6 space-y-5"
      >
        {selected && (
          <>
            <div className="flex items-start justify-between gap-3 border-b-2 border-dashed border-ink/20 pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Sprite name={(TICKET_TYPE_INFO[selected.type] ?? TICKET_TYPE_INFO.BANTUAN).sprite} size={24} />
                  <span className="font-mono text-sm font-bold text-ink">{selected.code}</span>
                  <span className={`px-chip text-xs font-bold ${(TICKET_TYPE_INFO[selected.type] ?? TICKET_TYPE_INFO.BANTUAN).tone}`}>
                    {(TICKET_TYPE_INFO[selected.type] ?? TICKET_TYPE_INFO.BANTUAN).short}
                  </span>
                  <span className={`px-chip text-xs font-bold ${(TICKET_STATUS_INFO[selected.status] ?? TICKET_STATUS_INFO.TERBUKA).tone}`}>
                    {(TICKET_STATUS_INFO[selected.status] ?? TICKET_STATUS_INFO.TERBUKA).label}
                  </span>
                </div>
                <h2 id="ticket-modal-title" className="mt-2 font-pixel text-2xl leading-tight text-ink">
                  {selected.subject}
                </h2>
                <p className="mt-1 text-xs text-ink-2">Dibuat {formatDate(selected.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Tutup detail tiket"
                className="px-slot grid h-10 w-10 shrink-0 place-items-center cursor-pointer"
              >
                <PixelIcon name="close" size={14} />
              </button>
            </div>

            {/* Pelapor + Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="px-flat p-4 space-y-2 text-xs">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">Data Pelapor</p>
                <p className="text-sm font-bold text-ink">{selected.reporterName}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={`https://wa.me/${normalizeWa(selected.whatsapp)}?text=${encodeURIComponent(
                      `Halo ${selected.reporterName}, saya Admin EterShop terkait tiket ${selected.code} (${selected.subject}).\nPantau atau balas lewat link ini: ${appUrl}/tiket/${selected.code}?t=${selected.accessToken}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-chip bg-[#E8F5DF] text-grass-d font-bold hover:underline"
                  >
                    WA: {selected.whatsapp}
                  </a>
                  {selected.email && (
                    <span className="px-chip bg-slot text-ink font-mono">{selected.email}</span>
                  )}
                  {selected.discord && (
                    <span className="px-chip bg-[#DDF0F7] text-diamond-d font-mono">Discord: {selected.discord}</span>
                  )}
                </div>
                {selected.orderCode && (
                  <div className="pt-2 border-t border-ink/15 flex items-center justify-between gap-2">
                    <span className="text-ink-2">Order tertaut: <strong className="font-mono text-ink">{selected.orderCode}</strong></span>
                    <Link
                      href={relatedOrderHref(selected.orderCode)}
                      className="font-bold text-grass-d hover:underline"
                    >
                      Buka order &rarr;
                    </Link>
                  </div>
                )}
              </div>

              {/* Status & Priority Control */}
              <div className="px-flat p-4 space-y-3 text-xs">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">Kontrol Penanganan</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="admin-ticket-status" className="mb-1 block font-semibold text-ink-2">
                      Status Tiket
                    </label>
                    <select
                      id="admin-ticket-status"
                      disabled={busy}
                      value={selected.status}
                      onChange={(e) => void handleMetaUpdate(selected.id, { status: e.target.value as TicketStatus })}
                      className="px-input text-xs font-semibold"
                    >
                      {TICKET_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {TICKET_STATUS_INFO[st].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="admin-ticket-priority" className="mb-1 block font-semibold text-ink-2">
                      Prioritas
                    </label>
                    <select
                      id="admin-ticket-priority"
                      disabled={busy}
                      value={selected.priority}
                      onChange={(e) => void handleMetaUpdate(selected.id, { priority: e.target.value as TicketPriority })}
                      className="px-input text-xs font-semibold"
                    >
                      {TICKET_PRIORITIES.map((pr) => (
                        <option key={pr} value={pr}>
                          {TICKET_PRIORITY_INFO[pr].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void copyTicketUrl(selected)}
                    className="px-btn px-btn-cream px-btn-sm"
                  >
                    <PixelIcon name="copy" size={12} /> Salin Link User
                  </button>
                  <Link
                    href={`/tiket/${selected.code}?t=${selected.accessToken}`}
                    target="_blank"
                    className="px-btn px-btn-cream px-btn-sm"
                  >
                    <PixelIcon name="arrow" rotate={180} size={12} /> Preview Halaman
                  </Link>
                  {selected.status !== "SELESAI" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleMetaUpdate(selected.id, { status: "SELESAI" })}
                      className="px-btn px-btn-sm"
                    >
                      <PixelIcon name="check" size={12} /> Tandai Selesai
                    </button>
                  )}
                </div>
              </div>
            </div>

            {selected.satisfactionRating !== null && (
              <div className="px-flat bg-[#E8F5DF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-grass-d uppercase tracking-[0.08em]">Rating Kepuasan Pelapor</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Stars value={selected.satisfactionRating} size={16} />
                    <span className="font-mono text-sm font-bold text-ink">{selected.satisfactionRating}/5</span>
                  </div>
                  {selected.satisfactionNote && (
                    <p className="mt-1.5 text-sm text-ink">&ldquo;{selected.satisfactionNote}&rdquo;</p>
                  )}
                </div>
                {selected.resolvedAt && (
                  <span className="text-xs text-ink-2">Selesai {formatDate(selected.resolvedAt)}</span>
                )}
              </div>
            )}

            {/* Two-Way Ticket Chat */}
            <div className="space-y-2">
              <h3 className="font-pixel text-xl">Percakapan Tiket</h3>
              <OrderChat
                key={selected.id}
                me="ADMIN"
                otherLabel="Pelapor"
                load={loadChat}
                send={sendChat}
                files={chatFiles}
                emptyHint="Belum ada pesan di tiket ini. Tulis balasan atau kirim lampiran untuk pelapor."
                disabled={selected.status === "DITUTUP"}
                disabledHint="Tiket sedang ditutup. Ubah status tiket jika ingin membalas kembali."
              />
            </div>
          </>
        )}
      </PixelDialog>
    </div>
  );
}
