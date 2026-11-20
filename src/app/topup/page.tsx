/**
 * @file src/app/topup/page.tsx
 * @description Server Component — Topup Game Catalog page.
 *
 * Fetches the list of distinct active brands from the database and
 * passes them to the interactive client-side catalog component.
 *
 * Revalidation: Data is revalidated every 60 seconds (ISR) to reflect
 * any product sync the admin performs without requiring a full deploy.
 */

import prisma from "@/lib/prisma";
import type { GameConfig } from "@prisma/client";
import TopupCatalogClient from "./TopupCatalogClient";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import { slugifyBrand } from "@/lib/utils";

export const revalidate = 60; // ISR: re-fetch data at most once per minute

export const metadata: Metadata = {
  title: "Top Up Game & PPOB Termurah, Teraman Se-Isekai",
  description:
    "Top up game favoritmu sekarang! Mobile Legends, Free Fire, Valorant, Token PLN, Pulsa, E-Wallet dengan harga paling murah se-isekai. Proses otomatis cepat, 24 jam, via QRIS, GoPay, DANA & ShopeePay.",
  keywords: [
    "top up game termurah", "beli diamond ml murah", "topup ff murah", "topup valorant murah",
    "token pln instan", "pulsa murah semua operator", "top up ewallet", "topup gopay murah",
    "topup dana murah", "topup shopeepay murah", "isi pulsa online", "teraman termurah isekai",
    "EterShop topup", "beli diamond online", "top up game instan", "PPOB instan online"
  ],
  openGraph: {
    title: "Top Up Game & PPOB: Teraman, Termurah Se-Isekai | EterShop",
    description: "Platform top up terpercaya. ML, FF, PLN, Pulsa, E-Wallet, harga paling miring se-jagad. Proses otomatis 24 jam.",
    type: "website",
    url: "/topup",
    images: [{ url: "/logo.jpg", width: 1200, height: 630, alt: "EterShop Top Up PPOB" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Top Up & PPOB Termurah Se-Isekai | EterShop",
    description: "Topup game, PLN, Pulsa, E-Wallet paling murah dan instan. Cuma di EterShop!",
    images: ["/logo.jpg"],
  },
  alternates: {
    canonical: "/topup",
  },
};


export default async function TopupPage() {
  let brands: { brand: string; category: string }[] = [];
  let configs: GameConfig[] = [];

  try {
    // 1. Get all active brands from products
    brands = await prisma.topupProduct.findMany({
      where: { isActive: true },
      select: { brand: true, category: true },
      distinct: ["brand"],
      orderBy: { brand: "asc" },
    });

    // 2. Get all branding configs
    configs = await prisma.gameConfig.findMany();
  } catch (error) {
    console.error("[TopupPage] Database access failed during prerender:", error);
  }

  const topupListJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Katalog Top Up Game & PPOB EterShop",
    url: `${SITE_URL}/topup`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: brands.length,
      itemListElement: brands.slice(0, 24).map((b, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: b.brand,
        url: `${SITE_URL}/topup/${slugifyBrand(b.brand)}`,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(topupListJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <TopupCatalogClient games={brands} configs={configs} />
    </>
  );
}
