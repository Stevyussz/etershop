/**
 * Internal preview of the product detail layout with sample data (no database writes).
 * Disabled unless ENABLE_MOCKUPS=1; returns 404 in production.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView, type ProductViewData } from "@/components/product/ProductView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pratinjau produk", robots: { index: false, follow: false } };

const SAMPLE: ProductViewData = {
  id: "000000000000000000000000",
  title: "[PRATINJAU] Hosting Minecraft Performance",
  description:
    "Contoh deskripsi untuk melihat tata letak halaman produk.\nIsi teks ini diganti dengan deskripsi asli dari admin.",
  price: 25000,
  originalPrice: 35000,
  imageUrl: "/covers/hosting-minecraft.png",
  images: ["/covers/jasa-setup-server.png", "/covers/realms.png"],
  variantsJson: JSON.stringify([
    { name: "2GB", price: 25000, originalPrice: 35000, stock: 2 },
    { name: "4GB", price: 45000 },
    { name: "8GB", price: 80000, stock: 0 },
  ]),
  features: "Contoh poin pertama\nContoh poin kedua\nContoh poin ketiga",
  processTime: "1-2 hari kerja",
  soldCount: 0,
  paymentMode: "DP",
  isFeatured: true,
  stock: -1,
  flashSaleEndsAt: new Date(Date.now() + 2 * 3600000 + 47 * 60000).toISOString(),
  category: { name: "Hosting", slug: "hosting" },
};

const RELATED = [
  { ...SAMPLE, id: "000000000000000000000001", title: "[PRATINJAU] Skin Custom", imageUrl: "/covers/skin-minecraft.png", variantsJson: null, price: 15000, originalPrice: null, rating: { avg: 4.8, count: 12 }, category: { name: "Skin", slug: "skin" } },
  { ...SAMPLE, id: "000000000000000000000002", title: "[PRATINJAU] Addon Custom", imageUrl: null, variantsJson: null, price: 30000, originalPrice: 40000, category: { name: "Addon", slug: "addon" } },
];

const REVIEWS = [
  { id: "r1", name: "C****h A.", rating: 5, comment: "[PRATINJAU] Contoh ulasan bintang lima.", variant: "2GB", createdAt: new Date(0).toISOString() },
  { id: "r2", name: "B**i", rating: 4, comment: "[PRATINJAU] Contoh ulasan bintang empat.", variant: null, createdAt: new Date(0).toISOString() },
  { id: "r3", name: "D**a S.", rating: 5, comment: null, variant: "4GB", createdAt: new Date(0).toISOString() },
];

export default async function ProductPreview(props: { searchParams: Promise<{ r?: string }> }) {
  if (process.env.ENABLE_MOCKUPS !== "1") notFound();
  const { r } = await props.searchParams;
  const empty = r === "0";
  return <ProductView product={SAMPLE} related={RELATED} reviews={empty ? [] : REVIEWS} summary={empty ? { avg: 0, count: 0, dist: [0, 0, 0, 0, 0] } : { avg: 4.7, count: 3, dist: [0, 0, 0, 1, 2] }} />;
}
