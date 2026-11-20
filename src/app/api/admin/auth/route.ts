/**
 * @file src/app/api/admin/auth/route.ts
 * @description Admin authentication API.
 */

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  createSessionToken,
  isAdminConfigured,
  timingSafeEqual,
} from "@/lib/session";
import { clientIp, createRateLimiter } from "@/lib/rateLimit";

const failedLogins = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5 });

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  try {
    if (failedLogins.isLimited(ip)) {
      return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi dalam 10 menit." }, { status: 429 });
    }

    const { password } = await req.json();
    if (!password || typeof password !== "string") {
      return NextResponse.json({ error: "Password wajib diisi." }, { status: 400 });
    }

    if (!isAdminConfigured()) {
      console.error("[Auth] ADMIN_PASSWORD is not set. Admin login is disabled.");
      return NextResponse.json(
        { error: "Login admin belum dikonfigurasi. Set ADMIN_PASSWORD di environment server (Vercel)." },
        { status: 503 }
      );
    }

    if (!timingSafeEqual(password, process.env.ADMIN_PASSWORD!)) {
      failedLogins.record(ip);
      console.warn(`[Auth] Failed login attempt from IP: ${ip}`);
      await new Promise((r) => setTimeout(r, 600));
      return NextResponse.json({ error: "Password salah. Coba lagi." }, { status: 401 });
    }

    failedLogins.reset(ip);
    const token = await createSessionToken();
    if (!token) {
      return NextResponse.json({ error: "Gagal membuat sesi. Periksa konfigurasi server." }, { status: 500 });
    }

    const cookieStore = await cookies();
    cookieStore.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    console.log("[Auth] Admin login successful.");
    return NextResponse.json({ success: true, message: "Login berhasil" });
  } catch (error) {
    console.error("[Auth] Login error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan server." }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE_NAME);
    return NextResponse.json({ success: true, message: "Logout berhasil." });
  } catch (error) {
    console.error("[Auth] Logout error:", error);
    return NextResponse.json({ error: "Gagal logout." }, { status: 500 });
  }
}
