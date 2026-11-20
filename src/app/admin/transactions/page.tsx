import prisma from "@/lib/prisma";
import TransactionsClient, { type AdminTopupTx } from "./TransactionsClient";

export const dynamic = "force-dynamic";

export default async function AdminTransactionsPage() {
  let transactions: AdminTopupTx[] = [];
  let loadFailed = false;

  try {
    const rows = await prisma.topupTransaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 300,
    });

    const voucherIds = Array.from(
      new Set(rows.map((r) => r.voucherId).filter((v): v is string => Boolean(v)))
    );
    const vouchers =
      voucherIds.length > 0
        ? await prisma.voucher.findMany({
            where: { id: { in: voucherIds } },
            select: { id: true, code: true },
          })
        : [];
    const voucherCodeById = new Map(vouchers.map((v) => [v.id, v.code]));

    transactions = rows.map((r) => ({
      id: r.id,
      orderId: r.orderId,
      gameId: r.gameId,
      zoneId: r.zoneId,
      sku: r.sku,
      productName: r.productName,
      price: r.price,
      cost: r.cost ?? 0,
      discount: r.discount,
      voucherCode: r.voucherId ? voucherCodeById.get(r.voucherId) ?? null : null,
      status: r.status,
      digiflazzNote: r.digiflazzNote,
      refundStatus: r.refundStatus,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
  } catch (error) {
    console.error("[AdminTransactionsPage] Failed to load transactions:", error);
    loadFailed = true;
  }

  return <TransactionsClient initialTransactions={transactions} loadFailed={loadFailed} />;
}
