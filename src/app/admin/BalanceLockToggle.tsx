"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateTopupBalanceLock } from "./actions";
import { formatRupiah } from "@/lib/utils";
import { PixelIcon } from "@/components/pixel/PixelIcon";

export default function BalanceLockToggle({
  enabled,
  effectiveBalance,
  lockedCount,
  totalActiveCount,
}: {
  enabled: boolean;
  effectiveBalance: number | null;
  lockedCount: number;
  totalActiveCount: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  const toggle = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateTopupBalanceLock(!enabled);
      setFeedback(res.message);
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="px-flat px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 bg-card">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-2">
            Smart Balance Lock
          </span>
          <span className={`px-chip text-[11px] ${enabled ? "bg-[#E8F5DF] text-grass-d" : "bg-slot text-ink-2"}`}>
            {enabled ? "Aktif" : "Mati"}
          </span>
        </div>
        <p className="mt-1 text-xs text-ink-2">
          {enabled
            ? effectiveBalance !== null
              ? `${lockedCount} dari ${totalActiveCount} SKU terkunci (efektif ${formatRupiah(effectiveBalance)})`
              : "Saldo belum terbaca (fail-open: semua SKU terbuka)"
            : "Semua SKU mengikuti status aktif/gangguan normal"}
        </p>
        {feedback && <p className="mt-0.5 text-[11px] font-semibold text-grass-d">{feedback}</p>}
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={isPending}
        aria-pressed={enabled}
        className={`px-btn px-btn-sm shrink-0 ${enabled ? "px-btn-cream" : ""}`}
      >
        <PixelIcon name={enabled ? "shield" : "bolt"} size={12} />
        {isPending ? "Menyimpan..." : enabled ? "Matikan Lock" : "Aktifkan Lock"}
      </button>
    </div>
  );
}
