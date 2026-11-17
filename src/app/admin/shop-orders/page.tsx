import prisma from "@/lib/prisma";
import { parseItems } from "@/lib/shopOrders";
import ShopOrdersClient, { type AdminOrder } from "./ShopOrdersClient";

export const dynamic = "force-dynamic";

export default async function ShopOrdersPage(props: { searchParams: Promise<{ o?: string }> }) {
  const { o } = await props.searchParams;
  let orders: AdminOrder[] = [];
  let loadFailed = false;
  try {
    const rows = await prisma.shopOrder.findMany({ orderBy: { createdAt: "desc" }, take: 300, include: { payments: { orderBy: { createdAt: "asc" } }, _count: { select: { messages: { where: { sender: "BUYER", readByAdmin: false } } } } } });
    orders = rows.map((r) => ({
      id: r.id, code: r.code, accessToken: r.accessToken, customerName: r.customerName, whatsapp: r.whatsapp, discord: r.discord, email: r.email,
      note: r.note, items: parseItems(r.itemsJson), subtotal: r.subtotal, voucherCode: r.voucherCode, discount: r.discount, totalPrice: r.totalPrice, paidAmount: r.paidAmount,
      paymentPlan: r.paymentPlan, status: r.status as AdminOrder["status"], adminMessage: r.adminMessage, deliveryNote: r.deliveryNote,
      createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString(), unread: r._count.messages,
      payments: r.payments.map((p) => ({ id: p.midtransOrderId, kind: p.kind, amount: p.amount, status: p.status, paidAt: p.paidAt?.toISOString() ?? null })),
    }));
  } catch (e) {
    console.error("[ShopOrders admin]", e);
    loadFailed = true;
  }
  return <ShopOrdersClient orders={orders} loadFailed={loadFailed} openCode={o ?? null} appUrl={process.env.NEXT_PUBLIC_APP_URL || "https://etershop.yusrilastaghina.my.id"} telegramReady={!!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID)} />;
}
