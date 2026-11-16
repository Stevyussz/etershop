/**
 * @file src/app/admin/MiniBarChart.tsx
 * @description 7-day revenue chart drawn as segmented pixel bars (no chart library).
 */
"use client";

interface ChartData {
  label: string;
  value: number;
}

const formatShort = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(".", ",")}jt` : n >= 1000 ? `${Math.round(n / 1000)}rb` : `${n}`;

export default function MiniBarChart({ data }: { data: ChartData[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const SEGMENTS = 10;

  return (
    <div className="mt-6">
      <ul className="grid h-48 grid-cols-7 items-end gap-3" aria-label="Pendapatan per hari">
        {data.map((d, i) => {
          const filled = d.value > 0 ? Math.max(1, Math.round((d.value / max) * SEGMENTS)) : 0;
          const isToday = i === data.length - 1;
          return (
            <li key={i} className="flex h-full flex-col items-center justify-end gap-2">
              <span className="text-xs font-bold text-ink-2 tabular">{d.value > 0 ? formatShort(d.value) : ""}</span>
              <span className="flex w-full max-w-12 flex-col-reverse gap-[3px]" aria-hidden="true">
                {Array.from({ length: SEGMENTS }).map((_, s) => (
                  <span
                    key={s}
                    className="block h-[11px]"
                    style={{
                      background: s < filled ? (isToday ? "#F2B318" : "#3F8A1F") : "#E6DABD",
                      boxShadow: s < filled ? "inset 0 3px 0 0 rgb(255 255 255 / 0.3), inset 0 -2px 0 0 rgb(0 0 0 / 0.2)" : "inset 2px 2px 0 0 rgb(46 34 22 / 0.12)",
                    }}
                  />
                ))}
              </span>
              <span className={`font-pixel text-sm ${isToday ? "text-ink" : "text-ink-2"}`}>
                {d.label}
                <span className="sr-only">: Rp {d.value.toLocaleString("id-ID")}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
