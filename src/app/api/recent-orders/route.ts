/**
 * Public feed of recent SUCCESSFUL orders for the storefront activity toast.
 * Returns only product name and time. No buyer data, no IDs, no prices.
 */
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const revalidate = 60;

export async function GET() {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const rows = await prisma.topupTransaction.findMany({
      where: { status: "SUCCESS", createdAt: { gte: since } },
      select: { productName: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    });
    return NextResponse.json({ orders: rows.map((r) => ({ product: r.productName, at: r.createdAt.toISOString() })) });
  } catch {
    return NextResponse.json({ orders: [] });
  }
}
