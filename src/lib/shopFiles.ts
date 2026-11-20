/**
 * Chat attachments stored in MongoDB (no external storage needed).
 * Limit sits under Vercel's 4.5 MB request body cap; images are compressed in the browser first.
 */
import prisma from "@/lib/prisma";
import { ALLOWED_FILE_TYPES as ALLOWED, MAX_FILE_BYTES } from "@/lib/fileTypes";

export { INLINE_IMAGE } from "@/lib/fileTypes";
export const MAX_FILES_PER_ORDER = 40;

export class FileError extends Error {}

export function cleanName(name: string) {
  const n = name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_").replace(/\s+/g, " ").trim().slice(-120);
  return n || "file";
}

/** Validates a raw Buffer and stores it as a ShopFile attachment. Returns stored metadata. */
export async function storeFileBuffer(
  orderId: string,
  originalName: string,
  data: Buffer,
  uploader: "BUYER" | "ADMIN"
) {
  if (!Buffer.isBuffer(data) || data.length <= 0) throw new FileError("File kosong.");
  if (data.length > MAX_FILE_BYTES) {
    throw new FileError("File terlalu besar (maks 4 MB). Untuk file besar, kirim link Google Drive.");
  }
  const name = cleanName(originalName);
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  const mime = ALLOWED[ext];
  if (!mime) {
    throw new FileError("Jenis file ini belum didukung. Kirim gambar, PDF, ZIP, atau file Minecraft (.mcpack, .mcworld, .jar).");
  }
  const count = await prisma.shopFile.count({ where: { orderId } });
  if (count >= MAX_FILES_PER_ORDER) {
    throw new FileError("Batas file untuk pesanan ini sudah penuh. Kirim lewat link ya.");
  }
  return prisma.shopFile.create({
    data: { orderId, name, mime, size: data.length, data, uploader },
    select: { id: true, name: true, mime: true, size: true },
  });
}

/** Validates and stores an uploaded File. Returns the stored metadata. */
export async function storeFile(orderId: string, file: File, uploader: "BUYER" | "ADMIN") {
  if (!file || typeof file.arrayBuffer !== "function") throw new FileError("File tidak terbaca.");
  if (file.size <= 0) throw new FileError("File kosong.");
  if (file.size > MAX_FILE_BYTES) {
    throw new FileError("File terlalu besar (maks 4 MB). Untuk file besar, kirim link Google Drive.");
  }
  const data = Buffer.from(await file.arrayBuffer());
  return storeFileBuffer(orderId, file.name, data, uploader);
}

export const fileUrl = (id: string) => `/api/shop/files/${id}`;
