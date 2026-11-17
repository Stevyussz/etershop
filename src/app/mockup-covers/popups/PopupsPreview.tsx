"use client";

import { PopupCard, type PopupData } from "@/components/popup/PopupCard";
import { useNow } from "@/components/product/PromoFx";

const soon = (h: number) => new Date(Date.now() + h * 3600000).toISOString();
const SAMPLES: PopupData[] = [
  { kind: "FLASH", title: "FLASH SALE", body: "Hosting server Minecraft diskon buat 24 jam aja.", countdownTo: soon(5.3), product: { id: "x", title: "Server Hosting Minecraft Standard", imageUrl: "/covers/hosting-minecraft.png", price: 25000, originalPrice: 40000 } },
  { kind: "VOUCHER", title: "Diskon 20% buat kamu!", body: "Pakai kode ini saat checkout top up.", voucherCode: "ETER20", countdownTo: soon(30), ctaText: "Top up sekarang", ctaLink: "/topup" },
  { kind: "NOTICE", title: "Admin istirahat sampai jam 17.00", body: "Pesanan tetap bisa dibuat dan dibayar. Top up tetap otomatis 24 jam.", tone: "clock", ctaText: "Lihat katalog", ctaLink: "/shop" },
  { kind: "IMAGE", title: "Promo spesial", imageUrl: "/covers/skin-minecraft.png", ctaText: "Lihat promonya", ctaLink: "/shop" },
];

export default function PopupsPreview() {
  const now = useNow();
  return (
    <div className="container mx-auto grid gap-10 px-4 py-10 md:grid-cols-2">
      {SAMPLES.map((s, i) => (
        <div key={i} data-sample={s.kind} className="mx-auto w-full max-w-md bg-[#2E2216]/70 p-6">
          <PopupCard data={s} now={now} onClose={() => {}} titleId={`s-${i}`} />
        </div>
      ))}
    </div>
  );
}
