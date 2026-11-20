"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { failOrder, manualProcessOrder } from "../actions";
import { formatDate, formatRupiah } from "@/lib/utils";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { PixelDialog } from "@/components/pixel/PixelDialog";
import PremiumInvoice from "@/components/shared/PremiumInvoice";

export interface AdminTopupTx {
  id: string;
  orderId: string;
  gameId: string;
  zoneId: string | null;
  sku: string;
  productName: string;
  price: number;
  cost: number;
  discount: number;
  voucherCode: string | null;
  status: string;
  digiflazzNote: string | null;
  refundStatus: string | null;
  createdAt: string;
  updatedAt: string;
}

const STATUS_BADGE: Record<string, { label: string; tone: string }> = {
  SUCCESS: { label: "Sukses", tone: "bg-[#E8F5DF] text-grass-d" },
  PAID: { label: "Dibayar / Proses", tone: "bg-[#DDF0F7] text-diamond-d" },
  PENDING: { label: "Menunggu Bayar", tone: "bg-gold-l text-gold-d" },
  FAILED: { label: "Gagal", tone: "bg-redstone-l text-redstone" },
  EXPIRED: { label: "Kadaluarsa", tone: "bg-slot text-ink-2" },
};

const FILTER_TABS = ["ALL", "PAID", "PENDING", "SUCCESS", "FAILED", "EXPIRED"] as const;

export default function TransactionsClient({
  initialTransactions,
  loadFailed = false,
}: {
  initialTransactions: AdminTopupTx[];
  loadFailed?: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [rescuing, setRescuing] = useState(false);

  const [invoiceTx, setInvoiceTx] = useState<AdminTopupTx | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: "process" | "fail" | "rescue";
    orderId?: string;
    label: string;
  } | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: initialTransactions.length, SUCCESS: 0, PAID: 0, PENDING: 0, FAILED: 0, EXPIRED: 0 };
    for (const tx of initialTransactions) {
      map[tx.status] = (map[tx.status] ?? 0) + 1;
    }
    return map;
  }, [initialTransactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialTransactions.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.orderId.toLowerCase().includes(q) ||
        t.gameId.toLowerCase().includes(q) ||
        t.productName.toLowerCase().includes(q) ||
        t.sku.toLowerCase().includes(q)
      );
    });
  }, [initialTransactions, statusFilter, search]);

  const executeConfirmedAction = () => {
    if (!confirmAction) return;

    if (confirmAction.type === "rescue") {
      setRescuing(true);
      fetch("/api/admin/rescue-stuck", { method: "POST" })
        .then(async (res) => {
          const body = (await res.json().catch(() => ({}))) as { message?: string; error?: string; rescued?: number };
          setMsg({
            ok: res.ok,
            message: res.ok
              ? body.message || `Rescue selesai (${body.rescued ?? 0} transaksi diperiksa).`
              : body.error || "Gagal menjalankan rescue.",
          });
          if (res.ok) router.refresh();
        })
        .catch(() => {
          setMsg({ ok: false, message: "Gagal menghubungi endpoint rescue." });
        })
        .finally(() => {
          setRescuing(false);
          setConfirmAction(null);
        });
      return;
    }

    const orderId = confirmAction.orderId;
    if (!orderId) return;
    const actionType = confirmAction.type;

    startTransition(async () => {
      const res =
        actionType === "process" ? await manualProcessOrder(orderId) : await failOrder(orderId);
      setConfirmAction(null);
      setMsg(res);
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-2">Riwayat Top-Up</p>
          <h1 className="mt-1 font-display text-[22px] sm:text-[26px] leading-[1.3] text-ink">
            Transaksi Top-Up Game
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Pantau status pembayaran Midtrans, SN Digiflazz, refund otomatis, serta eksekusi ulang pesanan yang nyangkut.
          </p>
        </div>

        <button
          type="button"
          disabled={rescuing || isPending}
          onClick={() =>
            setConfirmAction({
              type: "rescue",
              label: "Cek semua transaksi berstatus PAID yang belum mendapat kepastian dari Digiflazz?",
            })
          }
          className="px-btn px-btn-gold"
        >
          <PixelIcon name="refresh" size={14} className={rescuing ? "animate-spin" : ""} />
          Rescue Transaksi Stuck
        </button>
      </div>

      {loadFailed && (
        <div role="status" className="px-flat bg-redstone-l text-redstone px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <PixelIcon name="warning" size={14} />
          Gagal memuat transaksi dari database.
        </div>
      )}

      {msg && (
        <div
          role="status"
          className={`px-flat px-4 py-3 text-sm font-semibold flex items-center justify-between gap-3 ${
            msg.ok ? "bg-[#E8F5DF] text-grass-d" : "bg-redstone-l text-redstone"
          }`}
        >
          <span className="flex items-center gap-2">
            <PixelIcon name={msg.ok ? "check" : "warning"} size={14} />
            {msg.message}
          </span>
          <button type="button" onClick={() => setMsg(null)} className="text-xs underline">
            Tutup
          </button>
        </div>
      )}

      <div className="px-flat p-4 space-y-3">
        <div className="relative">
          <PixelIcon name="search" size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari Order ID, Game ID, produk, atau SKU..."
            className="px-input w-full pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={statusFilter === tab}
              onClick={() => setStatusFilter(tab)}
              className="px-slot px-3 py-1.5 text-xs font-bold"
            >
              {tab === "ALL" ? "Semua" : STATUS_BADGE[tab]?.label ?? tab} ({counts[tab] ?? 0})
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-panel p-8 bg-card text-center">
          <p className="text-sm font-semibold text-ink">Tidak ada transaksi ditemukan.</p>
        </div>
      ) : (
        <div className="px-panel bg-card overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-[#8C6D46] bg-slot text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2">
                <th className="p-3">Order &amp; Waktu</th>
                <th className="p-3">Produk &amp; Tujuan</th>
                <th className="p-3">Harga</th>
                <th className="p-3">Status &amp; SN</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#8C6D46]/30">
              {filtered.map((tx) => {
                const st = STATUS_BADGE[tx.status] ?? { label: tx.status, tone: "bg-slot text-ink-2" };
                const canRetry = ["PAID", "PENDING", "FAILED"].includes(tx.status);
                const canFail = ["PAID", "PENDING"].includes(tx.status);

                return (
                  <tr key={tx.id} className="hover:bg-cream/60">
                    <td className="p-3 align-top">
                      <p className="font-mono text-xs font-bold text-ink">{tx.orderId}</p>
                      <p className="text-[11px] text-ink-2 mt-0.5">{formatDate(tx.createdAt)}</p>
                      {tx.voucherCode && (
                        <span className="px-chip bg-gold-l text-gold-d mt-1">
                          Voucher: {tx.voucherCode}
                        </span>
                      )}
                    </td>
                    <td className="p-3 align-top">
                      <p className="font-semibold text-ink">{tx.productName}</p>
                      <p className="font-mono text-xs text-ink-2 mt-0.5">
                        ID: {tx.gameId}{tx.zoneId ? ` (${tx.zoneId})` : ""} · {tx.sku}
                      </p>
                    </td>
                    <td className="p-3 align-top font-mono">
                      <p className="text-xs font-bold text-ink">{formatRupiah(tx.price)}</p>
                      <p className="text-[11px] text-ink-2">Modal {formatRupiah(tx.cost)}</p>
                    </td>
                    <td className="p-3 align-top max-w-[260px]">
                      <div className="flex flex-wrap gap-1">
                        <span className={`px-chip ${st.tone}`}>{st.label}</span>
                        {tx.refundStatus && (
                          <span className="px-chip bg-[#DDF0F7] text-diamond-d">
                            Refund: {tx.refundStatus}
                          </span>
                        )}
                      </div>
                      {tx.digiflazzNote && (
                        <p className="mt-1 text-[11px] font-mono text-ink-2 break-words">
                          {tx.digiflazzNote}
                        </p>
                      )}
                    </td>
                    <td className="p-3 align-top text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInvoiceTx(tx)}
                          className="px-btn px-btn-cream px-btn-sm"
                        >
                          Struk
                        </button>
                        {canRetry && (
                          <button
                            type="button"
                            disabled={isPending || rescuing}
                            onClick={() =>
                              setConfirmAction({
                                type: "process",
                                orderId: tx.orderId,
                                label: `Cek status ke Digiflazz atau proses ulang top-up untuk ${tx.orderId} (${tx.productName})?`,
                              })
                            }
                            className="px-btn px-btn-sm"
                          >
                            Proses Ulang
                          </button>
                        )}
                        {canFail && (
                          <button
                            type="button"
                            disabled={isPending || rescuing}
                            onClick={() =>
                              setConfirmAction({
                                type: "fail",
                                orderId: tx.orderId,
                                label: `Tandai pesanan ${tx.orderId} sebagai GAGAL (tidak memanggil Digiflazz)?`,
                              })
                            }
                            className="px-btn px-btn-red px-btn-sm"
                          >
                            Gagalkan
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PixelDialog
        open={Boolean(invoiceTx)}
        onClose={() => setInvoiceTx(null)}
        labelledBy="tx-invoice-title"
        className="w-full max-w-2xl"
      >
        <div className="px-panel bg-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 id="tx-invoice-title" className="font-display text-sm text-ink">
              Detail Struk {invoiceTx?.orderId}
            </h2>
            <button
              type="button"
              onClick={() => setInvoiceTx(null)}
              className="px-btn px-btn-cream px-btn-icon"
              aria-label="Tutup dialog"
            >
              <PixelIcon name="close" size={14} />
            </button>
          </div>
          {invoiceTx && <PremiumInvoice transaction={invoiceTx} />}
        </div>
      </PixelDialog>

      <PixelDialog
        open={Boolean(confirmAction)}
        onClose={() => !(isPending || rescuing) && setConfirmAction(null)}
        labelledBy="tx-confirm-title"
        className="w-full max-w-md"
      >
        <div className="px-panel bg-card p-5 space-y-4">
          <h2 id="tx-confirm-title" className="font-display text-sm text-ink">
            Konfirmasi Tindakan
          </h2>
          <p className="text-xs text-ink-2 leading-relaxed">{confirmAction?.label}</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              disabled={isPending || rescuing}
              className="px-btn px-btn-cream"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={executeConfirmedAction}
              disabled={isPending || rescuing}
              className={`px-btn ${confirmAction?.type === "fail" ? "px-btn-red" : ""}`}
            >
              <PixelIcon name="check" size={14} />
              {isPending || rescuing ? "Memproses..." : "Ya, Lanjutkan"}
            </button>
          </div>
        </div>
      </PixelDialog>
    </div>
  );
}
