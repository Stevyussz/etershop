/**
 * Internal preview of the buyer order page and the admin orders screen with sample data.
 * Disabled unless ENABLE_MOCKUPS=1; returns 404 in production. Nothing is written anywhere.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OrderClient, { type OrderView } from "@/app/pesanan/[code]/OrderClient";
import ShopOrdersClient, { type AdminOrder } from "@/app/admin/shop-orders/ShopOrdersClient";
import ChatDemo from "./ChatDemo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pratinjau pesanan", robots: { index: false, follow: false } };

const ORDER: OrderView = {
  code: "ETR-PRATINJ",
  customerName: "[PRATINJAU] Pembeli",
  whatsapp: "6280000000000",
  note: "Contoh catatan: skin bertema ninja, warna merah hitam.",
  items: [{ title: "[PRATINJAU] Skin Custom", variant: "Premium", unitPrice: 45000, qty: 1 }],
  subtotal: 45000,
  totalPrice: 45000,
  paidAmount: 22500,
  paymentPlan: "DP",
  status: "MENUNGGU_PELUNASAN",
  adminMessage: "Contoh pesan admin: skin sudah jadi, lunasi untuk menerima file.",
  deliveryNote: "https://contoh.link/hasil",
  createdAt: new Date(0).toISOString(),
  payments: [{ id: "ETR-PRATINJ-P1", kind: "DP", amount: 22500, status: "PAID", paidAt: new Date(0).toISOString() }],
};

/** Clean sample for promo videos: illustrative data, clearly not a real customer order. */
const CLEAN: OrderView = {
  code: "ETR-CONTOH",
  customerName: "Raka",
  whatsapp: "6280000000000",
  note: "Skin ninja, warna merah hitam ya kak",
  items: [{ title: "Minecraft Skin Design", variant: "Epic", unitPrice: 20000, qty: 1 }],
  subtotal: 20000,
  totalPrice: 20000,
  paidAmount: 20000,
  paymentPlan: "FULL",
  status: "SELESAI",
  adminMessage: "Skin sudah jadi, silakan download di bawah. Makasih udah order!",
  deliveryNote: "https://contoh.link/skin-raka",
  createdAt: new Date(0).toISOString(),
  payments: [{ id: "ETR-CONTOH-P1", kind: "FULL", amount: 20000, status: "PAID", paidAt: new Date(0).toISOString() }],
};

const ADMIN: AdminOrder[] = [
  { id: "a1", code: "ETR-PRATINJ", accessToken: "x", customerName: "[PRATINJAU] Pembeli A", whatsapp: "6280000000000", discord: null, note: "Contoh", items: ORDER.items, subtotal: 45000, totalPrice: 45000, paidAmount: 22500, paymentPlan: "DP", status: "MENUNGGU_PELUNASAN", adminMessage: null, deliveryNote: null, createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(), payments: ORDER.payments },
  { id: "a2", code: "ETR-KONSULT", accessToken: "y", customerName: "[PRATINJAU] Pembeli B", whatsapp: "6280000000001", discord: "contoh", note: "Contoh minta website komunitas", items: [{ title: "[PRATINJAU] Jasa Website", variant: null, unitPrice: 150000, qty: 1 }], subtotal: 150000, totalPrice: 150000, paidAmount: 0, paymentPlan: "CONSULT", status: "KONSULTASI", adminMessage: null, deliveryNote: null, createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(), payments: [] },
];

export default async function OrderPreview(props: { searchParams: Promise<{ v?: string }> }) {
  if (process.env.ENABLE_MOCKUPS !== "1") notFound();
  const { v } = await props.searchParams;
  if (v === "chat") return <ChatDemo />;
  if (v === "clean") return <OrderClient order={CLEAN} token="preview" autoPay={false} />;
  if (v === "question") return <OrderClient order={{ ...ORDER, code: "ETR-TANYA0", items: [], subtotal: 0, totalPrice: 0, paidAmount: 0, paymentPlan: "CONSULT", status: "PERTANYAAN", adminMessage: null, deliveryNote: null, note: null, payments: [] }} token="preview" autoPay={false} />;
  if (v === "admin") return <div className="container mx-auto px-4 pt-10"><ShopOrdersClient orders={ADMIN.map((o, i) => ({ ...o, unread: i === 1 ? 2 : 0 }))} loadFailed={false} openCode={null} appUrl="https://contoh" telegramReady /></div>;
  return <OrderClient order={ORDER} token="preview" autoPay={false} />;
}
