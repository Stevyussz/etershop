/**
 * @file src/app/admin/login/page.tsx
 * @description Admin Login Page.
 *
 * Authenticates the admin using the /api/admin/auth endpoint.
 * After successful login, redirects to the intended page (from ?from= param)
 * or to /admin as a fallback.
 *
 * Displays server error messages directly from the API response
 * to give more informative feedback (e.g., "Password salah. Coba lagi.")
 */

"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";

function LoginForm() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;

    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (res.ok) {
        // Redirect only to internal /admin paths (prevents open redirects)
        const rawFrom = searchParams.get("from") || "/admin";
        const from = rawFrom.startsWith("/admin") && !rawFrom.startsWith("//") ? rawFrom : "/admin";
        router.push(from);
        router.refresh();
      } else {
        // Show the specific error message returned from the API
        setError(data.error || "Login gagal. Periksa kembali password Anda.");
      }
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="px-panel overflow-hidden">
        <div className="grass-top px-6 pb-6 pt-6 text-center text-white">
          <div className="mx-auto grid h-20 w-20 place-items-center bg-[#245910]" style={{ boxShadow: "inset 3px 3px 0 0 rgb(0 0 0 / 0.3)" }}>
            <Sprite name="chest" size={52} />
          </div>
          <h1 className="px-title mt-4 text-3xl" style={{ textShadow: "3px 3px 0 #1D4A0C" }}>Panel Admin</h1>
          <p className="mt-1 text-sm text-[#E8F5DF]">Masuk ke ruang kontrol EterShop</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5 p-6 pt-10">
          <div>
            <label htmlFor="admin-password" className="mb-2 block text-sm font-semibold">Password admin</label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                autoFocus
                placeholder="Masukkan password"
                aria-invalid={!!error || undefined}
                aria-describedby={error ? "login-error" : undefined}
                className="px-input pr-14 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                aria-pressed={showPassword}
                className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center text-ink-2 hover:text-ink"
              >
                <PixelIcon name={showPassword ? "close" : "search"} size={14} />
              </button>
            </div>
          </div>

          <div aria-live="polite">
            {error && (
              <p id="login-error" className="flex items-start gap-2 bg-redstone-l p-3 text-sm font-semibold text-redstone" style={{ boxShadow: "0 0 0 2px #B8322A" }}>
                <PixelIcon name="alert" size={14} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}
          </div>

          <button type="submit" disabled={isLoading || !password.trim()} className="px-btn w-full text-lg">
            {isLoading ? (<><PixelIcon name="refresh" size={16} className="animate-spin" /> Memverifikasi...</>) : (<><PixelIcon name="chest" size={16} /> Masuk</>)}
          </button>
        </form>

        <p className="border-t-[3px] border-dashed border-ink/20 px-6 py-4 text-center text-xs text-ink-2">
          Lupa password? Lu siapa jingg?{" "}
          <code className="font-mono">Data Session lu udah gw pegang</code> di file <code className="font-mono">aowkoakwoakwo</code>
        </p>
      </div>
    </div>
  );
}

/** Wrap with Suspense — required because useSearchParams() is used inside LoginForm */
export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
