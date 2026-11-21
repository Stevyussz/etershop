import { Suspense } from "react";
import type { Metadata } from "next";
import HelpCenterClient from "./HelpCenterClient";

export const metadata: Metadata = {
  title: "Pusat Bantuan, Keluhan & Saran",
  description:
    "Kirim tiket bantuan transaksi top-up atau toko Minecraft, laporkan keluhan dan bug, atau kirim saran fitur & produk baru ke tim EterShop.",
  alternates: { canonical: "/bantuan" },
};

export default function BantuanPage() {
  return (
    <Suspense>
      <HelpCenterClient />
    </Suspense>
  );
}
