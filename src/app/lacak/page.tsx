import { Suspense } from "react";
import type { Metadata } from "next";
import TrackUnifiedClient from "./TrackUnifiedClient";

export const metadata: Metadata = {
  title: "Lacak Pesanan",
  description:
    "Lacak status transaksi Top-Up Game (TRX/POS) dan Pesanan Jasa/Produk Toko Minecraft (ETR) di EterShop. Pulihkan link pesanan yang hilang lewat WhatsApp dan Email.",
  alternates: { canonical: "/lacak" },
};

export default function LacakPage() {
  return (
    <Suspense>
      <TrackUnifiedClient />
    </Suspense>
  );
}
