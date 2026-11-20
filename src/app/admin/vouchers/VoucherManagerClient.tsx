"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteVoucher,
  upsertVoucher,
  type SerializedVoucher,
  type VoucherInput,
} from "./voucher-actions";
import { formatDate, formatRupiah } from "@/lib/utils";
import { useNow } from "@/components/product/PromoFx";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { PixelDialog } from "@/components/pixel/PixelDialog";

const SCOPE_LABELS: Record<string, { label: string; tone: string }> = {
  TOPUP: { label: "Top-Up Game", tone: "bg-[#DDF0F7] text-diamond-d" },
  SHOP: { label: "Toko Minecraft", tone: "bg-[#E8F5DF] text-grass-d" },
  ALL: { label: "Semua Layanan", tone: "bg-gold-l text-gold-d" },
};

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function VoucherManagerClient({
  initialVouchers,
}: {
  initialVouchers: SerializedVoucher[];
}) {
  const router = useRouter();
  const now = useNow(60000);
  const [vouchers, setVouchers] = useState<SerializedVoucher[]>(initialVouchers);
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [code, setCode] = useState("");
  const [scope, setScope] = useState<"TOPUP" | "SHOP" | "ALL">("ALL");
  const [discountType, setDiscountType] = useState<"FIXED" | "PERCENT">("FIXED");
  const [discountValue, setDiscountValue] = useState("5000");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [minPurchase, setMinPurchase] = useState("0");
  const [usageLimit, setUsageLimit] = useState("-1");
  const [expiryDate, setExpiryDate] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [confirmDelete, setConfirmDelete] = useState<SerializedVoucher | null>(null);

  const openNew = () => {
    setEditingId(undefined);
    setCode("");
    setScope("ALL");
    setDiscountType("FIXED");
    setDiscountValue("5000");
    setMaxDiscount("");
    setMinPurchase("0");
    setUsageLimit("-1");
    setExpiryDate("");
    setIsActive(true);
    setMsg(null);
    setEditorOpen(true);
  };

  const openEdit = (v: SerializedVoucher) => {
    setEditingId(v.id);
    setCode(v.code);
    setScope((["TOPUP", "SHOP", "ALL"].includes(v.scope) ? v.scope : "TOPUP") as "TOPUP" | "SHOP" | "ALL");
    setDiscountType(v.discountType === "PERCENT" ? "PERCENT" : "FIXED");
    setDiscountValue(String(v.discountValue));
    setMaxDiscount(v.maxDiscount ? String(v.maxDiscount) : "");
    setMinPurchase(String(v.minPurchase));
    setUsageLimit(String(v.usageLimit));
    setExpiryDate(toDateTimeLocal(v.expiryDate));
    setIsActive(v.isActive);
    setMsg(null);
    setEditorOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: VoucherInput = {
      id: editingId,
      code: code.trim().toUpperCase(),
      scope,
      discountType,
      discountValue: Number(discountValue),
      maxDiscount: discountType === "PERCENT" && maxDiscount ? Number(maxDiscount) : null,
      minPurchase: Number(minPurchase) || 0,
      usageLimit: Number(usageLimit),
      expiryDate: expiryDate ? new Date(expiryDate).toISOString() : null,
      isActive,
    };

    startTransition(async () => {
      const res = await upsertVoucher(payload);
      setMsg(res);
      if (res.ok) {
        setEditorOpen(false);
        router.refresh();
        // Also optimistically reload local copy via full refresh fallback
        window.setTimeout(() => window.location.reload(), 150);
      }
    });
  };

  const handleQuickToggle = (v: SerializedVoucher) => {
    startTransition(async () => {
      const res = await upsertVoucher({
        id: v.id,
        code: v.code,
        scope: v.scope,
        discountType: v.discountType,
        discountValue: v.discountValue,
        maxDiscount: v.maxDiscount,
        minPurchase: v.minPurchase,
        usageLimit: v.usageLimit,
        expiryDate: v.expiryDate,
        isActive: !v.isActive,
      });
      setMsg(res);
      if (res.ok) {
        setVouchers((prev) =>
          prev.map((item) => (item.id === v.id ? { ...item, isActive: !v.isActive } : item))
        );
      }
    });
  };

  const executeDelete = () => {
    if (!confirmDelete) return;
    const id = confirmDelete.id;
    startTransition(async () => {
      const res = await deleteVoucher(id);
      setMsg(res);
      setConfirmDelete(null);
      if (res.ok) {
        setVouchers((prev) => prev.filter((item) => item.id !== id));
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-2">Promosi</p>
          <h1 className="mt-1 font-display text-[22px] sm:text-[26px] leading-[1.3] text-ink">
            Voucher Diskon ({vouchers.length})
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Buat kode promo potongan harga tetap atau persentase untuk Top-Up Game, Toko Minecraft, atau keduanya.
          </p>
        </div>
        <button type="button" onClick={openNew} className="px-btn">
          <PixelIcon name="plus" size={14} />
          Buat Voucher
        </button>
      </div>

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

      {vouchers.length === 0 ? (
        <div className="px-panel p-8 bg-card text-center space-y-3">
          <p className="text-sm font-semibold text-ink">Belum ada voucher promo.</p>
          <button type="button" onClick={openNew} className="px-btn">
            <PixelIcon name="plus" size={14} />
            Tambah Voucher Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vouchers.map((v) => {
            const scopeInfo = SCOPE_LABELS[v.scope] ?? { label: v.scope, tone: "bg-slot text-ink-2" };
            const expired = Boolean(v.expiryDate && now != null && new Date(v.expiryDate).getTime() <= now);
            const quotaFull = v.usageLimit > 0 && v.usedCount >= v.usageLimit;

            return (
              <article key={v.id} className="px-panel p-4 bg-card flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-base font-bold text-ink tracking-wider bg-slot px-2.5 py-1 border-2 border-[#8C6D46]">
                      {v.code}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <span className={`px-chip ${scopeInfo.tone}`}>{scopeInfo.label}</span>
                      <span
                        className={`px-chip ${
                          !v.isActive
                            ? "bg-slot text-ink-2"
                            : expired || quotaFull
                            ? "bg-redstone-l text-redstone"
                            : "bg-[#E8F5DF] text-grass-d"
                        }`}
                      >
                        {!v.isActive ? "Mati" : expired ? "Kadaluarsa" : quotaFull ? "Kuota Habis" : "Aktif"}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm font-bold text-ink">
                    Diskon{" "}
                    {v.discountType === "PERCENT"
                      ? `${v.discountValue}%${v.maxDiscount ? ` (maks ${formatRupiah(v.maxDiscount)})` : ""}`
                      : formatRupiah(v.discountValue)}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-xs text-ink-2 pt-1">
                    <div>
                      <span>Min. Belanja:</span>
                      <p className="font-mono font-semibold text-ink">{formatRupiah(v.minPurchase)}</p>
                    </div>
                    <div>
                      <span>Pemakaian:</span>
                      <p className="font-mono font-semibold text-ink">
                        {v.usedCount} / {v.usageLimit === -1 ? "Tak terbatas" : v.usageLimit}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <span>Berlaku s/d:</span>
                      <p className="font-semibold text-ink">
                        {v.expiryDate ? formatDate(v.expiryDate) : "Selamanya"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t-2 border-dashed border-[#8C6D46]/30">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleQuickToggle(v)}
                    className={`px-btn px-btn-sm ${v.isActive ? "px-btn-cream" : ""}`}
                  >
                    {v.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => openEdit(v)}
                      className="px-btn px-btn-cream px-btn-sm"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setConfirmDelete(v)}
                      className="px-btn px-btn-red px-btn-sm"
                    >
                      <PixelIcon name="trash" size={12} />
                      Hapus
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PixelDialog
        open={editorOpen}
        onClose={() => !isPending && setEditorOpen(false)}
        labelledBy="voucher-editor-title"
        className="w-full max-w-lg"
      >
        <div className="px-panel bg-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h2 id="voucher-editor-title" className="font-display text-sm text-ink">
              {editingId ? `Edit Voucher ${code}` : "Buat Voucher Baru"}
            </h2>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              disabled={isPending}
              className="px-btn px-btn-cream px-btn-icon"
              aria-label="Tutup dialog"
            >
              <PixelIcon name="close" size={14} />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="v-code" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                  Kode Voucher
                </label>
                <input
                  id="v-code"
                  type="text"
                  maxLength={30}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="ETERHEMAT"
                  className="px-input w-full font-mono uppercase"
                  required
                />
              </div>
              <div>
                <label htmlFor="v-scope" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                  Berlaku Untuk
                </label>
                <select
                  id="v-scope"
                  value={scope}
                  onChange={(e) => setScope(e.target.value as "TOPUP" | "SHOP" | "ALL")}
                  className="px-input w-full"
                >
                  <option value="ALL">Semua (Top-Up &amp; Toko)</option>
                  <option value="TOPUP">Khusus Top-Up Game</option>
                  <option value="SHOP">Khusus Toko Minecraft</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="v-type" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                  Tipe Diskon
                </label>
                <select
                  id="v-type"
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as "FIXED" | "PERCENT")}
                  className="px-input w-full"
                >
                  <option value="FIXED">Potongan Nominal (Rp)</option>
                  <option value="PERCENT">Persentase (%)</option>
                </select>
              </div>
              <div>
                <label htmlFor="v-val" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                  {discountType === "PERCENT" ? "Persentase (1-100)" : "Nominal Potongan (Rp)"}
                </label>
                <input
                  id="v-val"
                  type="number"
                  min={1}
                  max={discountType === "PERCENT" ? 100 : undefined}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="px-input w-full font-mono"
                  required
                />
              </div>
            </div>

            {discountType === "PERCENT" && (
              <div>
                <label htmlFor="v-max" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                  Maksimal Diskon (Rp, opsional)
                </label>
                <input
                  id="v-max"
                  type="number"
                  min={0}
                  value={maxDiscount}
                  onChange={(e) => setMaxDiscount(e.target.value)}
                  placeholder="Kosongkan bila tanpa batas"
                  className="px-input w-full font-mono"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="v-min" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                  Min. Belanja (Rp)
                </label>
                <input
                  id="v-min"
                  type="number"
                  min={0}
                  value={minPurchase}
                  onChange={(e) => setMinPurchase(e.target.value)}
                  className="px-input w-full font-mono"
                />
              </div>
              <div>
                <label htmlFor="v-limit" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                  Kuota Pakai (-1 = Bebas)
                </label>
                <input
                  id="v-limit"
                  type="number"
                  min={-1}
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value)}
                  className="px-input w-full font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="v-exp" className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-2 mb-1.5">
                Kadaluarsa (Opsional)
              </label>
              <input
                id="v-exp"
                type="datetime-local"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="px-input w-full font-mono"
              />
            </div>

            <label className="px-flat p-3 flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#3C8527]"
              />
              <span className="text-sm font-bold text-ink">Voucher aktif dan dapat dipakai</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                disabled={isPending}
                className="px-btn px-btn-cream"
              >
                Batal
              </button>
              <button type="submit" disabled={isPending} className="px-btn">
                <PixelIcon name="check" size={14} />
                {isPending ? "Menyimpan..." : "Simpan Voucher"}
              </button>
            </div>
          </form>
        </div>
      </PixelDialog>

      <PixelDialog
        open={Boolean(confirmDelete)}
        onClose={() => !isPending && setConfirmDelete(null)}
        labelledBy="voucher-del-title"
        className="w-full max-w-sm"
      >
        <div className="px-panel bg-card p-5 space-y-4">
          <h2 id="voucher-del-title" className="font-display text-sm text-ink">
            Hapus Voucher {confirmDelete?.code}?
          </h2>
          <p className="text-xs text-ink-2">
            Voucher yang dihapus tidak dapat dipulihkan. Transaksi lama tetap menyimpan kode voucher di riwayatnya.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              disabled={isPending}
              className="px-btn px-btn-cream"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={executeDelete}
              disabled={isPending}
              className="px-btn px-btn-red"
            >
              <PixelIcon name="trash" size={14} />
              {isPending ? "Menghapus..." : "Hapus Permanen"}
            </button>
          </div>
        </div>
      </PixelDialog>
    </div>
  );
}
