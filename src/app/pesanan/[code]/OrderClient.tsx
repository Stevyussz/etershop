"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHero } from "@/components/pixel/PageHero";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { ShopQrisModal, type ShopQris } from "@/components/payment/ShopQrisModal";
import { OrderChat, type ChatMsg, type ChatFiles } from "@/components/chat/OrderChat";
import { achievement } from "@/lib/toastStore";
import { saveOrderHistory } from "@/lib/orderHistory";
import { OrderReviews } from "@/components/review/OrderReviews";
import { formatRupiah, formatDate } from "@/lib/utils";
import { STATUS_INFO, PLAN_INFO, dpAmount, remainingOf, type OrderStatus, type PaymentPlan } from "@/lib/shopOrderStatus";

const WA = "6285175224481";

export interface OrderView {
  code: string;
  customerName: string;
  whatsapp: string;
  note: string | null;
  items: { productId?: string; title: string; variant: string | null; unitPrice: number; qty: number }[];
  subtotal: number;
  totalPrice: number;
  voucherCode?: string | null;
  discount?: number;
  paidAmount: number;
  paymentPlan: PaymentPlan;
  status: OrderStatus;
  adminMessage: string | null;
  deliveryNote: string | null;
  createdAt: string;
  payments: { id: string; kind: string; amount: number; status: string; paidAt: string | null }[];
}

const PAY_KIND: Record<string, string> = { FULL: "Pembayaran penuh", DP: "DP 50%", SETTLEMENT: "Pelunasan" };

export default function OrderClient({ order, token, autoPay }: { order: OrderView; token: string; autoPay: boolean }) {
  const router = useRouter();
  const [qris, setQris] = useState<ShopQris | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const autoOpened = useRef(false);

  const remaining = remainingOf(order);
  const fullyPaid = remaining <= 0 && order.totalPrice > 0;
  const info = STATUS_INFO[order.status] ?? STATUS_INFO.MENUNGGU_BAYAR;
  const closed = order.status === "SELESAI" || order.status === "DIBATALKAN";
  const isQuestion = order.status === "PERTANYAAN";
  const awaitingPrice = order.status === "KONSULTASI" || isQuestion;
  const canPay = !closed && !awaitingPrice && !fullyPaid;
  const dpOption = canPay && order.paidAmount === 0 && order.paymentPlan !== "FULL";
  const isSettlement = order.paidAmount > 0;

  const pay = useCallback(async (kind: "FULL" | "DP" | "SETTLEMENT") => {
    setError(null);
    setBusy(kind);
    try {
      const res = await fetch(`/api/shop/orders/${order.code}/pay`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: token, kind }) });
      const d = await res.json();
      if (!res.ok) setError(d.error || "Gagal membuat QRIS.");
      else if (d.snapUrl && !d.qrString) window.location.assign(d.snapUrl); // Midtrans payment page fallback
      else setQris(d);
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setBusy(null);
    }
  }, [order.code, token]);

  // Coming straight from checkout: open the QR right away
  useEffect(() => {
    if (!autoPay || autoOpened.current || !canPay) return;
    autoOpened.current = true;
    pay(order.paymentPlan === "DP" ? "DP" : "FULL");
    window.history.replaceState(null, "", `/pesanan/${order.code}?t=${token}`);
  }, [autoPay, canPay, pay, order.paymentPlan, order.code, token]);

  // Back from the Midtrans payment page (?order_id=ETR-XXXXXX-P1): check that payment until it settles
  useEffect(() => {
    const pid = new URLSearchParams(window.location.search).get("order_id");
    if (!pid || !pid.startsWith(order.code) || token === "preview") return;
    window.history.replaceState(null, "", `/pesanan/${order.code}?t=${token}`);
    let tries = 0;
    const t = setInterval(async () => {
      tries++;
      try {
        const r = await fetch(`/api/shop/payments/${encodeURIComponent(pid)}?t=${token}&_=${Date.now()}`, { cache: "no-store" });
        const d = r.ok ? await r.json() : null;
        if (d?.status === "PAID") { clearInterval(t); achievement({ title: "Pembayaran diterima!", detail: order.code, sprite: "chestGold" }); router.refresh(); }
        else if (d?.status === "EXPIRED" || d?.status === "FAILED" || tries > 40) clearInterval(t);
      } catch {}
    }, 3000);
    return () => clearInterval(t);
  }, [order.code, token, router]);

  // Refresh status in the background while the order is open
  useEffect(() => {
    if (closed || qris) return;
    const t = setInterval(() => router.refresh(), 20000);
    return () => clearInterval(t);
  }, [closed, qris, router]);

  // Remember this link on the buyer's device (shown on the Lacak Pesanan page)
  useEffect(() => {
    if (token === "preview") return;
    const first = order.items[0];
    const label = first ? `${first.title}${order.items.length > 1 ? ` +${order.items.length - 1}` : ""}` : "Pertanyaan umum";
    saveOrderHistory({ code: order.code, token, label: isQuestion ? `Pertanyaan: ${label}` : label, status: order.status });
  }, [order.code, order.items, order.status, token, isQuestion]);

  const chatFiles = useMemo<ChatFiles>(() => ({
    uploadUrl: `/api/shop/orders/${order.code}/files`,
    fields: { t: token },
    href: (id, dl) => `/api/shop/files/${id}?t=${encodeURIComponent(token)}${dl ? "&dl=1" : ""}`,
  }), [order.code, token]);
  const loadChat = useCallback(async (): Promise<ChatMsg[] | null> => {
    try {
      const res = await fetch(`/api/shop/orders/${order.code}/messages?t=${token}&_=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return null;
      return (await res.json()).messages as ChatMsg[];
    } catch { return null; }
  }, [order.code, token]);

  const sendChat = useCallback(async (body: string) => {
    const res = await fetch(`/api/shop/orders/${order.code}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: token, body }) });
    const d = await res.json().catch(() => ({}));
    return res.ok ? { ok: true as const, message: d.message as ChatMsg } : { ok: false as const, error: d.error || "Pesan gagal terkirim." };
  }, [order.code, token]);

  const link = typeof window !== "undefined" ? `${window.location.origin}/pesanan/${order.code}?t=${token}` : "";
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  };

  const steps = [
    { label: isQuestion ? "Bertanya" : order.paymentPlan === "CONSULT" ? "Konsultasi" : "Dipesan", done: true },
    { label: order.paidAmount > 0 && !fullyPaid ? "DP dibayar" : "Dibayar", done: order.paidAmount > 0 },
    { label: "Dikerjakan", done: ["DIPROSES", "MENUNGGU_PELUNASAN", "SELESAI"].includes(order.status) && order.paidAmount > 0 },
    { label: "Selesai", done: order.status === "SELESAI" },
  ];
  const progress = order.status === "DIBATALKAN" ? 0 : steps.filter((s) => s.done).length;

  return (
    <div>
      <PageHero kicker={`Pesanan ${order.code}`} icon="scroll" title={info.label} sprites={order.status === "SELESAI" ? ["chestGold", "diamond"] : ["chest", "torch"]}>
        {info.hint}
      </PageHero>

      <div className="container mx-auto px-4 pt-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-8">
            {/* Quest progress */}
            <section className="px-panel p-5" aria-label="Progres pesanan">
              <div className={`px-bar ${order.status === "DIBATALKAN" ? "" : "px-bar-gold"}`} role="progressbar" aria-valuemin={0} aria-valuemax={4} aria-valuenow={progress}>
                <span style={{ width: `${(progress / 4) * 100}%` }} />
              </div>
              <ol className="mt-3 grid grid-cols-4 gap-2 text-xs sm:text-sm">
                {steps.map((s) => (
                  <li key={s.label} className={`flex items-center gap-1.5 ${s.done ? "font-semibold text-grass-d" : "text-ink-2"}`}>
                    <PixelIcon name={s.done ? "check" : "chevron"} rotate={s.done ? 0 : 270} size={10} /> {s.label}
                  </li>
                ))}
              </ol>
            </section>

            {order.adminMessage && (
              <section className="px-flat flex gap-3 bg-[#DDF0F7] p-4" aria-label="Pesan dari admin">
                <PixelIcon name="chat" size={18} className="mt-0.5 shrink-0 text-diamond-d" />
                <div><p className="font-pixel text-lg">Pesan dari admin</p><p className="whitespace-pre-line text-sm">{order.adminMessage}</p></div>
              </section>
            )}

            {order.deliveryNote && fullyPaid && (
              <section className="px-panel bg-[#E8F5DF] p-5" aria-labelledby="delivery">
                <h2 id="delivery" className="flex items-center gap-2 font-pixel text-xl"><Sprite name="chestGold" size={24} /> Hasil pesananmu</h2>
                <p className="mt-2 whitespace-pre-line break-words text-sm">
                  {order.deliveryNote.split(/(https?:\/\/\S+)/g).map((part, i) =>
                    /^https?:\/\//.test(part) ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="font-semibold text-grass-d underline underline-offset-2">{part}</a> : part
                  )}
                </p>
              </section>
            )}
            {order.deliveryNote && !fullyPaid && (
              <p className="px-flat bg-gold-l p-4 text-sm">Hasil sudah disiapkan admin. Lunasi sisa pembayaran untuk membukanya.</p>
            )}

            {order.status === "SELESAI" && order.items.length > 0 && (
              <OrderReviews code={order.code} token={token} items={order.items.map((i) => ({ productId: i.productId ?? "", title: i.title, variant: i.variant }))} />
            )}

            <OrderChat
              me="BUYER"
              title="Chat dengan admin"
              load={loadChat}
              send={sendChat}
              files={chatFiles}
              emptyHint={awaitingPrice ? "Ceritakan detail tambahan atau kirim gambar referensi di sini. Admin membalas di chat ini." : "Ada pertanyaan soal pesanan ini? Tulis di sini, admin membalas di chat ini."}
              disabled={order.status === "DIBATALKAN"}
              disabledHint="Pesanan dibatalkan. Hubungi admin lewat WhatsApp kalau ada pertanyaan."
            />

            {!(isQuestion && order.items.length === 0) && <section className="px-panel p-5 md:p-7" aria-labelledby="items">
              <h2 id="items" className="mb-4 font-pixel text-xl">{isQuestion ? "Produk yang ditanyakan" : "Isi pesanan"}</h2>
              <ul className="space-y-3 text-sm">
                {order.items.map((i, idx) => (
                  <li key={idx} className="flex justify-between gap-3 border-b-2 border-dashed border-ink/15 pb-3">
                    <span><span className="block font-semibold">{i.title}</span><span className="text-ink-2">{i.variant ? `Varian ${i.variant} · ` : ""}x{i.qty} · {formatRupiah(i.unitPrice)}</span></span>
                    <span className="shrink-0 font-bold tabular">{formatRupiah(i.unitPrice * i.qty)}</span>
                  </li>
                ))}
              </ul>
              {order.note && (
                <div className="mt-4"><p className="text-xs font-semibold text-ink-2">Catatanmu</p><p className="whitespace-pre-line text-sm">{order.note}</p></div>
              )}
              <p className="mt-4 text-xs text-ink-2">{isQuestion ? "Ditanyakan" : "Dipesan"} {formatDate(new Date(order.createdAt))} atas nama {order.customerName}</p>
            </section>}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:h-fit">
            <section className="px-panel bg-gold-l p-5" aria-labelledby="paybox">
              <h2 id="paybox" className="font-pixel text-2xl">Pembayaran</h2>
              {!isQuestion && <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-ink-2">Cara bayar</dt><dd className="font-semibold">{PLAN_INFO[order.paymentPlan]?.short}</dd></div>
                {order.voucherCode && (order.discount ?? 0) > 0 ? (
                  <div className="flex justify-between"><dt className="flex items-center gap-1.5 text-ink-2"><PixelIcon name="tag" size={12} /> Voucher <span className="font-mono font-bold text-grass-d">{order.voucherCode}</span></dt><dd className="font-bold tabular text-grass-d">-{formatRupiah(order.discount!)}</dd></div>
                ) : order.totalPrice !== order.subtotal && <div className="flex justify-between"><dt className="text-ink-2">Harga awal</dt><dd className="tabular line-through">{formatRupiah(order.subtotal)}</dd></div>}
                <div className="flex justify-between"><dt className="text-ink-2">{awaitingPrice ? "Estimasi" : "Total"}</dt><dd className="font-bold tabular">{formatRupiah(order.totalPrice)}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-2">Sudah dibayar</dt><dd className="font-bold tabular text-grass-d">{formatRupiah(order.paidAmount)}</dd></div>
                <div className="flex items-end justify-between border-t-[3px] border-dashed border-ink/30 pt-3"><dt className="font-pixel text-lg">Sisa</dt><dd className="text-3xl font-extrabold tabular">{formatRupiah(remaining)}</dd></div>
              </dl>}

              <div aria-live="polite">{error && <p role="alert" className="mt-4 bg-redstone-l p-3 text-sm font-semibold text-redstone" style={{ boxShadow: "0 0 0 2px #B8322A" }}>{error}</p>}</div>

              {isQuestion && (
                <p className="mt-4 flex gap-2 text-sm"><PixelIcon name="chat" size={14} className="mt-0.5 shrink-0" /> Belum ada tagihan. Kalau sudah cocok, admin akan menentukan harga di sini dan kamu bisa bayar lewat QRIS (DP atau penuh).</p>
              )}
              {order.status === "KONSULTASI" && (
                <p className="mt-4 flex gap-2 text-sm"><PixelIcon name="clock" size={14} className="mt-0.5 shrink-0" /> Admin akan menentukan harga final. Halaman ini otomatis diperbarui; kamu juga akan dihubungi lewat WhatsApp.</p>
              )}
              {canPay && (
                <div className="mt-5 space-y-3">
                  {dpOption && (
                    <button type="button" onClick={() => pay("DP")} disabled={!!busy} className="px-btn w-full">
                      {busy === "DP" ? "Membuat QR..." : <>Bayar DP <span className="font-sans font-extrabold tabular">{formatRupiah(Math.min(remaining, dpAmount(order.totalPrice)))}</span></>}
                    </button>
                  )}
                  <button type="button" onClick={() => pay(isSettlement ? "SETTLEMENT" : "FULL")} disabled={!!busy} className={`px-btn w-full ${dpOption ? "px-btn-cream" : ""}`}>
                    {busy === "FULL" || busy === "SETTLEMENT" ? "Membuat QR..." : <><PixelIcon name="qr" size={16} /> {isSettlement ? "Lunasi" : "Bayar penuh"} <span className="font-sans font-extrabold tabular">{formatRupiah(remaining)}</span></>}
                  </button>
                </div>
              )}
              {fullyPaid && !closed && <p className="mt-4 flex gap-2 text-sm font-semibold text-grass-d"><PixelIcon name="check" size={14} className="mt-0.5" /> Lunas. Admin sedang menyiapkan pesananmu.</p>}
            </section>

            {order.payments.length > 0 && (
              <section className="px-flat p-4" aria-labelledby="payhist">
                <h2 id="payhist" className="mb-3 font-pixel text-lg">Riwayat bayar</h2>
                <ul className="space-y-2 text-sm">
                  {order.payments.map((p) => (
                    <li key={p.id} className="flex justify-between gap-3">
                      <span>{PAY_KIND[p.kind] ?? p.kind}<span className="block text-xs text-ink-2">{p.status === "PAID" ? `Lunas ${p.paidAt ? formatDate(new Date(p.paidAt)) : ""}` : p.status === "PENDING" ? "Menunggu" : "Kedaluwarsa"}</span></span>
                      <span className={`font-bold tabular ${p.status === "PAID" ? "text-grass-d" : "text-ink-2"}`}>{formatRupiah(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="px-flat space-y-3 p-4">
              <p className="text-sm font-semibold">Simpan link pesanan ini</p>
              <p className="text-xs text-ink-2">Dipakai untuk bayar, cek status, dan mengambil hasil. Jangan bagikan ke orang lain.</p>
              <button type="button" onClick={copyLink} className="px-btn px-btn-cream px-btn-sm w-full"><PixelIcon name={copied ? "check" : "copy"} size={12} /> <span aria-live="polite">{copied ? "Link disalin" : "Salin link pesanan"}</span></button>
              <a href={`https://wa.me/${WA}?text=${encodeURIComponent(`Halo EterShop, saya mau tanya pesanan ${order.code}.`)}`} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-sm w-full"><PixelIcon name="chat" size={12} /> Tanya admin</a>
              <Link href="/shop" className="block text-center text-sm text-ink-2 underline underline-offset-4 hover:text-ink">Belanja lagi</Link>
            </section>
          </aside>
        </div>
      </div>

      {qris && (
        <ShopQrisModal
          qris={qris}
          token={token}
          onClose={() => { setQris(null); router.refresh(); }}
          onPaid={() => { setQris(null); achievement({ title: "Pembayaran diterima", detail: order.code, sprite: "chestGold" }); router.refresh(); }}
        />
      )}
    </div>
  );
}
