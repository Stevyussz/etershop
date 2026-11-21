/**
 * Support ticket file attachments stored safely in MongoDB (max 4 MB per file, strict MIME allowlist).
 */
import prisma from "@/lib/prisma";
import { ALLOWED_FILE_TYPES as ALLOWED, MAX_FILE_BYTES } from "@/lib/fileTypes";
import { cleanName, FileError } from "@/lib/shopFiles";

export { FileError } from "@/lib/shopFiles";
export const MAX_FILES_PER_TICKET = 30;

export async function storeTicketFileBuffer(
  ticketId: string,
  originalName: string,
  data: Buffer,
  uploader: "USER" | "ADMIN"
) {
  if (!Buffer.isBuffer(data) || data.length <= 0) throw new FileError("File kosong.");
  if (data.length > MAX_FILE_BYTES) {
    throw new FileError("File terlalu besar (maks 4 MB). Untuk file besar, kirim link Google Drive.");
  }
  const name = cleanName(originalName);
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  const mime = ALLOWED[ext];
  if (!mime) {
    throw new FileError("Jenis file ini belum didukung. Kirim gambar (PNG/JPG/WEBP), PDF, atau ZIP.");
  }
  const count = await prisma.ticketFile.count({ where: { ticketId } });
  if (count >= MAX_FILES_PER_TICKET) {
    throw new FileError("Batas file untuk tiket ini sudah penuh. Kirim lewat link ya.");
  }
  return prisma.ticketFile.create({
    data: { ticketId, name, mime, size: data.length, data, uploader },
    select: { id: true, name: true, mime: true, size: true },
  });
}

export async function storeTicketFile(
  ticketId: string,
  file: File,
  uploader: "USER" | "ADMIN"
) {
  if (!file || typeof file.arrayBuffer !== "function") throw new FileError("File tidak terbaca.");
  if (file.size <= 0) throw new FileError("File kosong.");
  if (file.size > MAX_FILE_BYTES) {
    throw new FileError("File terlalu besar (maks 4 MB). Untuk file besar, kirim link Google Drive.");
  }
  const data = Buffer.from(await file.arrayBuffer());
  return storeTicketFileBuffer(ticketId, file.name, data, uploader);
}
