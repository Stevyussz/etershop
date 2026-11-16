"use client";

import { useToastStore } from "@/lib/toastStore";
import { Sprite } from "./PixelArt";
import { PixelIcon } from "./PixelIcon";

export function AchievementToasts() {
  const items = useToastStore((s) => s.items);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      className="fixed right-4 top-20 z-[120] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-4"
      role="status"
      aria-live="polite"
    >
      {items.map((t) => (
        <div
          key={t.id}
          className={`px-pop flex items-center gap-3 p-3 pr-2 ${
            t.tone === "error" ? "bg-redstone-l" : "bg-[#3a2d1f]"
          }`}
          style={{
            boxShadow:
              "0 -3px 0 0 #2E2216, 0 3px 0 0 #2E2216, -3px 0 0 0 #2E2216, 3px 0 0 0 #2E2216, inset 3px 3px 0 0 rgb(255 255 255 / 0.12), 6px 9px 0 0 rgb(46 34 22 / 0.25)",
          }}
        >
          <div className="grid h-11 w-11 shrink-0 place-items-center bg-[#5a4630]" style={{ boxShadow: "inset 3px 3px 0 0 rgb(0 0 0 / 0.3)" }}>
            {t.tone === "error" ? (
              <PixelIcon name="warning" size={24} className="text-redstone" />
            ) : (
              <Sprite name={t.sprite ?? "diamond"} size={30} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className={`font-pixel text-sm ${t.tone === "error" ? "text-redstone" : "text-gold"}`}>
              {t.tone === "error" ? "Ada masalah" : "Achievement!"}
            </p>
            <p className={`text-sm font-bold leading-tight ${t.tone === "error" ? "text-ink" : "text-white"}`}>{t.title}</p>
            {t.detail && (
              <p className={`mt-0.5 text-xs leading-snug ${t.tone === "error" ? "text-ink-2" : "text-[#E8D9B5]"}`}>{t.detail}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Tutup notifikasi"
            className={`grid h-11 w-11 shrink-0 place-items-center ${t.tone === "error" ? "text-ink-2 hover:text-ink" : "text-[#E8D9B5] hover:text-white"}`}
          >
            <PixelIcon name="close" size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
