"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reloadOnceForStaleDeploy, isStaleDeployError } from "@/lib/staleDeploy";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";

/** Admin error boundary: keeps the sidebar, shows a readable message and a retry button. */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[AdminError]", error);
    reloadOnceForStaleDeploy(error);
  }, [error]);
  const stale = isStaleDeployError(error);

  return (
    <div className="px-panel mx-auto max-w-xl p-8 text-center">
      <div className="px-slot mx-auto grid h-24 w-24 place-items-center"><Sprite name="torch" size={60} /></div>
      <h1 className="px-title mt-5 text-3xl">Halaman ini gagal dimuat</h1>
      <p className="mt-2 text-ink-2">
        {stale
          ? "Situs baru saja diperbarui. Muat ulang halaman untuk memakai versi terbaru."
          : "Biasanya karena koneksi database sedang lambat atau sesi admin berakhir. Coba lagi, atau login ulang kalau masih gagal."}
      </p>
      {error.digest
        ? <p className="mt-3 font-mono text-xs text-ink-2">Kode untuk log server: {error.digest}</p>
        : error.message && <p className="mt-3 break-words font-mono text-xs text-ink-2">Detail: {error.message.slice(0, 200)}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        <button type="button" onClick={() => (stale ? window.location.reload() : reset())} className="px-btn"><PixelIcon name="refresh" size={14} /> {stale ? "Muat ulang" : "Coba lagi"}</button>
        <Link href="/admin" className="px-btn px-btn-cream"><PixelIcon name="home" size={14} /> Ke overview</Link>
        <Link href="/admin/login" className="px-btn px-btn-cream">Login ulang</Link>
      </div>
    </div>
  );
}
