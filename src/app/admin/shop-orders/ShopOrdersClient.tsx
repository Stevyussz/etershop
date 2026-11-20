"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setOrderPrice, updateOrderStatus, saveOrderNotes, recordManualPayment, getOrderMessages, sendAdminMessage, sendTelegramTest, connectTelegramReplies } from "./actions";
import { OrderChat, type ChatMsg, type ChatFiles } from "@/components/chat/OrderChat";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { PixelDialog } from "@/components/pixel/PixelDialog";
import { formatRupiah, formatDate } from "@/lib/utils";
import { STATUS_INFO, PLAN_INFO, remainingOf, type OrderStatus, type PaymentPlan } from "@/lib/shopOrderStatus";

export interface AdminOrder {
  id: string; code: string; accessToken: string; customerName: string; whatsapp: string; discord: string | null; email?: string | null; note: string | null;
  items: { title: string; variant: string | null; unitPrice: number; qty: number }[];
  subtotal: number; totalPrice: number; paidAmount: number; voucherCode?: string | null; discount?: number; paymentPlan: string; status: OrderStatus;
  adminMessage: string | null; deliveryNote: string | null; createdAt: string; updatedAt: string; unread?: number;
  payments: { id: string; kind: string; amount: number; status: string; paidAt: string | null }[];
}

const FILTERS: { key: "all" | OrderStatus; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "PERTANYAAN", label: "Pertanyaan" },
  { key: "KONSULTASI", label: "Konsultasi" },
  { key: "MENUNGGU_BAYAR", label: "Belum bayar" },
  { key: "DIPROSES", label: "Dikerjakan" },
  { key: "MENUNGGU_PELUNASAN", label: "Tunggu pelunasan" },
  { key: "SELESAI", label: "Selesai" },
  { key: "DIBATALKAN", label: "Batal" },
];
const PAY_KIND: Record<string, string> = { FULL: "Penuh", DP: "DP", SETTLEMENT: "Pelunasan", MANUAL: "Manual" };

function OrderDetail({ order, appUrl, onClose, onDone }: { order: AdminOrder; appUrl: string; onClose: () => void; onDone: (msg: string) => void }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [price, setPrice] = useState(String(order.totalPrice));
  const [priceMsg, setPriceMsg] = useState("");
  const [adminMessage, setAdminMessage] = useState(order.adminMessage ?? "");
  const [delivery, setDelivery] = useState(order.deliveryNote ?? "");
  const [manual, setManual] = useState("");

  const remaining = remainingOf(order);
  const link = `${appUrl}/pesanan/${order.code}?t=${order.accessToken}`;

  const loadChat = useCallback(async (): Promise<ChatMsg[] | null> => {
    try { const r = await getOrderMessages(order.id); return r.ok ? (r.data ?? null) : null; } catch { return null; }
  }, [order.id]);
  const sendChat = useCallback(async (body: string) => {
    try {
      const r = await sendAdminMessage(order.id, body);
      return r.ok && r.data ? { ok: true as const, message: r.data } : { ok: false as const, error: r.message };
    } catch { return { ok: false as const, error: "Gagal menghubungi server. Muat ulang halaman." }; }
  }, [order.id]);
  const chatFiles = useMemo<ChatFiles>(() => ({
    uploadUrl: `/api/admin/shop-orders/${order.id}/files`,
    href: (id, dl) => `/api/shop/files/${id}${dl ? "?dl=1" : ""}`,
  }), [order.id]);
  const waText =
    order.status === "PERTANYAAN"
      ? `Halo ${order.customerName}, pertanyaanmu di EterShop sudah dibalas. Lihat balasannya di sini:\n${link}`
      : order.status === "KONSULTASI" || (order.status === "MENUNGGU_BAYAR" && order.paymentPlan === "CONSULT")
      ? `Halo ${order.customerName}, harga pesanan ${order.code} sudah ditentukan. Kamu bisa bayar (DP atau penuh) lewat link ini:\n${link}`
      : order.status === "MENUNGGU_PELUNASAN"
      ? `Halo ${order.customerName}, pesanan ${order.code} sudah siap. Silakan lunasi sisa ${formatRupiah(remaining)} di link ini untuk menerima hasilnya:\n${link}`
      : order.status === "SELESAI"
      ? `Halo ${order.customerName}, pesanan ${order.code} sudah selesai. Hasilnya bisa diambil di:\n${link}`
      : `Halo ${order.customerName}, ini link pesanan ${order.code} kamu di EterShop:\n${link}`;

  const act = (fn: () => Promise<{ ok: boolean; message?: string }>) => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await fn();
        if (res.ok) onDone(res.message ?? "Tersimpan.");
        else setError(res.message ?? "Gagal.");
      } catch {
        setError("Gagal menghubungi server. Kalau halaman ini lama terbuka, sesi admin mungkin berakhir: muat ulang lalu login lagi.");
      }
    });
  };

  return (
    <PixelDialog open onClose={onClose} labelledBy="od-title" className="w-full max-w-3xl" closeOnEscape={!isPending}>
      <div className="px-panel flex max-h-[92vh] flex-col">
        <div className="grass-top flex items-center justify-between gap-3 px-5 py-3 text-white">
          <h2 id="od-title" className="font-pixel text-xl">{order.code}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup detail" className="grid h-11 w-11 place-items-center hover:text-gold"><PixelIcon name="close" size={14} /></button>
        </div>
        <div className="space-y-6 overflow-y-auto p-5 pt-8 md:p-7 md:pt-9">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-chip font-sans text-xs font-bold ${STATUS_INFO[order.status]?.tone}`}>{STATUS_INFO[order.status]?.label}</span>
            <span className="px-chip bg-panel-2 font-sans text-xs font-bold">{PLAN_INFO[order.paymentPlan as PaymentPlan]?.short ?? order.paymentPlan}</span>
            <span className="text-xs text-ink-2">Dibuat {formatDate(new Date(order.createdAt))}</span>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="px-flat space-y-2 p-4 text-sm">
              <p className="font-pixel text-lg">Pembeli</p>
              <p className="font-bold">{order.customerName}</p>
              <p>WA: <a className="font-semibold text-grass-d underline" href={`https://wa.me/${order.whatsapp}`} target="_blank" rel="noopener noreferrer">+{order.whatsapp}</a></p>
              {order.discord && <p>Discord: <span className="font-semibold">{order.discord}</span></p>}
              {order.email && <p>Email: <a className="font-semibold text-grass-d underline" href={`mailto:${order.email}`}>{order.email}</a></p>}
              <a href={`https://wa.me/${order.whatsapp}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-sm mt-2 w-full"><PixelIcon name="chat" size={12} /> Kirim link ke pembeli</a>
              <button type="button" onClick={() => navigator.clipboard?.writeText(link)} className="px-btn px-btn-cream px-btn-sm w-full"><PixelIcon name="copy" size={12} /> Salin link pesanan</button>
            </section>
            <section className="px-flat space-y-2 p-4 text-sm">
              <p className="font-pixel text-lg">Tagihan</p>
              <div className="flex justify-between"><span className="text-ink-2">Total</span><span className="font-bold tabular">{formatRupiah(order.totalPrice)}</span></div>
              <div className="flex justify-between"><span className="text-ink-2">Dibayar</span><span className="font-bold tabular text-grass-d">{formatRupiah(order.paidAmount)}</span></div>
              <div className="flex justify-between"><span className="text-ink-2">Sisa</span><span className="font-extrabold tabular">{formatRupiah(remaining)}</span></div>
              {order.payments.length > 0 && (
                <ul className="mt-2 space-y-1 border-t-2 border-dashed border-ink/15 pt-2 text-xs">
                  {order.payments.map((p) => <li key={p.id} className="flex justify-between"><span>{PAY_KIND[p.kind] ?? p.kind} · {p.status === "PAID" ? "lunas" : p.status === "PENDING" ? "menunggu" : "kedaluwarsa"}</span><span className="tabular">{formatRupiah(p.amount)}</span></li>)}
                </ul>
              )}
            </section>
          </div>

          <OrderChat
            me="ADMIN"
            title={`Chat dengan ${order.customerName}`}
            load={loadChat}
            send={sendChat}
            files={chatFiles}
            intervalMs={4000}
            emptyHint="Belum ada pesan. Pesan pembeli juga masuk ke Telegram, dan bisa kamu balas dari sana."
          />

          <section className="px-flat p-4 text-sm">
            <p className="mb-2 font-pixel text-lg">Isi pesanan</p>
            <ul className="space-y-1">{order.items.map((i, k) => <li key={k} className="flex justify-between gap-3"><span>{i.title}{i.variant ? ` (${i.variant})` : ""} x{i.qty}</span><span className="tabular">{formatRupiah(i.unitPrice * i.qty)}</span></li>)}</ul>
            {order.voucherCode && <p className="mt-2 text-xs font-semibold text-grass-d">🎟️ Voucher {order.voucherCode} · -{formatRupiah(order.discount ?? 0)}</p>}
            {order.note && <><p className="mt-3 text-xs font-semibold text-ink-2">Catatan pembeli</p><p className="whitespace-pre-line">{order.note}</p></>}
          </section>

          {(order.status === "KONSULTASI" || order.status === "PERTANYAAN" || (order.status === "MENUNGGU_BAYAR" && order.paidAmount === 0)) && (
            <section className="px-flat space-y-3 bg-gold-l p-4">
              <p className="font-pixel text-lg">{order.status === "PERTANYAAN" ? "Cocok? Tentukan harga & jadikan pesanan" : order.status === "KONSULTASI" ? "Tentukan harga final" : "Ubah harga"}</p>
              <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                <div>
                  <label htmlFor="od-price" className="mb-1 block text-xs font-semibold">Harga (Rp)</label>
                  <input id="od-price" type="number" min={1000} value={price} onChange={(e) => setPrice(e.target.value)} className="px-input min-h-10 py-1.5" />
                </div>
                <div>
                  <label htmlFor="od-pmsg" className="mb-1 block text-xs font-semibold">Pesan untuk pembeli (opsional)</label>
                  <input id="od-pmsg" value={priceMsg} onChange={(e) => setPriceMsg(e.target.value)} placeholder="Contoh: termasuk 2x revisi, selesai 3 hari" className="px-input min-h-10 py-1.5" />
                </div>
              </div>
              <button type="button" disabled={isPending} onClick={() => act(() => setOrderPrice(order.id, Number(price), priceMsg))} className="px-btn px-btn-sm">Simpan harga</button>
            </section>
          )}

          <section className="space-y-3">
            <p className="font-pixel text-lg">Ubah status</p>
            <div className="flex flex-wrap gap-2">
              {(["DIPROSES", "MENUNGGU_PELUNASAN", "SELESAI", "DIBATALKAN"] as OrderStatus[]).map((s) => (
                <button key={s} type="button" disabled={isPending || order.status === s}
                  onClick={() => { if (s === "DIBATALKAN" && !confirm(`Batalkan ${order.code}?${order.paidAmount > 0 ? " Pembeli sudah membayar, ingat proses refund-nya." : ""}`)) return; act(() => updateOrderStatus(order.id, s)); }}
                  aria-pressed={order.status === s}
                  className={`px-btn px-btn-sm ${s === "DIBATALKAN" ? "px-btn-red" : order.status === s ? "px-btn-gold" : "px-btn-cream"}`}>
                  {STATUS_INFO[s].label}
                </button>
              ))}
            </div>
            <p className="text-xs text-ink-2">Pakai &ldquo;Menunggu pelunasan&rdquo; saat jasa DP sudah jadi. &ldquo;Selesai&rdquo; hanya bisa kalau sudah lunas.</p>
          </section>

          <section className="space-y-3">
            <div>
              <label htmlFor="od-amsg" className="mb-1 block text-sm font-semibold">Pesan untuk pembeli</label>
              <textarea id="od-amsg" rows={2} value={adminMessage} onChange={(e) => setAdminMessage(e.target.value)} placeholder="Tampil di halaman pesanan" className="px-input min-h-20 text-sm" />
            </div>
            <div>
              <label htmlFor="od-deliv" className="mb-1 block text-sm font-semibold">Hasil / link download</label>
              <textarea id="od-deliv" rows={2} value={delivery} onChange={(e) => setDelivery(e.target.value)} placeholder="Link Google Drive, IP server, kode Realms, dll. Baru terlihat setelah lunas." className="px-input min-h-20 text-sm" />
            </div>
            <button type="button" disabled={isPending} onClick={() => act(() => saveOrderNotes(order.id, adminMessage, delivery))} className="px-btn px-btn-sm">Simpan pesan & hasil</button>
          </section>

          {remaining > 0 && order.status !== "DIBATALKAN" && (
            <section className="px-flat space-y-2 p-4">
              <label htmlFor="od-manual" className="block text-sm font-semibold">Catat pembayaran di luar QRIS (tunai/transfer)</label>
              <div className="flex gap-3">
                <input id="od-manual" type="number" min={1} value={manual} onChange={(e) => setManual(e.target.value)} placeholder={String(remaining)} className="px-input min-h-10 py-1.5" />
                <button type="button" disabled={isPending || !manual} onClick={() => { if (confirm(`Catat pembayaran ${formatRupiah(Number(manual))}?`)) act(() => recordManualPayment(order.id, Number(manual))); }} className="px-btn px-btn-cream px-btn-sm shrink-0">Catat</button>
              </div>
            </section>
          )}

          <div aria-live="polite">
            {error && <p className="flex items-start gap-2 bg-redstone-l p-3 text-sm font-semibold text-redstone" style={{ boxShadow: "0 0 0 2px #B8322A" }}><PixelIcon name="alert" size={14} className="mt-0.5 shrink-0" /> {error}</p>}
          </div>
        </div>
      </div>
    </PixelDialog>
  );
}

export default function ShopOrdersClient({ orders, loadFailed, openCode, appUrl, telegramReady = false }: { orders: AdminOrder[]; loadFailed: boolean; openCode: string | null; appUrl: string; telegramReady?: boolean }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(() => orders.find((o) => o.code === openCode)?.id ?? null);
  const [message, setMessage] = useState<string | null>(null);

  const counts = useMemo(() => {
    const m: Record<string, number> = { all: orders.length };
    orders.forEach((o) => { m[o.status] = (m[o.status] ?? 0) + 1; });
    return m;
  }, [orders]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return orders.filter((o) => (filter === "all" || o.status === filter) && (!term || o.code.toLowerCase().includes(term) || o.customerName.toLowerCase().includes(term) || o.whatsapp.includes(term)));
  }, [orders, filter, q]);

  const unreadTotal = orders.reduce((n, o) => n + (o.unread ?? 0), 0);
  const needsAction = (counts.PERTANYAAN ?? 0) + (counts.KONSULTASI ?? 0) + (counts.DIPROSES ?? 0);
  const [tgBusy, startTg] = useTransition();
  const [tgMsg, setTgMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const tg = (fn: () => Promise<{ ok: boolean; message?: string }>) => startTg(async () => {
    try { const r = await fn(); setTgMsg({ ok: r.ok, text: r.message ?? (r.ok ? "Berhasil." : "Gagal.") }); }
    catch { setTgMsg({ ok: false, text: "Gagal menghubungi server." }); }
  });
  const openOrder = orders.find((o) => o.id === openId) ?? null;
  const revenue = orders.reduce((n, o) => n + o.paidAmount, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="px-title px-title-shadow text-3xl md:text-4xl">Pesanan Toko</h1>
        <p className="mt-1 max-w-2xl text-ink-2">Pesanan produk dan jasa Minecraft dari checkout website. Notifikasi pesanan baru dan pembayaran dikirim ke Telegram.</p>
      </div>

      <section className={`px-flat flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${telegramReady ? "bg-panel" : "bg-gold-l"}`} aria-label="Telegram">
        <div className="text-sm">
          <p className="font-pixel text-lg">Notifikasi Telegram</p>
          <p className="text-ink-2">{telegramReady ? "Aktifkan sekali supaya kamu bisa membalas chat pembeli dengan reply di Telegram." : "Belum aktif. Isi TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID di Vercel (lihat README), lalu redeploy."}</p>
          {tgMsg && <p className={`mt-1 font-semibold ${tgMsg.ok ? "text-grass-d" : "text-redstone"}`} role="status">{tgMsg.text}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={tgBusy || !telegramReady} onClick={() => tg(sendTelegramTest)} className="px-btn px-btn-cream px-btn-sm">Kirim tes</button>
          <button type="button" disabled={tgBusy || !telegramReady} onClick={() => tg(connectTelegramReplies)} className="px-btn px-btn-sm">Aktifkan balas dari Telegram</button>
        </div>
      </section>

      <div aria-live="polite">{message && <p className="flex items-start gap-2 bg-[#E8F5DF] p-3 text-sm font-semibold text-grass-d" style={{ boxShadow: "0 0 0 2px #2D6914" }}><PixelIcon name="check" size={14} className="mt-0.5" /> {message}</p>}</div>
      {loadFailed && <p className="px-flat bg-redstone-l p-4 text-sm text-redstone">Gagal memuat pesanan. Muat ulang halaman.</p>}

      <div className="grid grid-cols-2 gap-5 md:grid-cols-5">
        {[
          { label: "Perlu ditindak", value: String(needsAction), sprite: "torch" as const },
          { label: "Chat belum dibaca", value: String(unreadTotal), sprite: "potion" as const },
          { label: "Belum bayar", value: String(counts.MENUNGGU_BAYAR ?? 0), sprite: "chest" as const },
          { label: "Selesai", value: String(counts.SELESAI ?? 0), sprite: "chestGold" as const },
          { label: "Uang masuk", value: formatRupiah(revenue), sprite: "gold" as const },
        ].map((s) => (
          <div key={s.label} className="px-panel flex items-center gap-3 p-4">
            <span className="px-slot grid h-11 w-11 shrink-0 place-items-center"><Sprite name={s.sprite} size={28} /></span>
            <div><p className="text-xs text-ink-2">{s.label}</p><p className="text-xl font-extrabold tabular">{s.value}</p></div>
          </div>
        ))}
      </div>

      <div className="px-flat flex flex-col gap-4 bg-panel-2 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter status" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" onClick={() => setFilter(f.key)} aria-pressed={filter === f.key} className="px-slot flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap px-3 text-sm font-bold">
              {f.label} <span className="text-xs text-ink-2">{counts[f.key] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="relative lg:w-72">
          <label htmlFor="so-q" className="sr-only">Cari pesanan</label>
          <input id="so-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kode, nama, atau nomor WA" className="px-input min-h-10 py-1.5 pl-10 text-sm" />
          <PixelIcon name="search" size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2" />
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="px-panel flex flex-col items-center gap-3 px-6 py-14 text-center">
          <Sprite name="chestOpen" size={80} />
          <p className="font-pixel text-xl">Belum ada pesanan</p>
          <p className="max-w-md text-sm text-ink-2">Pesanan dari tombol Checkout dan Beli sekarang di Toko Minecraft akan muncul di sini.</p>
        </div>
      ) : visible.length === 0 ? (
        <p className="px-flat p-6 text-center text-sm text-ink-2">Tidak ada pesanan yang cocok.</p>
      ) : (
        <ul className="space-y-4">
          {visible.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => setOpenId(o.id)} className="px-panel grid w-full gap-3 p-4 text-left hover:bg-panel-2 md:grid-cols-[9rem_1fr_auto_auto] md:items-center">
                <span className="font-mono text-sm font-bold">{o.code}</span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2 truncate font-bold">{o.customerName}
                    {(o.unread ?? 0) > 0 && <span className="px-chip bg-redstone font-sans text-[11px] font-bold text-white"><PixelIcon name="chat" size={9} /> {o.unread} baru</span>}
                  </span>
                  <span className="block truncate text-xs text-ink-2">{o.items.map((i) => `${i.title}${i.variant ? ` (${i.variant})` : ""} x${i.qty}`).join(", ")}</span>
                </span>
                <span className="text-sm md:text-right">
                  <span className="block font-extrabold tabular">{formatRupiah(o.totalPrice)}</span>
                  <span className="block text-xs text-ink-2">dibayar {formatRupiah(o.paidAmount)}</span>
                </span>
                <span className={`px-chip w-fit font-sans text-xs font-bold ${STATUS_INFO[o.status]?.tone}`}>{STATUS_INFO[o.status]?.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {openOrder && (
        <OrderDetail
          order={openOrder}
          appUrl={appUrl}
          onClose={() => { setOpenId(null); router.refresh(); }}
          onDone={(msg) => { setMessage(msg); router.refresh(); }}
        />
      )}
    </div>
  );
}
