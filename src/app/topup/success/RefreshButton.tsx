"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { PixelIcon } from "@/components/pixel/PixelIcon";

/** Manual refresh for the result page while payment confirmation is pending. */
export default function RefreshButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button type="button" onClick={() => startTransition(() => router.refresh())} disabled={isPending} className="px-btn px-btn-gold w-full">
      <PixelIcon name="refresh" size={14} className={isPending ? "animate-spin" : ""} />
      {isPending ? "Mengecek..." : "Cek status pembayaran"}
    </button>
  );
}
