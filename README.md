# EterShop

Platform digital storefront & top-up game otomatis milik Eterverse (`https://etershop.eterverse.my.id`), dibangun dengan **Next.js 16 (App Router + React Compiler)**, **React 19**, **Prisma + MongoDB**, **Midtrans QRIS / Snap**, **Digiflazz**, dan **Telegram Bot Command Center**.

## Fitur Utama

### 1. Toko Digital & Jasa Minecraft (`/shop`, `/product/[id]`, `/checkout`, `/pesanan/[code]`)
- Katalog aset & jasa Minecraft beserta varian, flash sale, ulasan pembeli terverifikasi, dan **Smart Cross-Sell** lintas kategori di halaman produk, drawer keranjang, serta checkout.
- Opsi pembayaran fleksibel per produk:
  - **Bayar Penuh (FULL)** langsung via Midtrans QRIS.
  - **DP 50% (DP)** dengan pelunasan saat progres siap.
  - **Konsultasi / Tanya Admin (CONSULT / PERTANYAAN)** lewat halaman pesanan dengan chat 2 arah, lampiran file, dan penentuan harga oleh admin.
- JSON-LD SEO (`Product`, `AggregateRating`, `CollectionPage`, `ItemList`, `FAQPage`) dan notifikasi email pembeli (Resend).

### 2. Top-Up Game Otomatis (`/topup`, `/topup/[game]`, `/lacak`)
- Integrasi penuh **Digiflazz** (sinkronisasi katalog, transaksi prepaid, webhook callback, kasir manual **POS Admin**, dan **Smart Balance Lock** yang otomatis menandai nominal bermodal > saldo efektif Digiflazz sebagai *"Belum tersedia"*).
- **Lacak Pesanan Terpadu (`/lacak`)**: satu pintu untuk melacak `TRX-...`/`POS-...` (Top-Up) maupun `ETR-...` (Toko Minecraft, verifikasi nomor WhatsApp + fitur *Lupa Kode* via WhatsApp + Email). Rute lama `/topup/track` otomatis mengarah permanen ke `/lacak`.
- Penguncian transaksi atomik (`PENDING -> PAID`), rekonsiliasi asinkron `after()`, penyelamatan transaksi stuck (`POST /api/admin/rescue-stuck`), serta refund otomatis Midtrans (`src/lib/midtrans-refund.ts`).

### 3. Admin Command Center (Web `/admin` & Bot Telegram)
- **Web Admin (`/admin`)**: Overview gabungan Toko + Top-Up, toggle cepat **Smart Balance Lock** (+ buffer saldo di `/admin/settings`), kelola pesanan & chat, produk, voucher, POS, dan transaksi.
- **Telegram Command Center**:
  - Tombol interaktif inline (`callback_query`) pada notifikasi pesanan, pembayaran, chat, saldo menipis, dan top-up gagal.
  - Perintah lengkap: `/menu`, `/today`, `/orders`, `/cek <kode>`, `/harga <kode> <nominal>`, `/status <kode> <status>`, `/lunas <kode>`, `/balas <kode> <pesan>`, `/saldo`, `/lock [on|off]`, `/rescue`.
  - Reply notifikasi pesan pembeli dengan teks, **foto, maupun file/dokumen** (maks 4 MB) langsung masuk ke chat halaman pesanan.
  - Smart Anti-Spam Alert (saldo Digiflazz di bawah batas `TELEGRAM_LOW_BALANCE_THRESHOLD`, maks 1x/6 jam; top-up gagal/stuck; status refund) + endpoint cron rekap harian `GET/POST /api/cron/telegram-digest` (`?rescue=1` opsional).

## Environment Variables

Salin ke `.env`:
- **Database**: `MONGODB_URL` (MongoDB connection string)
- **Auth Admin & Cron**: `ADMIN_PASSWORD`, `SESSION_SECRET`, `ADMIN_SECRET` / `CRON_SECRET`
- **Midtrans**: `MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION` (`true`/`false`), `NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION`
- **Digiflazz**: `DIGIFLAZZ_USERNAME`, `DIGIFLAZZ_API_KEY`, `DIGIFLAZZ_WEBHOOK_SECRET`, `FIXIE_URL` (wajib di production untuk IP whitelist)
- **Telegram Command Center**: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET` (opsional), `TELEGRAM_LOW_BALANCE_THRESHOLD` (opsional, default `200000`)
- **Email Transaksional (Resend, opsional)**: `RESEND_API_KEY`, `EMAIL_FROM`
- **App URL**: `NEXT_PUBLIC_APP_URL`

## Menjalankan Secara Lokal

```bash
npm install
npx prisma generate
npm run dev
```

## Scripts Penting

- `npm run dev` — Menjalankan server pengembangan Next.js.
- `npm run lint` — Menjalankan ESLint (`eslint-config-next`).
- `npx tsc --noEmit` — Verifikasi tipe TypeScript.
- `npm run build` — Build aplikasi untuk production.
- `npm run sync` — Sinkronisasi katalog produk Digiflazz via `src/scripts/sync-digiflazz.ts`.
