/**
 * Internal preview of the shop catalog manager with sample data (no submit is made by tests).
 * Disabled unless ENABLE_MOCKUPS=1; returns 404 in production.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ShopProductsClient from "@/app/admin/shop-products/ShopProductsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pratinjau admin produk", robots: { index: false, follow: false } };

export default function AdminProductsPreview() {
  if (process.env.ENABLE_MOCKUPS !== "1") notFound();
  return (
    <div className="container mx-auto px-4 pt-10">
      <ShopProductsClient
        loadFailed={false}
        categories={[{ id: "c1", name: "Hosting" }, { id: "c2", name: "Skin" }]}
        products={[
          {
            id: "p1", title: "[PRATINJAU] Hosting Minecraft", description: "Contoh", price: 25000, originalPrice: 35000,
            imageUrl: "/covers/hosting-minecraft.png", images: [], variantsJson: JSON.stringify([{ name: "2GB", price: 25000 }, { name: "4GB", price: 45000 }]),
            features: "Poin satu", processTime: "1 hari", soldCount: 0, paymentMode: "DP", isFeatured: true, isActive: true, stock: -1,
            categoryId: "c1", categoryName: "Hosting", createdAt: new Date(0).toISOString(),
          },
          {
            id: "p2", title: "[PRATINJAU] Skin Custom", description: "Contoh", price: 15000, originalPrice: null,
            imageUrl: null, images: [], variantsJson: null, features: null, processTime: null, soldCount: 0, paymentMode: "FULL",
            isFeatured: false, isActive: false, stock: 0, categoryId: "c2", categoryName: "Skin", createdAt: new Date(0).toISOString(),
          },
        ]}
      />
    </div>
  );
}
