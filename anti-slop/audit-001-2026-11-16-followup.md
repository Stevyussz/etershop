# Follow-up Audit 001: Rombak UI Minecraft Pixel

Tanggal: 2026-11-16 · Arah: `DESIGN.md` (dari brief pemilik) · Dial: ENERGY 3 / RHYTHM 2 / MOTION 2
Design Read: toko digital + top up untuk pelajar dan gamer Minecraft, bahasa visual UI game pixel/blok, terang.

## Status temuan audit-001
| # | Temuan | Status |
|---|---|---|
| 1 | Toast "baru saja membeli" palsu di checkout | **Dihapus** |
| 2 | LiveSalesToast nama karangan | **Diganti** data asli `/api/recent-orders` (SUCCESS 24 jam, hanya nama produk + waktu). Kosong = tidak tampil |
| 3 | Klaim kecepatan bertentangan | **Disatukan**: "umumnya 5 detik sampai 5 menit" (FAQ tetap menyebut batas 15 menit saat provider sibuk) |
| 4-5 | Kontras gagal | **Fixed**: palet baru, semua pasangan teks >= 4.86:1 (dihitung) |
| 6 | Em dash di UI | **Fixed** (sisa hanya di log server) |
| 7 | Modal tanpa role/Escape/focus trap | **Fixed**: `PixelDialog` (popup promo, QRIS) |
| 8 | Tombol di dalam link | **Fixed**: ProductCard dipisah |
| 9 | Kontrol tanpa nama | **Fixed**: aria-label + `<label htmlFor>` |
| 10 | State tidak diumumkan, `alert()` | **Fixed**: aria-pressed/expanded/current, aria-live, error inline |
| 11 | Tap target < 44px | **Fixed**: semua tombol ikon 44px |
| 12-13 | 3 sistem warna, 6 aksen | **Fixed**: satu token set 60-30-10 |
| 14 | Kelas Tailwind dinamis | **Fixed** (dibuang) |
| 15-19 | Glow, glass, gradien teks, eyebrow, uppercase | **Dibuang** |
| 20 | Info hanya saat hover | **Fixed** |
| 21 | Tanpa reduced-motion | **Fixed**: CSS + `MotionConfig reducedMotion="user"` |
| 22 | Bisnis Minecraft tersembunyi | **Fixed**: `/` jadi beranda nyata dua pintu |
| 23 | Dua alur checkout tak dijelaskan | **Fixed**: seksi "Cara belinya beda" |
| 26 | Tanpa skip link | **Fixed** |
| 27 | Font tidak terpasang | **Fixed**: token `--font-sans` |

## Bug tambahan yang ditemukan dan diperbaiki
- Katalog Top Up mengelompokkan semua layanan sebagai "Games" (kategori tidak di-select dari DB).
- Halaman hasil transaksi menampilkan "berhasil" bila order tidak ditemukan.
- Wishlist hanya menampilkan ID mentah; sekarang menampilkan produk asli.
- Pencarian produk case-sensitive; sekarang tidak.
- Pixelify Sans membuat angka 5 mirip huruf S: semua harga/nominal/angka dipindah ke sans.

## Delivery Gate
**Hard Gate**: R-02 PASS (grep: tidak ada em dash di UI) · R-03 PASS (scrollWidth = 390 di 9 halaman mobile) · R-17/R-18/R-36/R-38 PASS (toast palsu dihapus; "470+ order" berasal dari pemilik di `info.md`) · R-23 PASS (logo asli dipakai; sprite pixel buatan sendiri, tidak meniru aset Mojang) · R-24 PASS (semua link nav punya tujuan) · R-25 PASS (kontras dihitung) · R-26 PASS · R-27 PASS (empty/loading/error di katalog, toko, wishlist, pencarian, lacak) · R-28 PASS · R-32 PASS (Escape menutup keranjang, menu, pencarian, dialog; ring fokus emas) · R-33 PASS · R-34 n/a (satu tema) · R-35 PASS (lihat di bawah) · R-37 PASS (`DESIGN.md`).
**Purpose-Gate**: gradien hanya di hero checkout untuk keterbacaan di atas cover game; shadow keras hanya untuk panel mengambang; ikon pixel sendiri, relevan per konten; tidak ada glow/glass/grid background.
**Liveliness**: fokus satu per layar (hero/quest bar), aksen emas untuk harga terpilih/XP/fokus, motif lapisan rumput-tanah.

## R-35 click-through (Chrome headless, build produksi, DB asli)
Checkout ML: quest 0/3 -> bayar tanpa data = error inline "Isi User ID dulu" -> isi ID+Zone = 1/3 -> pilih nominal = aria-pressed true, 2/3, progressbar 2 -> ringkasan "3 Diamond / 12345678 (2001) / Rp 1.697" -> tombol bayar aktif -> voucher salah = "Kode voucher tidak valid" -> panduan User ID terbuka.
Katalog: tab Pulsa = aria-pressed + `?kategori=pulsa` -> cari "free" = 1 hasil -> cari "zzzz" = empty state -> deep link `?kategori=pln` = Token PLN.
Header: keranjang terbuka, Escape menutup; pencarian fokus otomatis, Escape menutup; skip link ada.
Mobile: hotbar 5 slot tampil; menu aria-expanded true, Escape menutup.
Lacak: ID salah = error dari API. FAQ: ganti kategori + accordion. Wishlist & Toko: empty state.
JS exceptions: none. Satu-satunya error console: 4 cover game Discord CDN yang kedaluwarsa (404), fallback sprite tampil.
**Tidak diuji**: modal QRIS (akan membuat transaksi Midtrans sungguhan), tambah ke keranjang dan halaman produk (DB punya 0 produk toko).
