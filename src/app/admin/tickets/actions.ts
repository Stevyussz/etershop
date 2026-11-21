"use server";

/**
 * @file src/app/admin/tickets/actions.ts
 * @description Server actions for managing support tickets (status, priority, and admin chat replies).
 */
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { AdminInputError, runAdminActionData, type ActionResult } from "@/lib/adminAction";
import { emailTicketResolved } from "@/lib/ticketEmails";
import {
  cleanTicketBody,
  listTicketMessages,
  postAdminTicketMessage,
  type TicketChatMessage,
} from "@/lib/tickets";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/ticketStatus";

export async function updateTicketMeta(
  id: string,
  input: { status?: TicketStatus; priority?: TicketPriority }
): Promise<ActionResult<{ status: TicketStatus; priority: TicketPriority; resolvedAt: string | null }>> {
  return runAdminActionData("TicketsAdmin", async () => {
    if (!input.status && !input.priority) {
      throw new AdminInputError("Pilih status atau prioritas yang ingin diubah.");
    }
    if (input.status && !TICKET_STATUSES.includes(input.status)) {
      throw new AdminInputError("Status tiket tidak valid.");
    }
    if (input.priority && !TICKET_PRIORITIES.includes(input.priority)) {
      throw new AdminInputError("Prioritas tiket tidak valid.");
    }

    const existing = await prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) throw new AdminInputError("Tiket tidak ditemukan.");

    const nextStatus = (input.status ?? existing.status) as TicketStatus;
    const nextPriority = (input.priority ?? existing.priority) as TicketPriority;
    const isResolved = nextStatus === "SELESAI" || nextStatus === "DITUTUP";
    const resolvedAt = isResolved ? existing.resolvedAt ?? new Date() : null;

    const updated = await prisma.supportTicket.update({
      where: { id },
      data: {
        status: nextStatus,
        priority: nextPriority,
        resolvedAt,
      },
    });

    if (nextStatus === "SELESAI" && existing.status !== "SELESAI") {
      await emailTicketResolved(updated).catch(() => {});
    }

    revalidatePath("/admin/tickets");
    revalidatePath("/admin");

    return {
      data: {
        status: nextStatus,
        priority: nextPriority,
        resolvedAt: updated.resolvedAt?.toISOString() ?? null,
      },
      message: "Status & prioritas tiket diperbarui.",
    };
  });
}

export async function getTicketMessagesAdmin(
  ticketId: string
): Promise<ActionResult<TicketChatMessage[]>> {
  return runAdminActionData("TicketsAdminChat", async () => ({
    data: await listTicketMessages(ticketId, "ADMIN"),
  }));
}

export async function sendAdminTicketReply(
  ticketId: string,
  body: string
): Promise<ActionResult<TicketChatMessage>> {
  return runAdminActionData("TicketsAdminChat", async () => {
    const text = cleanTicketBody(body);
    if (!text) throw new AdminInputError("Balasan masih kosong.");
    const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new AdminInputError("Tiket tidak ditemukan.");
    const msg = await postAdminTicketMessage(ticketId, text, false);
    revalidatePath("/admin/tickets");
    revalidatePath("/admin");
    return { data: msg, message: "Balasan terkirim ke halaman tiket." };
  });
}
