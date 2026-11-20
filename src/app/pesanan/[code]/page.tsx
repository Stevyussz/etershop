import type { Metadata } from "next";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { parseItems } from "@/lib/shopOrders";
import OrderClient from "./OrderClient";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { waLink } from "@/lib/site";
import type { OrderStatus } from "@/lib/shopOrderStatus";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pesanan", robots: { index: false, follow: false } };

export default async function OrderPage(props: { params: Promise<{ code: string }>; searchParams: Promise<{ t?: string; bayar?: string }> }) {
  const { code } = await props.params;
  const { t, bayar } = await props.searchParams;

  let order = null;
  try {
    order = await prisma.shopOrder.findUnique({ where: { code }, include: { payments: { orderBy: { createdAt: "asc" } } } });
  } catch (e) {
    console.error("[OrderPage]", e);
  }

  if (!order || !t || !timingSafeEqual(t, order.accessToken)) {
    return (
      <div className="container mx-auto px-4 pt-14">
        <section className="px-panel mx-auto max-w-lg p-8 text-center">
          <div className="px-slot mx-auto grid h-24 w-24 place-items-center"><Sprite name="chest" size={60} /></div>
          <h1 className="px-title mt-5 text-3xl">Link pesanan tidak valid</h1>
          <p className="mt-2 text-ink-2">Buka pesanan dari link lengkap yang kamu terima (ada kode rahasia di belakangnya). Kalau hilang, minta ulang ke admin dengan menyebut kode pesanan.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <a href={waLink(`Halo EterShop, saya minta link pesanan ${code}.`)} target="_blank" rel="noopener noreferrer" className="px-btn"><PixelIcon name="chat" size={14} /> Tanya admin</a>
            <Link href="/shop" className="px-btn px-btn-cream">Ke toko</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <OrderClient
      token={t}
      autoPay={bayar === "1"}
      order={{
        code: order.code,
        customerName: order.customerName,
        whatsapp: order.whatsapp,
        note: order.note,
        items: parseItems(order.itemsJson),
        subtotal: order.subtotal,
        voucherCode: order.voucherCode,
        discount: order.discount,
        totalPrice: order.totalPrice,
        paidAmount: order.paidAmount,
        paymentPlan: order.paymentPlan as "FULL" | "DP" | "CONSULT",
        status: order.status as OrderStatus,
        adminMessage: order.adminMessage,
        deliveryNote: order.deliveryNote,
        createdAt: order.createdAt.toISOString(),
        payments: order.payments.map((p) => ({ id: p.midtransOrderId, kind: p.kind, amount: p.amount, status: p.status, paidAt: p.paidAt?.toISOString() ?? null })),
      }}
    />
  );
}
