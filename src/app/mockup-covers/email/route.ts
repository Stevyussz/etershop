/** Internal preview of buyer emails. ENABLE_MOCKUPS=1 only; nothing is sent. */
import { NextRequest } from "next/server";
import { previewEmail } from "@/lib/shopEmails";

export async function GET(req: NextRequest) {
  if (process.env.ENABLE_MOCKUPS !== "1") return new Response("Not found", { status: 404 });
  return new Response(previewEmail(req.nextUrl.searchParams.get("k") || "paid"), { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
