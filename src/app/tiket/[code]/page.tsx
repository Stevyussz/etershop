import type { Metadata } from "next";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { timingSafeEqual } from "@/lib/session";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { waLink } from "@/lib/site";
import type { TicketPriority, TicketStatus, TicketType } from "@/lib/ticketStatus";
import TicketClient from "./TicketClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Tiket Penanganan",
  robots: { index: false, follow: false },
};

export default async function TicketDetailPage(props: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { code } = await props.params;
  const { t } = await props.searchParams;
  const cleanCode = code.trim().toUpperCase();

  let ticket = null;
  try {
    ticket = await prisma.supportTicket.findUnique({ where: { code: cleanCode } });
  } catch (e) {
    console.error("[TicketDetailPage]", e);
  }

  if (!ticket || !t || !timingSafeEqual(t, ticket.accessToken)) {
    return (
      <div className="container mx-auto px-4 pt-14">
        <section className="px-panel mx-auto max-w-lg p-8 text-center">
          <div className="px-slot mx-auto grid h-24 w-24 place-items-center">
            <Sprite name="ticket" size={60} />
          </div>
          <h1 className="px-title mt-5 text-3xl">Link tiket tidak valid</h1>
          <p className="mt-2 text-ink-2">
            Buka tiket lewat link lengkapnya (termasuk kode rahasia di belakangnya). Kalau link hilang, pulihkan lewat halaman Lacak Pesanan &amp; Tiket.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Link href={`/lacak?code=${encodeURIComponent(cleanCode)}`} className="px-btn">
              <PixelIcon name="map" size={14} /> Pulihkan di /lacak
            </Link>
            <a
              href={waLink(`Halo Admin EterShop, saya ingin meminta link untuk tiket ${cleanCode}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-btn px-btn-cream"
            >
              <PixelIcon name="chat" size={14} /> Chat admin
            </a>
          </div>
        </section>
      </div>
    );
  }

  return (
    <TicketClient
      token={t}
      ticket={{
        code: ticket.code,
        type: ticket.type as TicketType,
        priority: ticket.priority as TicketPriority,
        status: ticket.status as TicketStatus,
        subject: ticket.subject,
        orderCode: ticket.orderCode,
        reporterName: ticket.reporterName,
        whatsapp: ticket.whatsapp,
        satisfactionRating: ticket.satisfactionRating,
        satisfactionNote: ticket.satisfactionNote,
        createdAt: ticket.createdAt.toISOString(),
        resolvedAt: ticket.resolvedAt ? ticket.resolvedAt.toISOString() : null,
      }}
    />
  );
}
