import { PrismaClient } from "@prisma/client";
import * as crypto from "crypto";
import fetch from "node-fetch";
import { HttpsProxyAgent } from "https-proxy-agent";
import { calculateSellingPrice } from "../lib/pricing";
import type { DigiflazzProduct } from "../lib/digiflazz";

const prisma = new PrismaClient();

const DIGIFLAZZ_USERNAME = process.env.DIGIFLAZZ_USERNAME || "";
const DIGIFLAZZ_API_KEY = process.env.DIGIFLAZZ_API_KEY || "";
const FIXIE_URL = process.env.FIXIE_URL || "";
const DIGIFLAZZ_PRICELIST_URL = "https://api.digiflazz.com/v1/price-list";

const censorApiKey = (key: string) => key.substring(0, 4) + "****" + key.substring(key.length - 4);

async function syncDigiflazz() {
  console.log("-----------------------------------------");
  console.log("Memulai Sinkronisasi Produk Digiflazz...");
  console.log("Username :", DIGIFLAZZ_USERNAME);
  console.log("API Key  :", censorApiKey(DIGIFLAZZ_API_KEY));
  console.log("-----------------------------------------");

  if (!DIGIFLAZZ_USERNAME || !DIGIFLAZZ_API_KEY) {
    console.error("ERROR: Username atau API Key belum diatur di .env");
    process.exit(1);
  }

  const sign = crypto
    .createHash("md5")
    .update(DIGIFLAZZ_USERNAME + DIGIFLAZZ_API_KEY + "pricelist")
    .digest("hex");

  const payload = {
    cmd: "prepaid",
    username: DIGIFLAZZ_USERNAME,
    sign,
  };

  try {
    console.log("Mengambil data dari API Digiflazz (via Proxy)...");

    if (process.env.NODE_ENV === "production" && !FIXIE_URL) {
      throw new Error("FATAL: FIXIE_URL harus diatur di mode produksi!");
    }

    const fetchOptions: NonNullable<Parameters<typeof fetch>[1]> = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      ...(FIXIE_URL ? { agent: new HttpsProxyAgent(FIXIE_URL) } : {}),
    };

    const response = await fetch(DIGIFLAZZ_PRICELIST_URL, fetchOptions);
    const body = (await response.json()) as { data?: DigiflazzProduct[] };

    if (!response.ok || !Array.isArray(body.data)) {
      throw new Error("Gagal mengambil respon dari Digiflazz: " + JSON.stringify(body));
    }

    const allProducts = body.data;
    console.log(`Ditemukan total ${allProducts.length} produk mentah dari Digiflazz.`);

    const targetCategories = ["Games", "Pulsa", "PLN", "E-Money", "Voucher"];
    const activeProducts = allProducts.filter(
      (p) => targetCategories.includes(p.category) && p.seller_product_status === true
    );
    console.log(`Terfilter ${activeProducts.length} produk aktif dari kategori ${targetCategories.join(", ")}. Memulai kalkulasi margin...`);

    const upsertOperations = activeProducts.map((p) => {
      const originalPrice = p.price;
      const sellingPrice = calculateSellingPrice(originalPrice);

      return prisma.topupProduct.upsert({
        where: { sku: p.buyer_sku_code },
        update: {
          name: p.product_name,
          brand: p.brand,
          category: p.category,
          type: p.type,
          originalPrice,
          price: sellingPrice,
          isActive: true,
        },
        create: {
          sku: p.buyer_sku_code,
          name: p.product_name,
          brand: p.brand,
          category: p.category,
          type: p.type,
          originalPrice,
          price: sellingPrice,
          isActive: true,
        },
      });
    });

    console.log("Menyimpan ke MongoDB Database (Batching processing...)");
    const chunkSize = 200;
    let syncedCount = 0;

    for (let i = 0; i < upsertOperations.length; i += chunkSize) {
      const chunk = upsertOperations.slice(i, i + chunkSize);
      await prisma.$transaction(chunk);
      syncedCount += chunk.length;
      console.log(`Progress: ${syncedCount} / ${upsertOperations.length} produk tersimpan.`);
    }

    const activeSkus = activeProducts.map((p) => p.buyer_sku_code);
    const deactivatedInfo = await prisma.topupProduct.updateMany({
      where: {
        category: { in: targetCategories },
        sku: { notIn: activeSkus },
      },
      data: { isActive: false },
    });

    console.log("-----------------------------------------");
    console.log("SINKRONISASI SELESAI! ✅");
    console.log("Total produk diperbarui / ditambahkan :", syncedCount);
    console.log("Total produk gagal/dinonaktifkan otomatis :", deactivatedInfo.count);
    console.log("-----------------------------------------");
  } catch (error) {
    console.error("ERROR SINKRONISASI:", error);
  } finally {
    await prisma.$disconnect();
  }
}

syncDigiflazz();
