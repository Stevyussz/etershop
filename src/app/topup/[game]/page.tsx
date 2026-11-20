import prisma from "@/lib/prisma";
import type { GameConfig, TopupProduct } from "@prisma/client";
import { getEffectiveTopupBalanceState, isProductBalanceLocked } from "@/lib/topupBalanceLock";
import CheckoutClient from "./CheckoutClient";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: { params: Promise<{ game: string }> }) {
  const params = await props.params;
  const gameSlug = params.game;

  let matchedBrand = "Game";
  try {
    const distinctBrands = await prisma.topupProduct.findMany({
      where: { isActive: true },
      select: { brand: true },
      distinct: ['brand']
    });
    matchedBrand = distinctBrands.find(p => p.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') === gameSlug)?.brand || "Game";
  } catch {
    // DB unavailable
  }
  
  const title = matchedBrand || "Game";
  return {
    title: `Top Up ${title} Murah, Proses Otomatis 24 Jam`,
    description: `Top up ${title} murah dan aman di EterShop. Bayar QRIS, proses otomatis dalam hitungan detik, 24 jam non-stop.`,
    alternates: { canonical: `/topup/${gameSlug}` },
    openGraph: { url: `/topup/${gameSlug}`, title: `Top Up ${title} Murah | EterShop` },
  };
}

export default async function GameTopupPage(props: { params: Promise<{ game: string }> }) {
  // Wait for React to resolve params in modern App Router correctly if Next15
  const params = await props.params;
  const gameSlug = params.game;
  
  let products: TopupProduct[] = [];
  let matchedBrand: string | undefined = undefined;
  let gameConfig: GameConfig | null = null;
  let lockedSkus: string[] = [];

  try {
    const distinctBrands = await prisma.topupProduct.findMany({
      where: { isActive: true },
      select: { brand: true },
      distinct: ['brand']
    });

    matchedBrand = distinctBrands.find(p => p.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') === gameSlug)?.brand;

    if (matchedBrand) {
      // Parallel fetch products, branding config, and balance lock state
      const [pData, cData, lockState] = await Promise.all([
        prisma.topupProduct.findMany({
          where: { brand: matchedBrand, isActive: true },
          orderBy: { price: "asc" }
        }),
        prisma.gameConfig.findFirst({
          where: { brand: matchedBrand }
        }),
        getEffectiveTopupBalanceState(),
      ]);
      products = pData;
      gameConfig = cData;
      lockedSkus = products
        .filter((p) => isProductBalanceLocked(p.originalPrice, lockState))
        .map((p) => p.sku);
    }
  } catch {
    // DB unavailable
  }

  if (!matchedBrand || products.length === 0) return notFound();

  // SEO: Structured Data (JSON-LD) for Rich Results
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `Topup ${matchedBrand}`,
    image: gameConfig?.imageUrl || '/logo.jpg',
    description: `Topup ${matchedBrand} Teraman, Termurah Se-Isekai. Proses otomatis 24 jam hanya di EterShop.`,
    brand: {
      '@type': 'Brand',
      name: matchedBrand,
    },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'IDR',
      lowPrice: products[0]?.price || 0,
      highPrice: products[products.length - 1]?.price || 0,
      offerCount: products.length,
      availability: 'https://schema.org/InStock',
    },
  };

  return (
    <div className="pb-24 lg:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CheckoutClient products={products} brand={matchedBrand} config={gameConfig} lockedSkus={lockedSkus} />
    </div>
  );
}
