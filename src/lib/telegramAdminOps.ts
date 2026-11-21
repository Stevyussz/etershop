/**
 * @file src/lib/telegramAdminOps.ts
 * @description Shared admin operations, queries, and interactive Telegram message builders
 * reused across Telegram webhook commands/callbacks, daily cron digest, and stuck-order rescue.
 */

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { checkDigiflazzTransactionStatus } from "@/lib/digiflazz";
import { resolvePendingDigiflazzTopup } from "@/lib/topupFulfillment";
import { triggerAutoRefund } from "@/lib/midtrans-refund";
import { getEffectiveTopupBalanceState, isProductBalanceLocked } from "@/lib/topupBalanceLock";
import { applyStock, appUrl, countVoucherOnce, parseItems } from "@/lib/shopOrders";
import { emailOrderCompleted, emailPaymentReceived, emailPriceSet } from "@/lib/shopEmails";
import { remainingOf, STATUS_INFO, type OrderStatus } from "@/lib/shopOrderStatus";
import { escapeHtml, type TelegramInlineKeyboard } from "@/lib/telegram";
import { emailTicketResolved } from "@/lib/ticketEmails";
import {
  TICKET_PRIORITY_INFO,
  TICKET_STATUS_INFO,
  TICKET_STATUSES,
  TICKET_TYPE_INFO,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticketStatus";
import { formatRupiah } from "@/lib/utils";

const VALID_SHOP_STATUSES: OrderStatus[] = [
  "PERTANYAAN",
  "KONSULTASI",
  "MENUNGGU_BAYAR",
  "DIPROSES",
  "MENUNGGU_PELUNASAN",
  "SELESAI",
  "DIBATALKAN",
];

const STATUS_ALIASES: Record<string, OrderStatus> = {
  PERTANYAAN: "PERTANYAAN",
  TANYA: "PERTANYAAN",
  KONSULTASI: "KONSULTASI",
  MENUNGGU_BAYAR: "MENUNGGU_BAYAR",
  BAYAR: "MENUNGGU_BAYAR",
  DIPROSES: "DIPROSES",
  PROSES: "DIPROSES",
  MENUNGGU_PELUNASAN: "MENUNGGU_PELUNASAN",
  PELUNASAN: "MENUNGGU_PELUNASAN",
  SELESAI: "SELESAI",
  DONE: "SELESAI",
  DIBATALKAN: "DIBATALKAN",
  BATAL: "DIBATALKAN",
};

export function resolveStatusAlias(raw: string): OrderStatus | null {
  const key = raw.trim().toUpperCase();
  return STATUS_ALIASES[key] ?? null;
}

export function jakartaTodayRange(): { start: Date; dateLabel: string } {
  const now = new Date();
  const jakartaOffsetMs = 7 * 3600_000;
  const shifted = new Date(now.getTime() + jakartaOffsetMs);
  shifted.setUTCHours(0, 0, 0, 0);
  const start = new Date(shifted.getTime() - jakartaOffsetMs);
  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(now);
  return { start, dateLabel };
}

export interface RescueResultItem {
  orderId: string;
  from: string;
  to: string;
  note?: string;
}

export async function rescueStuckTopups(): Promise<{
  total: number;
  rescued: number;
  results: RescueResultItem[];
}> {
  const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
  const stuckTransactions = await prisma.topupTransaction.findMany({
    where: {
      status: "PAID",
      updatedAt: { lt: twoMinutesAgo },
    },
    select: {
      orderId: true,
      sku: true,
      gameId: true,
      zoneId: true,
      price: true,
    },
  });

  if (stuckTransactions.length === 0) {
    return { total: 0, rescued: 0, results: [] };
  }

  const results: RescueResultItem[] = [];
  for (const tx of stuckTransactions) {
    try {
      const customerNo = tx.zoneId ? `${tx.gameId}${tx.zoneId}` : tx.gameId;
      const result = await checkDigiflazzTransactionStatus(tx.orderId, tx.sku, customerNo);
      const outcome = await resolvePendingDigiflazzTopup(tx.orderId, result?.data ?? {}, "Rescue");

      if (outcome.shouldRefund) {
        await triggerAutoRefund(tx.orderId, outcome.price).catch((err) =>
          console.error(`[RescueStuck] Auto-refund error for ${tx.orderId}:`, err)
        );
      }

      results.push({
        orderId: tx.orderId,
        from: "PAID",
        to: outcome.status,
        note: outcome.note ?? undefined,
      });
    } catch (txErr: unknown) {
      const msg = txErr instanceof Error ? txErr.message : String(txErr);
      console.error(`[RescueStuck] Failed for ${tx.orderId}:`, msg);
      results.push({ orderId: tx.orderId, from: "PAID", to: "PAID", note: `Error: ${msg}` });
    }
  }

  revalidatePath("/admin/transactions");
  revalidatePath("/admin");

  return {
    total: results.length,
    rescued: results.filter((r) => r.to !== "PAID").length,
    results,
  };
}

export function buildMainMenuMessage(): { text: string; keyboard: TelegramInlineKeyboard } {
  const base = appUrl();
  const text = [
    "🧰 <b>EterShop Admin Command Center</b>",
    "",
    "Pilih menu cepat di bawah atau pakai perintah:",
    "• <code>/today</code> — Omzet, laba &amp; antrean hari ini",
    "• <code>/orders</code> — Antrean pesanan toko aktif",
    "• <code>/tickets</code> — Antrean tiket bantuan/keluhan/saran",
    "• <code>/cek ETR-XXXXXX</code> — Cek detail pesanan / TRX / TKT",
    "• <code>/harga ETR-XXXXXX 50000 catatan</code> — Set harga",
    "• <code>/status ETR-XXXXXX DIPROSES</code> — Ubah status",
    "• <code>/lunas ETR-XXXXXX</code> — Catat pelunasan manual",
    "• <code>/balas ETR-XXXXXX pesan</code> — Balas chat pembeli / tiket",
    "• <code>/saldo</code> &amp; <code>/lock on|off</code> — Saldo &amp; Smart Lock",
    "• <code>/rescue</code> — Cek &amp; selamatkan top-up stuck",
    "",
    "<i>Tips: Reply notifikasi pesan pembeli atau tiket (teks, foto, atau file) untuk membalas langsung ke halaman webnya.</i>",
  ].join("\n");

  const keyboard: TelegramInlineKeyboard = [
    [
      { text: "📊 Ringkasan Hari Ini", callback_data: "today" },
      { text: "📦 Antrean Toko", callback_data: "orders:all" },
    ],
    [
      { text: "🎫 Tiket Bantuan", callback_data: "tickets:open" },
      { text: "💰 Saldo & Lock", callback_data: "saldo" },
    ],
    [
      { text: "🚑 Rescue Stuck", callback_data: "rescue" },
      { text: "🌐 Web Admin", url: `${base}/admin` },
    ],
  ];

  return { text, keyboard };
}

export async function buildDailySummaryMessage(): Promise<{
  text: string;
  keyboard: TelegramInlineKeyboard;
}> {
  const { start, dateLabel } = jakartaTodayRange();
  const twoMinAgo = new Date(Date.now() - 2 * 60_000);
  const base = appUrl();

  const [
    shopPaidToday,
    shopOrdersToday,
    activeShopGroups,
    unreadBuyerMsgs,
    topupSuccessToday,
    topupFailedToday,
    stuckCount,
    lockState,
    openTicketCount,
    unreadTicketMsgs,
  ] = await Promise.all([
    prisma.shopPayment.aggregate({
      where: { status: "PAID", paidAt: { gte: start } },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.shopOrder.count({ where: { createdAt: { gte: start } } }),
    prisma.shopOrder.groupBy({
      by: ["status"],
      where: { status: { notIn: ["SELESAI", "DIBATALKAN"] } },
      _count: true,
    }),
    prisma.shopMessage.count({ where: { sender: "BUYER", readByAdmin: false } }),
    prisma.topupTransaction.findMany({
      where: { status: "SUCCESS", createdAt: { gte: start } },
      select: { price: true, cost: true },
    }),
    prisma.topupTransaction.count({
      where: { status: "FAILED", createdAt: { gte: start } },
    }),
    prisma.topupTransaction.count({
      where: { status: "PAID", updatedAt: { lt: twoMinAgo } },
    }),
    getEffectiveTopupBalanceState(),
    prisma.supportTicket.count({
      where: { status: { notIn: ["SELESAI", "DITUTUP"] } },
    }),
    prisma.ticketMessage.count({
      where: { sender: "USER", readByAdmin: false },
    }),
  ]);

  let topupRev = 0;
  let topupProfit = 0;
  for (const t of topupSuccessToday) {
    topupRev += t.price;
    topupProfit += Math.max(0, t.price - (t.cost ?? 0));
  }

  const queueMap: Record<string, number> = {};
  let totalActiveQueue = 0;
  for (const g of activeShopGroups) {
    queueMap[g.status] = g._count;
    totalActiveQueue += g._count;
  }

  const shopInToday = shopPaidToday._sum.amount ?? 0;

  const lines = [
    `📊 <b>Rekap EterShop · ${escapeHtml(dateLabel)} (WIB)</b>`,
    "",
    "<b>🛒 Toko Minecraft</b>",
    `• Uang masuk hari ini: <b>${formatRupiah(shopInToday)}</b> (${shopPaidToday._count} pemb.)`,
    `• Pesanan baru hari ini: ${shopOrdersToday}`,
    `• Antrean aktif: <b>${totalActiveQueue}</b> (Tanya/Konsul: ${(queueMap.PERTANYAAN ?? 0) + (queueMap.KONSULTASI ?? 0)}, Bayar: ${queueMap.MENUNGGU_BAYAR ?? 0}, Proses: ${queueMap.DIPROSES ?? 0}, Pelunasan: ${queueMap.MENUNGGU_PELUNASAN ?? 0})`,
    `• Chat pembeli belum dibaca: <b>${unreadBuyerMsgs}</b>`,
    "",
    "<b>⚡ Top-Up Game</b>",
    `• Sukses hari ini: <b>${formatRupiah(topupRev)}</b> (${topupSuccessToday.length} trx · est. laba <b>${formatRupiah(topupProfit)}</b>)`,
    `• Gagal hari ini: ${topupFailedToday} · Stuck PAID (&gt;2m): <b>${stuckCount}</b>`,
    "",
    "<b>💰 Digiflazz &amp; Smart Lock</b>",
    `• Saldo tercatat: <b>${lockState.rawBalance !== null ? formatRupiah(lockState.rawBalance) : "Belum terbaca"}</b>`,
    `• Smart Lock: <b>${lockState.enabled ? "AKTIF" : "MATI"}</b>${lockState.effectiveBalance !== null ? ` (Efektif: ${formatRupiah(lockState.effectiveBalance)})` : ""}`,
    "",
    "<b>🎫 Tiket Bantuan &amp; Saran</b>",
    `• Tiket aktif: <b>${openTicketCount}</b> · Chat tiket belum dibaca: <b>${unreadTicketMsgs}</b>`,
  ];

  const row2 =
    stuckCount > 0
      ? [
          { text: `🚑 Rescue (${stuckCount})`, callback_data: "rescue" },
          { text: `🎫 Tiket (${openTicketCount})`, callback_data: "tickets:open" },
        ]
      : [
          { text: `🎫 Tiket (${openTicketCount})`, callback_data: "tickets:open" },
          { text: "💰 Saldo & Lock", callback_data: "saldo" },
        ];

  const keyboard: TelegramInlineKeyboard = [
    [
      { text: "🔄 Refresh", callback_data: "today" },
      { text: "📦 Antrean Toko", callback_data: "orders:all" },
    ],
    row2,
    [{ text: "🌐 Web Admin", url: `${base}/admin` }, { text: "🏠 Menu Utama", callback_data: "menu" }],
  ];

  return { text: lines.join("\n"), keyboard };
}

export type OrderQueueFilter = "all" | "unread" | "consult" | "progress";

export async function buildOrderQueueMessage(
  filter: OrderQueueFilter = "all"
): Promise<{ text: string; keyboard: TelegramInlineKeyboard }> {
  const whereClause =
    filter === "unread"
      ? {
          status: { notIn: ["SELESAI", "DIBATALKAN"] },
          messages: { some: { sender: "BUYER", readByAdmin: false } },
        }
      : filter === "consult"
      ? { status: { in: ["PERTANYAAN", "KONSULTASI", "MENUNGGU_BAYAR"] } }
      : filter === "progress"
      ? { status: { in: ["DIPROSES", "MENUNGGU_PELUNASAN"] } }
      : { status: { notIn: ["SELESAI", "DIBATALKAN"] } };

  const orders = await prisma.shopOrder.findMany({
    where: whereClause,
    orderBy: { updatedAt: "desc" },
    take: 8,
    include: {
      _count: { select: { messages: { where: { sender: "BUYER", readByAdmin: false } } } },
    },
  });

  const filterTitle =
    filter === "unread"
      ? "Chat Belum Dibaca"
      : filter === "consult"
      ? "Tanya / Konsultasi / Menunggu Bayar"
      : filter === "progress"
      ? "Diproses / Pelunasan"
      : "Semua Aktif";

  const lines = [`📦 <b>Antrean Toko (${escapeHtml(filterTitle)})</b>`];

  if (orders.length === 0) {
    lines.push("", "<i>Tidak ada pesanan pada filter ini.</i>");
  } else {
    lines.push("");
    for (const o of orders) {
      const stLabel = STATUS_INFO[o.status as OrderStatus]?.label ?? o.status;
      const unread = o._count.messages > 0 ? ` · 💬${o._count.messages}` : "";
      const money = o.totalPrice > 0 ? formatRupiah(o.totalPrice) : "Belum diset";
      lines.push(
        `• <code>${o.code}</code> — <b>${escapeHtml(o.customerName)}</b> (${escapeHtml(stLabel)}, ${money})${unread}`
      );
    }
  }

  const fBtn = (key: OrderQueueFilter, label: string) => ({
    text: filter === key ? `✓ ${label}` : label,
    callback_data: `orders:${key}`,
  });

  const keyboard: TelegramInlineKeyboard = [
    [fBtn("all", "Semua"), fBtn("unread", "Unread")],
    [fBtn("consult", "Konsul/Bayar"), fBtn("progress", "Proses/DP")],
    ...orders.map((o) => {
      const unread = o._count.messages > 0 ? ` 💬${o._count.messages}` : "";
      const shortName = o.customerName.slice(0, 16);
      return [
        {
          text: `${o.code} · ${shortName}${unread}`,
          callback_data: `ord:${o.code}`,
        },
      ];
    }),
    [{ text: "🏠 Menu Utama", callback_data: "menu" }],
  ];

  return { text: lines.join("\n"), keyboard };
}

export async function buildOrderDetailMessage(rawCode: string): Promise<{
  text: string;
  keyboard: TelegramInlineKeyboard;
}> {
  const code = rawCode.trim().toUpperCase();
  const base = appUrl();

  if (code.startsWith("TKT-")) {
    return buildTicketDetailMessage(code);
  }

  if (code.startsWith("TRX-") || code.startsWith("POS-")) {
    const tx = await prisma.topupTransaction.findUnique({ where: { orderId: code } });
    if (!tx) {
      return {
        text: `❌ Transaksi Top-Up <code>${escapeHtml(code)}</code> tidak ditemukan.`,
        keyboard: [[{ text: "🏠 Menu", callback_data: "menu" }]],
      };
    }

    const target = tx.zoneId ? `${tx.gameId} (${tx.zoneId})` : tx.gameId;
    const margin = Math.max(0, tx.price - (tx.cost ?? 0));
    const lines = [
      `⚡ <b>Detail Top-Up · <code>${escapeHtml(tx.orderId)}</code></b>`,
      `Status: <b>${escapeHtml(tx.status)}</b>`,
      `Produk: ${escapeHtml(tx.productName)} (<code>${escapeHtml(tx.sku)}</code>)`,
      `Tujuan: <code>${escapeHtml(target)}</code>`,
      `Jual: <b>${formatRupiah(tx.price)}</b> · Modal: ${formatRupiah(tx.cost ?? 0)} · Laba: ${formatRupiah(margin)}`,
      tx.digiflazzNote ? `Catatan/SN: <code>${escapeHtml(tx.digiflazzNote.slice(0, 280))}</code>` : null,
      tx.refundStatus ? `Refund: <b>${escapeHtml(tx.refundStatus)}</b>${tx.refundNote ? ` — ${escapeHtml(tx.refundNote.slice(0, 150))}` : ""}` : null,
    ].filter(Boolean) as string[];

    const actionRow =
      tx.status !== "EXPIRED"
        ? [{ text: "🔄 Cek Status Digiflazz", callback_data: `topup_chk:${tx.orderId}` }]
        : [];

    const keyboard: TelegramInlineKeyboard = [
      ...(actionRow.length ? [actionRow] : []),
      [
        { text: "🔄 Refresh", callback_data: `topup:${tx.orderId}` },
        { text: "🌐 Log Top-Up", url: `${base}/admin/transactions` },
      ],
      [{ text: "🏠 Menu Utama", callback_data: "menu" }],
    ];

    return { text: lines.join("\n"), keyboard };
  }

  const order = await prisma.shopOrder.findUnique({
    where: { code },
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 4 },
    },
  });

  if (!order) {
    return {
      text: `❌ Pesanan <code>${escapeHtml(code)}</code> tidak ditemukan.`,
      keyboard: [
        [{ text: "📦 Antrean Toko", callback_data: "orders:all" }, { text: "🏠 Menu", callback_data: "menu" }],
      ],
    };
  }

  const items = parseItems(order.itemsJson);
  const rem = remainingOf(order);
  const stLabel = STATUS_INFO[order.status as OrderStatus]?.label ?? order.status;
  const recentChats = [...order.messages].reverse();

  const lines = [
    `🛒 <b>Detail Pesanan · <code>${escapeHtml(order.code)}</code></b>`,
    `Status: <b>${escapeHtml(stLabel)}</b> (${escapeHtml(order.paymentPlan)})`,
    `Pembeli: <b>${escapeHtml(order.customerName)}</b>`,
    `WA: <code>${escapeHtml(order.whatsapp)}</code>${order.discord ? ` · Discord: ${escapeHtml(order.discord)}` : ""}`,
    "",
    items.length > 0
      ? items.map((i) => `• ${escapeHtml(i.title)}${i.variant ? ` (${escapeHtml(i.variant)})` : ""} x${i.qty}`).join("\n")
      : "• <i>Pesanan custom / konsultasi</i>",
    "",
    `Total: <b>${order.totalPrice > 0 ? formatRupiah(order.totalPrice) : "Belum diset"}</b> · Dibayar: <b>${formatRupiah(order.paidAmount)}</b> · Sisa: <b>${formatRupiah(rem)}</b>`,
    order.note ? `Catatan pembeli: ${escapeHtml(order.note.slice(0, 220))}` : null,
    recentChats.length > 0 ? "" : null,
    recentChats.length > 0 ? "<b>Chat Terbaru:</b>" : null,
    ...recentChats.map((m) => {
      const who = m.sender === "ADMIN" ? "Admin" : "Pembeli";
      const fileTag = m.fileName ? ` [📎 ${escapeHtml(m.fileName)}]` : "";
      return `• <i>${who}</i>: ${escapeHtml((m.body || "").slice(0, 120))}${fileTag}`;
    }),
    "",
    `<i>Perintah cepat: <code>/harga ${order.code} 50000 catatan</code> · <code>/balas ${order.code} pesan</code></i>`,
  ].filter((x) => x !== null) as string[];

  const keyboard: TelegramInlineKeyboard = [];

  if (order.status === "PERTANYAAN" || order.status === "KONSULTASI") {
    keyboard.push([{ text: "▶ Mulai Kerjakan (Diproses)", callback_data: `st:${order.code}:DIPROSES` }]);
  }

  if (rem > 0 && order.status !== "DIBATALKAN") {
    const row = [{ text: `💳 Catat Lunas (${formatRupiah(rem)})`, callback_data: `lunas:${order.code}` }];
    if (order.status === "DIPROSES") {
      row.push({ text: "💰 Minta Pelunasan", callback_data: `st:${order.code}:MENUNGGU_PELUNASAN` });
    }
    keyboard.push(row);
  }

  const endRow: { text: string; callback_data: string }[] = [];
  if (rem <= 0 && order.status !== "SELESAI" && order.status !== "DIBATALKAN") {
    endRow.push({ text: "✅ Tandai Selesai", callback_data: `st:${order.code}:SELESAI` });
  }
  if (order.status !== "SELESAI" && order.status !== "DIBATALKAN") {
    endRow.push({ text: "❌ Batalkan", callback_data: `st:${order.code}:DIBATALKAN` });
  }
  if (endRow.length) keyboard.push(endRow);

  keyboard.push([
    { text: "🔄 Refresh", callback_data: `ord:${order.code}` },
    { text: "📦 Antrean", callback_data: "orders:all" },
    { text: "🌐 Buka Web", url: `${base}/admin/shop-orders?o=${order.code}` },
  ]);

  return { text: lines.join("\n"), keyboard };
}

export async function buildBalanceAndLockMessage(liveRefresh = false): Promise<{
  text: string;
  keyboard: TelegramInlineKeyboard;
}> {
  const base = appUrl();
  const [lockState, activePrices] = await Promise.all([
    getEffectiveTopupBalanceState({ liveRefresh }),
    prisma.topupProduct.findMany({ where: { isActive: true }, select: { originalPrice: true } }),
  ]);

  const lockedCount = activePrices.filter((p) =>
    isProductBalanceLocked(p.originalPrice, lockState)
  ).length;

  const lines = [
    "💰 <b>Saldo Digiflazz &amp; Smart Balance Lock</b>",
    "",
    `• Saldo Digiflazz: <b>${lockState.rawBalance !== null ? formatRupiah(lockState.rawBalance) : "Tidak tersedia"}</b>`,
    `• Cadangan / Buffer: ${formatRupiah(lockState.buffer)}`,
    `• Order In-Flight (PAID): ${formatRupiah(lockState.reservedAmount)}`,
    `• Saldo Efektif: <b>${lockState.effectiveBalance !== null ? formatRupiah(lockState.effectiveBalance) : "-"}</b>`,
    "",
    `• Smart Lock Status: <b>${lockState.enabled ? "AKTIF 🟢" : "MATI ⚪"}</b>`,
    `• SKU Terkunci: <b>${lockedCount}</b> dari ${activePrices.length} SKU aktif`,
  ];

  const keyboard: TelegramInlineKeyboard = [
    [
      { text: "🔄 Refresh Live (Fixie)", callback_data: "saldo_live" },
      {
        text: lockState.enabled ? "🔓 Matikan Lock" : "🔒 Aktifkan Lock",
        callback_data: "lock:toggle",
      },
    ],
    [
      { text: "🌐 Buka Pengaturan", url: `${base}/admin/settings` },
      { text: "🏠 Menu Utama", callback_data: "menu" },
    ],
  ];

  return { text: lines.join("\n"), keyboard };
}

export async function tgSetOrderPrice(
  rawCode: string,
  totalPrice: number,
  message?: string
): Promise<{ ok: boolean; text: string }> {
  const code = rawCode.trim().toUpperCase();
  const total = Math.round(Number(totalPrice));
  if (!Number.isFinite(total) || total < 1000) {
    return { ok: false, text: "Harga minimal Rp 1.000 (batas QRIS)." };
  }

  const order = await prisma.shopOrder.findUnique({ where: { code } });
  if (!order) return { ok: false, text: `Pesanan ${code} tidak ditemukan.` };
  if (order.paidAmount > total) {
    return {
      ok: false,
      text: `Harga baru (${formatRupiah(total)}) lebih kecil dari yang sudah dibayar (${formatRupiah(order.paidAmount)}).`,
    };
  }

  const priced = await prisma.shopOrder.update({
    where: { id: order.id },
    data: {
      totalPrice: total,
      ...(parseItems(order.itemsJson).length === 0
        ? {
            itemsJson: JSON.stringify([
              {
                productId: "",
                title: "Pesanan custom",
                variant: null,
                variantIndex: null,
                unitPrice: total,
                qty: 1,
                paymentMode: "DP",
              },
            ]),
          }
        : {}),
      adminMessage: message?.trim() || order.adminMessage,
      status:
        order.status === "KONSULTASI" || order.status === "PERTANYAAN"
          ? "MENUNGGU_BAYAR"
          : order.status,
    },
  });

  await emailPriceSet(priced);
  revalidatePath("/admin/shop-orders");
  revalidatePath("/admin");
  return {
    ok: true,
    text: `✅ Harga ${code} diset ke ${formatRupiah(total)}.`,
  };
}

export async function tgUpdateOrderStatus(
  rawCode: string,
  status: OrderStatus
): Promise<{ ok: boolean; text: string }> {
  if (!VALID_SHOP_STATUSES.includes(status)) {
    return { ok: false, text: "Status tidak valid." };
  }
  const code = rawCode.trim().toUpperCase();
  const order = await prisma.shopOrder.findUnique({ where: { code } });
  if (!order) return { ok: false, text: `Pesanan ${code} tidak ditemukan.` };

  if (status === "SELESAI" && remainingOf(order) > 0) {
    return {
      ok: false,
      text: `Pesanan ${code} belum lunas (sisa ${formatRupiah(remainingOf(order))}). Catat lunas dulu.`,
    };
  }

  const changed = await prisma.shopOrder.update({
    where: { id: order.id },
    data: { status },
  });
  if (status === "SELESAI" && order.status !== "SELESAI") {
    await emailOrderCompleted(changed);
  }

  revalidatePath("/admin/shop-orders");
  revalidatePath("/admin");
  return {
    ok: true,
    text: `✅ Status ${code} -> ${STATUS_INFO[status].label}`,
  };
}

export async function tgRecordFullSettlement(rawCode: string): Promise<{
  ok: boolean;
  text: string;
}> {
  const code = rawCode.trim().toUpperCase();
  const order = await prisma.shopOrder.findUnique({
    where: { code },
    include: { payments: true },
  });
  if (!order) return { ok: false, text: `Pesanan ${code} tidak ditemukan.` };

  const rem = remainingOf(order);
  if (rem <= 0) return { ok: false, text: `Pesanan ${code} sudah lunas.` };

  await prisma.shopPayment.create({
    data: {
      orderId: order.id,
      midtransOrderId: `${order.code}-M${order.payments.length + 1}`,
      kind: "MANUAL",
      amount: rem,
      status: "PAID",
      paidAt: new Date(),
    },
  });

  const updated = await prisma.shopOrder.update({
    where: { id: order.id },
    data: {
      paidAmount: { increment: rem },
      status: ["PERTANYAAN", "KONSULTASI", "MENUNGGU_BAYAR"].includes(order.status)
        ? "DIPROSES"
        : order.status,
    },
  });

  await applyStock(order.id);
  await countVoucherOnce(order.id);
  await emailPaymentReceived(updated, rem);

  revalidatePath("/admin/shop-orders");
  revalidatePath("/admin");
  return {
    ok: true,
    text: `✅ Pelunasan ${formatRupiah(rem)} dicatat untuk ${code}.`,
  };
}

export async function tgCheckTopupStatus(orderId: string): Promise<{
  ok: boolean;
  text: string;
}> {
  const cleanId = orderId.trim().toUpperCase();
  const tx = await prisma.topupTransaction.findUnique({ where: { orderId: cleanId } });
  if (!tx) return { ok: false, text: `Transaksi ${cleanId} tidak ditemukan.` };

  if (tx.status === "SUCCESS" || tx.status === "FAILED") {
    return { ok: true, text: `Status sudah final: ${tx.status}` };
  }

  try {
    const customerNo = tx.zoneId ? `${tx.gameId}${tx.zoneId}` : tx.gameId;
    const res = await checkDigiflazzTransactionStatus(tx.orderId, tx.sku, customerNo);
    const outcome = await resolvePendingDigiflazzTopup(tx.orderId, res?.data ?? {}, "Telegram");
    if (outcome.shouldRefund) {
      await triggerAutoRefund(tx.orderId, outcome.price).catch((err) =>
        console.error(`[TelegramCheck] Auto-refund failed for ${tx.orderId}:`, err)
      );
    }
    revalidatePath("/admin/transactions");
    revalidatePath("/admin");
    return {
      ok: true,
      text: `Status ${tx.orderId}: ${outcome.status}${outcome.note ? ` (${outcome.note})` : ""}`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, text: `Gagal cek Digiflazz: ${msg.slice(0, 120)}` };
  }
}

export async function tgToggleBalanceLock(nextState?: boolean): Promise<boolean> {
  let target = nextState;
  if (target === undefined) {
    const s = await prisma.siteSettings.findUnique({
      where: { id: "main" },
      select: { topupBalanceLock: true },
    });
    const current = s?.topupBalanceLock !== false;
    target = !current;
  }

  await prisma.siteSettings.upsert({
    where: { id: "main" },
    update: { topupBalanceLock: target },
    create: { id: "main", topupBalanceLock: target },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/products");
  revalidatePath("/topup");
  return target;
}

export type TicketQueueFilter = "open" | "unread" | "keluhan";

const TICKET_STATUS_ALIASES: Record<string, TicketStatus> = {
  TERBUKA: "TERBUKA",
  OPEN: "TERBUKA",
  DITANGANI: "DITANGANI",
  PROSES: "DITANGANI",
  MENUNGGU_USER: "MENUNGGU_USER",
  MENUNGGU: "MENUNGGU_USER",
  SELESAI: "SELESAI",
  DONE: "SELESAI",
  DITUTUP: "DITUTUP",
  TUTUP: "DITUTUP",
  CLOSED: "DITUTUP",
};

export function resolveTicketStatusAlias(raw: string): TicketStatus | null {
  return TICKET_STATUS_ALIASES[raw.trim().toUpperCase()] ?? null;
}

export async function buildTicketQueueMessage(
  filter: TicketQueueFilter = "open"
): Promise<{ text: string; keyboard: TelegramInlineKeyboard }> {
  const whereClause =
    filter === "unread"
      ? {
          status: { notIn: ["SELESAI", "DITUTUP"] },
          messages: { some: { sender: "USER", readByAdmin: false } },
        }
      : filter === "keluhan"
      ? {
          type: "KELUHAN",
          status: { notIn: ["SELESAI", "DITUTUP"] },
        }
      : {
          status: { notIn: ["SELESAI", "DITUTUP"] },
        };

  const tickets = await prisma.supportTicket.findMany({
    where: whereClause,
    orderBy: { updatedAt: "desc" },
    take: 8,
    include: {
      _count: { select: { messages: { where: { sender: "USER", readByAdmin: false } } } },
    },
  });

  const filterTitle =
    filter === "unread" ? "Belum Dibaca" : filter === "keluhan" ? "Khusus Keluhan" : "Semua Aktif";

  const lines = [`🎫 <b>Antrean Tiket Bantuan (${escapeHtml(filterTitle)})</b>`];
  if (tickets.length === 0) {
    lines.push("", "<i>Tidak ada tiket pada filter ini.</i>");
  } else {
    lines.push("");
    for (const t of tickets) {
      const tp = TICKET_TYPE_INFO[t.type as TicketType]?.short ?? t.type;
      const st = TICKET_STATUS_INFO[t.status as TicketStatus]?.label ?? t.status;
      const unread = t._count.messages > 0 ? ` · 💬${t._count.messages}` : "";
      lines.push(
        `• <code>${t.code}</code> [${escapeHtml(tp)}] — <b>${escapeHtml(t.subject.slice(0, 42))}</b> (${escapeHtml(st)})${unread}`
      );
    }
  }

  const fBtn = (key: TicketQueueFilter, label: string) => ({
    text: filter === key ? `✓ ${label}` : label,
    callback_data: `tickets:${key}`,
  });

  const keyboard: TelegramInlineKeyboard = [
    [fBtn("open", "Semua Aktif"), fBtn("unread", "Unread"), fBtn("keluhan", "Keluhan")],
    ...tickets.map((t) => {
      const unread = t._count.messages > 0 ? ` 💬${t._count.messages}` : "";
      return [
        {
          text: `${t.code} · ${t.subject.slice(0, 20)}${unread}`,
          callback_data: `tkt:${t.code}`,
        },
      ];
    }),
    [{ text: "🏠 Menu Utama", callback_data: "menu" }],
  ];

  return { text: lines.join("\n"), keyboard };
}

export async function buildTicketDetailMessage(rawCode: string): Promise<{
  text: string;
  keyboard: TelegramInlineKeyboard;
}> {
  const code = rawCode.trim().toUpperCase();
  const base = appUrl();
  const ticket = await prisma.supportTicket.findUnique({
    where: { code },
    include: { messages: { orderBy: { createdAt: "desc" }, take: 4 } },
  });

  if (!ticket) {
    return {
      text: `❌ Tiket <code>${escapeHtml(code)}</code> tidak ditemukan.`,
      keyboard: [
        [{ text: "🎫 Antrean Tiket", callback_data: "tickets:open" }, { text: "🏠 Menu", callback_data: "menu" }],
      ],
    };
  }

  const tpLabel = TICKET_TYPE_INFO[ticket.type as TicketType]?.short ?? ticket.type;
  const stLabel = TICKET_STATUS_INFO[ticket.status as TicketStatus]?.label ?? ticket.status;
  const prLabel = TICKET_PRIORITY_INFO[ticket.priority as TicketPriority]?.label ?? ticket.priority;
  const recentChats = [...ticket.messages].reverse();

  const lines = [
    `🎫 <b>Detail Tiket · <code>${escapeHtml(ticket.code)}</code></b>`,
    `Jenis: <b>${escapeHtml(tpLabel)}</b> · Status: <b>${escapeHtml(stLabel)}</b> · Prioritas: <b>${escapeHtml(prLabel)}</b>`,
    `Pelapor: <b>${escapeHtml(ticket.reporterName)}</b> · WA <code>${escapeHtml(ticket.whatsapp)}</code>${ticket.discord ? ` · Discord ${escapeHtml(ticket.discord)}` : ""}`,
    ticket.orderCode ? `Order Terkait: <code>${escapeHtml(ticket.orderCode)}</code>` : null,
    `Subjek: <b>${escapeHtml(ticket.subject)}</b>`,
    ticket.satisfactionRating ? `Rating User: <b>${"★".repeat(ticket.satisfactionRating)} (${ticket.satisfactionRating}/5)</b>` : null,
    recentChats.length > 0 ? "" : null,
    recentChats.length > 0 ? "<b>Pesan Terbaru:</b>" : null,
    ...recentChats.map((m) => {
      const who = m.sender === "ADMIN" ? "Admin" : "Pelapor";
      const fileTag = m.fileName ? ` [📎 ${escapeHtml(m.fileName)}]` : "";
      return `• <i>${who}</i>: ${escapeHtml((m.body || "").slice(0, 120))}${fileTag}`;
    }),
    "",
    `<i>Perintah cepat: <code>/balas ${ticket.code} pesan</code> · <code>/status ${ticket.code} SELESAI</code></i>`,
  ].filter((x) => x !== null) as string[];

  const keyboard: TelegramInlineKeyboard = [];
  const row1: { text: string; callback_data: string }[] = [];
  if (ticket.status !== "DITANGANI" && ticket.status !== "DITUTUP") {
    row1.push({ text: "▶ Ditangani", callback_data: `tkst:${ticket.code}:DITANGANI` });
  }
  if (ticket.status !== "SELESAI" && ticket.status !== "DITUTUP") {
    row1.push({ text: "✅ Selesai", callback_data: `tkst:${ticket.code}:SELESAI` });
  }
  if (ticket.status !== "DITUTUP") {
    row1.push({ text: "🔒 Tutup", callback_data: `tkst:${ticket.code}:DITUTUP` });
  }
  if (row1.length) keyboard.push(row1);

  if (ticket.orderCode) {
    const oc = ticket.orderCode.toUpperCase();
    if (oc.startsWith("ETR-")) {
      keyboard.push([{ text: `🔍 Cek Order ${oc}`, callback_data: `ord:${oc}` }]);
    } else if (oc.startsWith("TRX-") || oc.startsWith("POS-")) {
      keyboard.push([{ text: `🔍 Cek Top-Up ${oc}`, callback_data: `topup:${oc}` }]);
    }
  }

  keyboard.push([
    { text: "🔄 Refresh", callback_data: `tkt:${ticket.code}` },
    { text: "🎫 Antrean", callback_data: "tickets:open" },
    { text: "🌐 Buka Web", url: `${base}/admin/tickets?t=${ticket.code}` },
  ]);

  return { text: lines.join("\n"), keyboard };
}

export async function tgUpdateTicketStatus(
  rawCode: string,
  status: TicketStatus
): Promise<{ ok: boolean; text: string }> {
  if (!TICKET_STATUSES.includes(status)) {
    return { ok: false, text: "Status tiket tidak valid." };
  }
  const code = rawCode.trim().toUpperCase();
  const ticket = await prisma.supportTicket.findUnique({ where: { code } });
  if (!ticket) return { ok: false, text: `Tiket ${code} tidak ditemukan.` };

  const updated = await prisma.supportTicket.update({
    where: { id: ticket.id },
    data: {
      status,
      ...(status === "SELESAI" && !ticket.resolvedAt ? { resolvedAt: new Date() } : {}),
    },
  });

  if (status === "SELESAI" && ticket.status !== "SELESAI") {
    await emailTicketResolved(updated);
  }

  revalidatePath("/admin/tickets");
  revalidatePath("/admin");
  return {
    ok: true,
    text: `✅ Status ${code} -> ${TICKET_STATUS_INFO[status].label}`,
  };
}
