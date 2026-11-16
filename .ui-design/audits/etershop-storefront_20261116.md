# Accessibility Audit Report

**Audit ID:** etershop-storefront_20261116
**Date:** 2026-11-16
**Target:** halaman pembeli EterShop (Top Up + Shop), tanpa admin
**WCAG Level:** AA, WCAG 2.1
**Metode:** analisis kode statis + kalkulasi kontras. App tidak dijalankan, belum ada uji axe/screen reader.

## Executive Summary

**Compliance Status:** Failing

| Severity | Count |
|---|---|
| Critical | 3 |
| Serious | 5 |
| Moderate | 4 |
| Minor | 2 |

Detail lengkap dan nomor temuan ada di `anti-slop/audit-001-2026-11-16.md`. Pemetaan ke WCAG:

## Critical
1. **1.4.3 Contrast (Minimum)**: `text-slate-500` (3.8-4.2:1) dan `text-slate-600` (2.4-2.7:1) di 17 file, 244 kemunculan. Putih di violet-500 (4.23), rose-500 (3.67), red-500 (3.76), cyan-500 (2.43). [Audit #4, #5]
2. **2.1.2 No Keyboard Trap / 4.1.2 Name, Role, Value**: modal QRIS dan PopupOverlay tanpa `role="dialog"`, Escape, atau focus trap. [#7]
3. **4.1.2 Name, Role, Value**: `<button>` di dalam `<a>` pada `ProductCard.tsx`. [#8]

## Serious
4. **4.1.2**: tombol ikon tanpa `aria-label` (kembali, tutup pencarian, hapus pencarian, tutup toast, tutup popup). [#9]
5. **1.3.1 / 3.3.2 Labels**: `<label>` tanpa `htmlFor`; input pencarian dan harga hanya pakai placeholder. [#9]
6. **4.1.2**: tab kategori, tombol nominal, toggle menu tanpa `aria-pressed`/`aria-expanded`. [#10]
7. **4.1.3 Status Messages**: error nickname/voucher/checkout tidak di `aria-live`; validasi pakai `alert()`. [#10]
8. **2.3.3 / 2.2.2**: tidak ada `prefers-reduced-motion`; `animate-pulse` dan `glow-pulse` berjalan tanpa henti. Toast otomatis muncul tiap 10-25 detik tanpa bisa dijeda. [#21, #1, #2]

## Moderate
9. **2.4.1 Bypass Blocks**: tidak ada skip link. [#26]
10. **1.4.11 Non-text Contrast**: border input `white/10` di latar gelap sekitar 1.3:1; fokus hanya mengubah border ke `violet-500/40`. Ring fokus `ring-violet-500/10` hampir tak terlihat.
11. **2.5.8 Target Size**: lolos AA (24px), tapi tombol tutup toast mepet; ikon navbar 36px. [#11]
12. **1.4.4 Resize Text**: 32 teks berukuran 8-10px.

## Minor
13. Konten yang hanya tampil saat hover ("Instan", "Lihat Detail"). [#20]
14. Placeholder slate-600 (2.5:1).

## Passed (dari inspeksi kode)
| Criterion | Name |
|---|---|
| 3.1.1 | Language of Page (`lang="id"`) |
| 1.1.1 | Non-text Content: gambar produk/game punya `alt` |
| 2.4.2 | Page Titled (metadata per halaman) |
| 3.2.3 | Consistent Navigation |

## Recommendations
**Quick wins (< 1 jam):** ganti slate-500/600 ke slate-400 untuk teks kecil; tombol putih ke tingkat 600; tambah `aria-label` ke tombol ikon; `htmlFor` + `id` pada label.
**Medium (1-4 jam):** migrasi modal ke `components/ui/dialog.tsx`; pisahkan tombol dari link di ProductCard; `aria-pressed` + `aria-live`; `MotionConfig reducedMotion="user"` di layout.
**Besar (> 4 jam):** satukan token warna di `globals.css` agar kontras dijaga di satu tempat.

## Manual testing checklist
- [ ] Tab dari atas ke bawah di `/topup/[game]` sampai tombol bayar
- [ ] Buka modal QRIS, tekan Escape
- [ ] NVDA/TalkBack: pilih nominal, dengar apakah status "terpilih" diumumkan
- [ ] Zoom 200%, lebar 320px
- [ ] Aktifkan reduce motion di OS
- [ ] Lighthouse + axe DevTools di `/topup`, `/topup/[game]`, `/shop`, `/product/[id]`
