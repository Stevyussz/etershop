"use client";

import { useState } from "react";
import type { DayPoint } from "@/lib/analytics";

const label = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

/** Daily unique visitors as thin bars, with a hover/focus tooltip and a table fallback. */
export function DailyChart({ data }: { data: DayPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.visitors));
  const nice = Math.ceil(max / 5) * 5 || 5;
  const step = Math.ceil(data.length / 6);
  const h = hover !== null ? data[hover] : null;

  return (
    <figure className="m-0">
      <div className="relative h-56 pl-8" onMouseLeave={() => setHover(null)}>
        {/* gridlines */}
        {[0, 0.5, 1].map((g) => (
          <div key={g} className="absolute left-8 right-0 border-t border-dashed border-ink/15" style={{ bottom: `${g * 100}%` }}>
            <span className="absolute -left-8 -translate-y-1/2 text-[11px] tabular text-ink-2">{Math.round(nice * g)}</span>
          </div>
        ))}
        <div className="absolute inset-0 left-8 flex items-end" style={{ gap: data.length > 40 ? 1 : 2 }}>
          {data.map((d, i) => (
            <button key={d.day} type="button" aria-label={`${label(d.day)}: ${d.visitors} pengunjung, ${d.views} tampilan halaman`}
              onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
              className="relative flex h-full flex-1 items-end focus:outline-none">
              <span className={`block w-full rounded-t-[4px] ${hover === i ? "bg-grass-d" : "bg-grass"}`} style={{ height: `${(d.visitors / nice) * 100}%`, minHeight: d.visitors ? 3 : 0 }} />
            </button>
          ))}
          {h && (
            <div className="pointer-events-none absolute top-0 z-10 whitespace-nowrap bg-ink px-2.5 py-1.5 text-xs text-white" style={{ left: `${((hover! + 0.5) / data.length) * 100}%`, transform: `translateX(${hover! > data.length / 2 ? "-100%" : "0"})` }}>
              <p className="font-bold">{label(h.day)}</p>
              <p className="tabular">{h.visitors} pengunjung · {h.views} halaman</p>
            </div>
          )}
        </div>
      </div>
      <div className="mt-1 flex pl-8 text-[11px] text-ink-2">
        {data.map((d, i) => <span key={d.day} className="flex-1 whitespace-nowrap text-center">{i % step === 0 ? label(d.day) : ""}</span>)}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-ink-2">Lihat sebagai tabel</summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead><tr className="text-ink-2"><th className="py-1">Tanggal</th><th>Pengunjung</th><th>Halaman</th></tr></thead>
          <tbody>{data.slice().reverse().map((d) => <tr key={d.day} className="border-t border-ink/10"><td className="py-1">{label(d.day)}</td><td className="tabular">{d.visitors}</td><td className="tabular">{d.views}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
