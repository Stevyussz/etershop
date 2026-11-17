"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reloadOnceForStaleDeploy } from "@/lib/staleDeploy";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";

/** Storefront error boundary: friendly message, retry, and a way back. */
export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[StoreError]", error);
    reloadOnceForStaleDeploy(error);
  }, [error]);

  return (
    <div className="container mx-auto px-4 pt-14">
      <section className="px-panel mx-auto max-w-lg p-8 text-center">
        <div className="px-slot mx-auto grid h-28 w-28 place-items-center"><Sprite name="chestOpen" size={72} /></div>
        <h1 className="px-title mt-6 text-3xl">Ada blok yang gagal dimuat</h1>
        <p className="mt-2 text-ink-2">Server sedang sibuk. Coba muat ulang. Kalau kamu sedang bayar, cek statusnya di Lacak Pesanan.</p>
        {error.digest && <p className="mt-3 font-mono text-xs text-ink-2">Kode: {error.digest}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <button type="button" onClick={reset} className="px-btn"><PixelIcon name="refresh" size={14} /> Coba lagi</button>
          <Link href="/topup/track" className="px-btn px-btn-cream"><PixelIcon name="map" size={14} /> Lacak pesanan</Link>
          <Link href="/" className="px-btn px-btn-cream"><PixelIcon name="home" size={14} /> Beranda</Link>
        </div>
      </section>
    </div>
  );
}
