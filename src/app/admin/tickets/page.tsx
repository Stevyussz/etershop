import prisma from "@/lib/prisma";
import { appBaseUrl } from "@/lib/site";
import type { TicketPriority, TicketStatus, TicketType } from "@/lib/ticketStatus";
import TicketsAdminClient, { type AdminTicket } from "./TicketsAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminTicketsPage(props: {
  searchParams: Promise<{ t?: string }>;
}) {
  const { t } = await props.searchParams;
  let tickets: AdminTicket[] = [];
  let loadFailed = false;

  try {
    const rows = await prisma.supportTicket.findMany({
      orderBy: [{ updatedAt: "desc" }],
      take: 300,
      include: {
        _count: {
          select: { messages: { where: { sender: "USER", readByAdmin: false } } },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { body: true, sender: true, fileName: true, createdAt: true },
        },
      },
    });

    tickets = rows.map((r) => {
      const last = r.messages[0];
      return {
        id: r.id,
        code: r.code,
        accessToken: r.accessToken,
        type: (r.type as TicketType) || "BANTUAN",
        priority: (r.priority as TicketPriority) || "NORMAL",
        status: (r.status as TicketStatus) || "TERBUKA",
        subject: r.subject,
        orderCode: r.orderCode,
        reporterName: r.reporterName,
        whatsapp: r.whatsapp,
        email: r.email,
        discord: r.discord,
        satisfactionRating: r.satisfactionRating,
        satisfactionNote: r.satisfactionNote,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        resolvedAt: r.resolvedAt?.toISOString() ?? null,
        unread: r._count.messages,
        lastMessage: last
          ? {
              body: last.body || (last.fileName ? `📎 ${last.fileName}` : ""),
              sender: last.sender === "ADMIN" ? "ADMIN" : "USER",
              createdAt: last.createdAt.toISOString(),
            }
          : null,
      };
    });
  } catch (e) {
    console.error("[AdminTicketsPage]", e);
    loadFailed = true;
  }

  return (
    <TicketsAdminClient
      tickets={tickets}
      loadFailed={loadFailed}
      openCode={t ?? null}
      appUrl={appBaseUrl()}
    />
  );
}
