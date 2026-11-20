import prisma from "@/lib/prisma";
import { getPriceSettings } from "../price-actions";
import PriceSettingsClient from "../PriceSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminPriceSettingsPage() {
  const [settings, brandRows] = await Promise.all([
    getPriceSettings(),
    prisma.topupProduct
      .findMany({
        select: { brand: true },
        distinct: ["brand"],
        orderBy: { brand: "asc" },
      })
      .catch(() => []),
  ]);

  const brands = brandRows.map((b) => b.brand);

  return <PriceSettingsClient initialSettings={settings} brands={brands} />;
}
