"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCartStore } from "@/lib/store";
import type { CompactRecommendation } from "@/lib/recommendations";
import { formatRupiah } from "@/lib/utils";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { achievement } from "@/lib/toastStore";

export function CrossSellShelf({
  excludeIds,
  onNavigate,
  title = "Sekalian lengkapi pesananmu",
  compact = false,
}: {
  excludeIds: string[];
  onNavigate?: () => void;
  title?: string;
  compact?: boolean;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const [items, setItems] = useState<CompactRecommendation[]>([]);

  const excludeKey = useMemo(
    () =>
      Array.from(new Set(excludeIds.map((id) => id.split("__")[0]).filter(Boolean)))
        .sort()
        .join(","),
    [excludeIds]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/shop/recommendations?exclude=${encodeURIComponent(excludeKey)}&limit=3`, {
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok) return { items: [] as CompactRecommendation[] };
        return (await r.json()) as { items?: CompactRecommendation[] };
      })
      .then((d) => {
        if (!controller.signal.aborted && Array.isArray(d.items)) {
          setItems(d.items);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [excludeKey]);

  if (items.length === 0) return null;

  return (
    <section
      aria-label={title}
      className={compact ? "mt-6 border-t-[3px] border-dashed border-ink/20 pt-5" : "px-panel mt-6 bg-card p-4 sm:p-5"}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-pixel text-base text-ink">
          <Sprite name="chestGold" size={18} />
          {title}
        </p>
      </div>

      <ul className="space-y-2.5">
        {items.map((item) => (
          <li key={item.id} className="px-flat flex items-center gap-3 p-2.5">
            <Link
              href={item.href}
              onClick={onNavigate}
              className="px-slot relative h-12 w-12 shrink-0 overflow-hidden"
            >
              {item.imageUrl ? (
                <Image src={item.imageUrl} alt="" fill sizes="48px" className="object-cover" />
              ) : (
                <span className="grid h-full place-items-center">
                  <Sprite name="chest" size={26} />
                </span>
              )}
            </Link>

            <div className="min-w-0 flex-1">
              <Link
                href={item.href}
                onClick={onNavigate}
                className="line-clamp-1 text-xs font-bold hover:underline underline-offset-2"
              >
                {item.title}
              </Link>
              <p className="text-[11px] text-ink-2">{item.categoryName}</p>
              <p className="font-sans text-xs font-extrabold text-gold-d tabular">
                {item.hasVariants ? "Mulai " : ""}
                {formatRupiah(item.price)}
              </p>
            </div>

            {item.hasVariants ? (
              <Link
                href={item.href}
                onClick={onNavigate}
                className="px-btn px-btn-cream px-btn-sm shrink-0 text-xs"
              >
                Pilih
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  addItem(
                    {
                      id: item.id,
                      title: item.title,
                      price: item.price,
                      imageUrl: item.imageUrl,
                    },
                    1
                  );
                  achievement({
                    title: "Ditambahkan ke keranjang",
                    detail: item.title,
                    sprite: "chestGold",
                  });
                }}
                className="px-btn px-btn-gold px-btn-sm shrink-0 text-xs"
              >
                <PixelIcon name="plus" size={10} /> Tambah
              </button>
            )}
          </li>
        ))}
      </ul>

      <p className="mt-2.5 text-[11px] text-ink-2">
        Tambahkan item pelengkap ke keranjang (bisa pakai kode voucher saat checkout).
      </p>
    </section>
  );
}
