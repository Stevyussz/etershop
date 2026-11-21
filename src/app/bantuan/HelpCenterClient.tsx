"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { SavedTickets } from "@/components/ticket/SavedTickets";
import { ACCEPT, ALLOWED_FILE_TYPES, MAX_FILE_BYTES, fileExt, formatBytes } from "@/lib/fileTypes";
import { saveTicketHistory } from "@/lib/ticketHistory";
import {
  TICKET_TYPE_INFO,
  TICKET_TYPES,
  type TicketType,
} from "@/lib/ticketStatus";
import { ADMIN_WA_CATALOG } from "@/lib/site";
import { achievement } from "@/lib/toastStore";

const PROFILE_KEY = "etershop-buyer";

interface SavedBuyerProfile {
  name?: string;
  wa?: string;
  email?: string;
  discord?: string;
}

function readBuyerProfileOnce(): SavedBuyerProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedBuyerProfile | null;
    return parsed && (parsed.name || parsed.wa || parsed.email) ? parsed : null;
  } catch {
    return null;
  }
}

export default function HelpCenterClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawParamType = (searchParams.get("type") || "").trim().toUpperCase();
  const initialType: TicketType = TICKET_TYPES.includes(rawParamType as TicketType)
    ? (rawParamType as TicketType)
    : "BANTUAN";
  const initialOrder = (searchParams.get("order") || "").trim().toUpperCase();

  const [type, setType] = useState<TicketType>(initialType);
  const [subject, setSubject] = useState("");
  const [orderCode, setOrderCode] = useState(initialOrder);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [wa, setWa] = useState("");
  const [email, setEmail] = useState("");
  const [discord, setDiscord] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedProfileHint, setCopiedProfileHint] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const info = TICKET_TYPE_INFO[type];

  const questSteps = useMemo(
    () => [
      Boolean(type),
      subject.trim().length >= 4 && message.trim().length >= 10,
      name.trim().length >= 2 && wa.replace(/\D/g, "").length >= 9,
    ],
    [type, subject, message, name, wa]
  );
  const completedCount = questSteps.filter(Boolean).length;
  const progressPct = Math.round((completedCount / 3) * 100);

  const handleFileChange = (picked: File | null | undefined) => {
    setError(null);
    if (!picked) {
      setFile(null);
      return;
    }
    const ext = fileExt(picked.name);
    if (!ALLOWED_FILE_TYPES[ext] && !/^image\/(png|jpeg|webp|gif)$/.test(picked.type)) {
      setError("Format file belum didukung. Kirim gambar (PNG/JPG/WEBP), PDF, atau ZIP.");
      return;
    }
    if (picked.size > MAX_FILE_BYTES) {
      setError("Ukuran file maksimal 4 MB. Untuk file besar, tempelkan link Google Drive di deskripsi.");
      return;
    }
    setFile(picked);
  };

  const applySavedProfile = () => {
    const p = readBuyerProfileOnce();
    if (!p) {
      setCopiedProfileHint("Belum ada data checkout tersimpan di browser ini.");
      return;
    }
    if (p.name && !name) setName(p.name);
    if (p.wa && !wa) setWa(p.wa);
    if (p.email && !email) setEmail(p.email);
    if (p.discord && !discord) setDiscord(p.discord);
    setCopiedProfileHint("Data kontak terakhir berhasil diisi.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (subject.trim().length < 4) {
      setError("Isi subjek tiket minimal 4 karakter.");
      document.getElementById("tk-subject")?.focus();
      return;
    }
    if (message.trim().length < 10) {
      setError("Jelaskan detail kendala atau saranmu minimal 10 karakter.");
      document.getElementById("tk-message")?.focus();
      return;
    }
    if (name.trim().length < 2) {
      setError("Nama lengkap atau panggilan wajib diisi.");
      document.getElementById("tk-name")?.focus();
      return;
    }
    if (wa.replace(/\D/g, "").length < 9) {
      setError("Masukkan nomor WhatsApp aktif yang valid.");
      document.getElementById("tk-wa")?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.set("type", type);
      fd.set("subject", subject.trim());
      fd.set("message", message.trim());
      fd.set("orderCode", orderCode.trim().toUpperCase());
      fd.set("reporterName", name.trim());
      fd.set("whatsapp", wa.trim());
      fd.set("email", email.trim());
      fd.set("discord", discord.trim());
      if (file) fd.set("file", file);

      const res = await fetch("/api/tickets", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as {
        code?: string;
        token?: string;
        url?: string;
        error?: string;
      };

      if (!res.ok || !data.code || !data.token || !data.url) {
        setError(data.error || "Gagal mengirim tiket. Coba lagi.");
        setSubmitting(false);
        return;
      }

      saveTicketHistory({
        code: data.code,
        token: data.token,
        subject: subject.trim(),
        type,
        status: "TERBUKA",
      });

      try {
        localStorage.setItem(
          PROFILE_KEY,
          JSON.stringify({ name: name.trim(), wa: wa.trim(), discord: discord.trim(), email: email.trim() })
        );
      } catch {}

      achievement({
        title: `Tiket ${data.code} terkirim`,
        detail: "Pantau balasan admin langsung di halaman tiketmu.",
        sprite: "ticket",
      });

      router.push(data.url);
    } catch {
      setError("Koneksi terputus saat mengirim tiket. Coba lagi.");
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-24 sm:pb-0">
      {/* Custom Illustrated Pixel Hero */}
      <section className="border-b-[3px] border-ink bg-panel-2 py-10 md:py-12" aria-labelledby="help-title">
        <div className="container mx-auto grid items-center gap-8 px-4 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-grass-d">
              <PixelIcon name="chat" size={14} /> Pos Bantuan Guild EterShop
            </p>
            <h1 id="help-title" className="px-title px-title-shadow mt-2 text-4xl sm:text-5xl">
              Bantuan, keluhan &amp; saran
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-2">
              Ada kendala top-up, pesanan Toko Minecraft, bug, atau ide fitur baru? Buat tiket penanganan resmi agar punya nomor antrean jelas, chat 2 arah, dan bukti lampiran tersimpan rapi.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/lacak" className="px-btn px-btn-cream px-btn-sm">
                <PixelIcon name="map" size={14} /> Lacak Tiket / Pesanan
              </Link>
              <Link href="/faq" className="px-btn px-btn-cream px-btn-sm">
                <PixelIcon name="info" size={14} /> Baca FAQ Dulu
              </Link>
              <a
                href={ADMIN_WA_CATALOG}
                target="_blank"
                rel="noopener noreferrer"
                className="px-btn px-btn-gold px-btn-sm"
              >
                <PixelIcon name="phone" size={14} /> WhatsApp Admin
              </a>
            </div>
          </div>

          <div className="px-panel overflow-hidden bg-cream">
            <Image
              src="/tickets/hero-helpdesk.png"
              alt="Ilustrasi Pos Bantuan EterShop bergaya blok pixel Minecraft"
              width={1376}
              height={768}
              priority
              className="h-auto w-full object-cover"
            />
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 pt-10">
        <div className="mx-auto max-w-3xl">
          {/* Quest Progress Bar */}
          <div className="px-panel mb-8 bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-[0.08em] text-ink-2">
              <span>Progres Pengajuan Tiket</span>
              <span className="font-pixel text-sm text-grass-d">{completedCount}/3 langkah</span>
            </div>
            <div
              className="px-bar mt-2"
              role="progressbar"
              aria-label="Kelengkapan form tiket"
              aria-valuemin={0}
              aria-valuemax={3}
              aria-valuenow={completedCount}
            >
              <span style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* STEP 1: Category Selection with Custom Pixel Art */}
            <section className="px-panel p-5 md:p-7" aria-labelledby="tkt-step1">
              <div className="mb-5 flex items-center gap-3">
                <span className="px-slot grid h-10 w-10 place-items-center font-pixel text-xl">
                  {questSteps[0] ? <PixelIcon name="check" size={16} className="text-grass-d" /> : "1"}
                </span>
                <div>
                  <h2 id="tkt-step1" className="font-pixel text-2xl">Pilih jenis tiket</h2>
                  <p className="text-xs text-ink-2">Pilih jalur agar ditangani dengan prioritas yang tepat.</p>
                </div>
              </div>

              <div role="radiogroup" aria-labelledby="tkt-step1" className="grid gap-4 sm:grid-cols-3">
                {TICKET_TYPES.map((key) => {
                  const item = TICKET_TYPE_INFO[key];
                  const selected = type === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setType(key);
                        setError(null);
                      }}
                      className={`px-slot hover-bob flex flex-col items-center gap-3 p-4 text-center ${
                        selected ? "is-selected" : ""
                      }`}
                    >
                      <span className="relative block h-20 w-20 overflow-hidden border-2 border-ink bg-cream">
                        <Image
                          src={item.artPath}
                          alt=""
                          width={80}
                          height={80}
                          className="h-full w-full object-cover"
                        />
                      </span>
                      <span>
                        <span className="block font-pixel text-lg text-ink">{item.label}</span>
                        <span className="mt-1 block text-xs leading-snug text-ink-2">
                          {item.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* STEP 2: Details & Proof */}
            <section className="px-panel p-5 md:p-7" aria-labelledby="tkt-step2">
              <div className="mb-5 flex items-center gap-3">
                <span className="px-slot grid h-10 w-10 place-items-center font-pixel text-xl">
                  {questSteps[1] ? <PixelIcon name="check" size={16} className="text-grass-d" /> : "2"}
                </span>
                <div>
                  <h2 id="tkt-step2" className="font-pixel text-2xl">Detail laporan &amp; bukti</h2>
                  <p className="text-xs text-ink-2">Ceritakan jelas supaya admin langsung paham tanpa bolak-balik tanya.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr]">
                  <div>
                    <label htmlFor="tk-subject" className="mb-1.5 block text-sm font-semibold">
                      Judul / Subjek <span className="text-redstone">*</span>
                    </label>
                    <input
                      id="tk-subject"
                      type="text"
                      required
                      minLength={4}
                      maxLength={120}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={info.placeholderSubject}
                      className="px-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="tk-order" className="mb-1.5 block text-sm font-semibold">
                      Kode Order Terkait <span className="font-normal text-ink-2">(opsional)</span>
                    </label>
                    <input
                      id="tk-order"
                      type="text"
                      maxLength={40}
                      value={orderCode}
                      onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                      placeholder="TRX-... / POS-... / ETR-..."
                      className="px-input font-mono uppercase placeholder:normal-case"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="tk-message" className="mb-1.5 block text-sm font-semibold">
                    Penjelasan Lengkap <span className="text-redstone">*</span>
                  </label>
                  <textarea
                    id="tk-message"
                    rows={5}
                    required
                    minLength={10}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={info.placeholderBody}
                    className="px-input min-h-32"
                  />
                  <p className="mt-1 text-right text-xs text-ink-2">{message.length}/2000</p>
                </div>

                <div className="px-flat bg-panel-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">Lampirkan Screenshot / Bukti (opsional)</p>
                      <p className="text-xs text-ink-2">PNG, JPG, WEBP, PDF, atau ZIP. Maksimal 4 MB.</p>
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept={`${ACCEPT},image/*`}
                      className="sr-only"
                      onChange={(e) => handleFileChange(e.target.files?.[0])}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="px-btn px-btn-cream px-btn-sm"
                      >
                        <PixelIcon name="clip" size={14} /> {file ? "Ganti file" : "Pilih file"}
                      </button>
                      {file && (
                        <button
                          type="button"
                          onClick={() => {
                            setFile(null);
                            if (fileRef.current) fileRef.current.value = "";
                          }}
                          className="px-btn px-btn-red px-btn-icon"
                          aria-label="Hapus lampiran"
                        >
                          <PixelIcon name="trash" size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                  {file && (
                    <p className="mt-2.5 flex items-center gap-2 text-xs font-semibold text-grass-d">
                      <PixelIcon name="check" size={12} /> {file.name} ({formatBytes(file.size)})
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* STEP 3: Reporter Info */}
            <section className="px-panel p-5 md:p-7" aria-labelledby="tkt-step3">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="px-slot grid h-10 w-10 place-items-center font-pixel text-xl">
                    {questSteps[2] ? <PixelIcon name="check" size={16} className="text-grass-d" /> : "3"}
                  </span>
                  <div>
                    <h2 id="tkt-step3" className="font-pixel text-2xl">Data kontak kamu</h2>
                    <p className="text-xs text-ink-2">Dipakai untuk memverifikasi kepemilikan tiket di /lacak &amp; notifikasi balasan.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={applySavedProfile}
                  className="px-btn px-btn-cream px-btn-sm"
                >
                  Isi dari checkout terakhir
                </button>
              </div>
              {copiedProfileHint && (
                <p className="mb-3 text-xs font-semibold text-ink-2">{copiedProfileHint}</p>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="tk-name" className="mb-1.5 block text-sm font-semibold">
                    Nama <span className="text-redstone">*</span>
                  </label>
                  <input
                    id="tk-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama atau nickname"
                    className="px-input"
                  />
                </div>
                <div>
                  <label htmlFor="tk-wa" className="mb-1.5 block text-sm font-semibold">
                    Nomor WhatsApp <span className="text-redstone">*</span>
                  </label>
                  <input
                    id="tk-wa"
                    type="tel"
                    inputMode="tel"
                    required
                    value={wa}
                    onChange={(e) => setWa(e.target.value)}
                    placeholder="081234567890"
                    className="px-input font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="tk-email" className="mb-1.5 block text-sm font-semibold">
                    Email <span className="font-normal text-ink-2">(opsional, disarankan)</span>
                  </label>
                  <input
                    id="tk-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="kamu@gmail.com"
                    className="px-input"
                  />
                  <p className="mt-1 text-xs text-ink-2">Dapat email saat admin membalas atau tiket selesai.</p>
                </div>
                <div>
                  <label htmlFor="tk-dc" className="mb-1.5 block text-sm font-semibold">
                    Discord <span className="font-normal text-ink-2">(opsional)</span>
                  </label>
                  <input
                    id="tk-dc"
                    type="text"
                    value={discord}
                    onChange={(e) => setDiscord(e.target.value)}
                    placeholder="username"
                    className="px-input"
                  />
                </div>
              </div>
            </section>

            {error && (
              <div
                role="alert"
                className="px-flat flex items-start gap-2.5 bg-redstone-l p-4 text-sm font-semibold text-redstone"
              >
                <PixelIcon name="alert" size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="flex items-center gap-2 text-xs text-ink-2">
                <Sprite name="bell" size={20} />
                Tiket langsung masuk ke Telegram &amp; Dashboard Admin EterShop.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="px-btn w-full sm:w-auto text-lg"
                style={{ minHeight: 52 }}
              >
                {submitting ? (
                  <>
                    <PixelIcon name="refresh" size={16} className="animate-spin" /> Mengirim Tiket...
                  </>
                ) : (
                  <>
                    <PixelIcon name="scroll" size={16} /> Kirim Tiket Sekarang
                  </>
                )}
              </button>
            </div>
          </form>

          <SavedTickets />
        </div>
      </div>
    </div>
  );
}
