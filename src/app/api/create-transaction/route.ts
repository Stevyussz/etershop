/**
 * @file src/app/api/create-transaction/route.ts
 * @description API route for creating a new topup transaction via Midtrans Core API (QRIS),
 * with automatic Snap Payment Page fallback when Core API QRIS is not enabled.
 */

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  createQrisCharge,
  createSnapLink,
  isChannelNotActivated,
  MidtransTimeoutError,
  setupErrorMessage,
} from "@/lib/midtrans";
import { appBaseUrl } from "@/lib/site";
import { generateOrderId } from "@/lib/serverCrypto";
import { validateVoucher } from "@/lib/vouchers";
import { getEffectiveTopupBalanceState, isProductBalanceLocked } from "@/lib/topupBalanceLock";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      sku?: unknown;
      voucherCode?: unknown;
      gameId?: unknown;
      zoneId?: unknown;
    };
    const sku = typeof body.sku === "string" ? body.sku.trim() : "";
    const voucherCode = typeof body.voucherCode === "string" ? body.voucherCode.trim() : "";
    const gameId = typeof body.gameId === "string" ? body.gameId.trim() : "";
    const zoneId = typeof body.zoneId === "string" ? body.zoneId.trim() : "";

    if (!sku) {
      return NextResponse.json({ error: "Field 'sku' wajib diisi." }, { status: 400 });
    }
    if (!gameId) {
      return NextResponse.json({ error: "Field 'gameId' wajib diisi." }, { status: 400 });
    }

    const [product, settings, lockState] = await Promise.all([
      prisma.topupProduct.findUnique({ where: { sku } }),
      prisma.siteSettings.findUnique({ where: { id: "main" } }),
      getEffectiveTopupBalanceState(),
    ]);

    if (!product) {
      return NextResponse.json({ error: "Produk tidak ditemukan. Mungkin sudah tidak tersedia." }, { status: 404 });
    }
    if (!product.isActive) {
      return NextResponse.json({ error: "Produk ini sedang tidak aktif. Silakan pilih produk lain." }, { status: 410 });
    }
    if (product.isGangguan) {
      return NextResponse.json({ error: "Server penyedia sedang gangguan untuk produk ini. Mohon coba produk lain." }, { status: 503 });
    }
    if (isProductBalanceLocked(product.originalPrice, lockState)) {
      return NextResponse.json(
        { error: "Nominal ini sedang belum tersedia sementara. Silakan pilih nominal lain atau hubungi admin via WhatsApp." },
        { status: 503 }
      );
    }

    let basePrice = product.price;
    const now = new Date();
    if (
      product.isFlashSale &&
      product.flashSalePrice &&
      settings?.countdownEnd &&
      new Date(settings.countdownEnd) > now
    ) {
      basePrice = product.flashSalePrice;
    }

    let discount = 0;
    let voucherId: string | null = null;
    if (voucherCode) {
      const vRes = await validateVoucher(voucherCode, basePrice, "TOPUP");
      if (vRes.success) {
        discount = vRes.discount;
        voucherId = vRes.voucherId;
      } else {
        return NextResponse.json({ error: `Voucher gagal diterapkan: ${vRes.message}` }, { status: 400 });
      }
    }

    const finalPrice = Math.max(1000, Math.round(basePrice - discount));
    const orderId = generateOrderId();
    const appUrl = appBaseUrl();

    try {
      const charge = await createQrisCharge({
        orderId,
        amount: finalPrice,
        itemName: product.name,
        itemId: product.sku,
        category: product.brand,
      });

      await prisma.topupTransaction.create({
        data: {
          orderId,
          gameId,
          zoneId: zoneId || null,
          sku: product.sku,
          productName: product.name,
          price: finalPrice,
          cost: product.originalPrice || 0,
          discount,
          voucherId,
          status: "PENDING",
          snapToken: charge.qrString,
        },
      });

      return NextResponse.json({
        orderId,
        qrString: charge.qrString,
        qrImageUrl: charge.qrImageUrl,
        expiredAt: charge.expiredAt.toISOString(),
        amount: finalPrice,
      });
    } catch (err: unknown) {
      if (err instanceof MidtransTimeoutError) {
        return NextResponse.json(
          { error: "Gagal membuat transaksi: Server pembayaran tidak merespons (timeout)." },
          { status: 504 }
        );
      }

      const rawMsg = err instanceof Error ? err.message : "Unknown error";
      if (isChannelNotActivated(rawMsg)) {
        const snap = await createSnapLink({
          orderId,
          amount: finalPrice,
          itemName: product.name,
          finishUrl: `${appUrl}/topup/success`,
        });
        await prisma.topupTransaction.create({
          data: {
            orderId,
            gameId,
            zoneId: zoneId || null,
            sku: product.sku,
            productName: product.name,
            price: finalPrice,
            cost: product.originalPrice || 0,
            discount,
            voucherId,
            status: "PENDING",
            snapToken: snap.token,
          },
        });
        return NextResponse.json({
          orderId,
          snapUrl: snap.redirectUrl,
          amount: finalPrice,
          expiredAt: snap.expiredAt.toISOString(),
        });
      }

      return NextResponse.json(
        { error: (await setupErrorMessage(rawMsg)) ?? rawMsg },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("[CreateTransaction] Unexpected error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan internal." }, { status: 500 });
  }
}
