"use client";

import { useTransition } from "react";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { refreshDigiflazzBalance } from "./actions";

interface RefreshBalanceButtonProps {
  isOnline: boolean;
}

/**
 * A client component button that triggers a server action to clear
 * the Digiflazz balance cache.
 */
export default function RefreshBalanceButton({ isOnline }: RefreshBalanceButtonProps) {
  const [isPending, startTransition] = useTransition();

  const handleRefresh = () => {
    startTransition(async () => {
      try {
        await refreshDigiflazzBalance();
      } catch (error) {
        console.error("Failed to refresh balance:", error);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleRefresh}
      disabled={isPending}
      title="Refresh saldo (seperlunya, untuk hemat kuota Fixie)"
      className="px-btn px-btn-cream gap-3"
    >
      <span className={`block h-3 w-3 ${isOnline ? "bg-grass" : "bg-redstone"}`} style={{ boxShadow: "0 0 0 2px #2E2216" }} aria-hidden="true" />
      <span className="text-sm">{isOnline ? "Digiflazz online" : "Digiflazz offline"}</span>
      <PixelIcon name="refresh" size={14} className={isPending ? "animate-spin" : ""} />
      <span className="sr-only">{isPending ? "Memuat ulang saldo" : "Muat ulang saldo"}</span>
    </button>
  );
}
