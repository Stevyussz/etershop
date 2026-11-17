# DESIGN.md: EterShop

> Bagian dari keluarga Eterverse: prinsip bersama (Minecraft visual, Pixelify, komponen `px-*`, palet netral, gamifikasi jujur) ada di `ETERVERSE-DESIGN.md`. File ini hanya berisi hal khusus EterShop.

Arah ini disusun dari brief pemilik (2026-11-16): toko bertema Minecraft, visual pixel, ada gamifikasi, terang (bukan hitam/gelap), warna dipilih dengan 3 prinsip. Pilihan warna spesifik dibuat oleh agent atas permintaan pemilik; ubah di sini kalau tidak cocok.

## Identitas
- Produk: toko digital untuk pelajar dan gamer. Dua lini: (1) Top Up game & PPOB otomatis via QRIS, (2) produk dan jasa Minecraft (hosting, skin, addon, Realms, website, desain) yang dipesan dan dibayar lewat checkout web (QRIS, jasa bisa DP 50%), dengan chat per pesanan.
- Kepribadian: akrab, iseng, gamer, jujur. Bukan korporat, bukan "premium futuristik".
- Motif identitas: **potongan tanah**. Header adalah lapisan rumput dengan tetesan pixel di tepi bawah, footer adalah lapisan tanah. Konten berada di "permukaan" berwarna pasir.

## Warna: aturan 60-30-10
| Porsi | Peran | Token | Hex | Alasan |
|---|---|---|---|---|
| 60% | Dominan, permukaan | `--cream`, `--panel`, `--panel-2`, `--slot` | #F2EAD3, #FFFBF0, #F7EFDC, #E6DABD | Pasir/papan birch: terang, hangat, nyaman dibaca lama |
| 30% | Sekunder, struktur dan aksi utama | `--grass-d`, `--grass`, `--grass-l` | #2D6914, #3F8A1F, #6DBA3A | Rumput: warna paling ikonik dari dunia blok, dipakai untuk header, tombol utama, progres |
| 10% | Aksen, hadiah dan sorotan | `--gold`, `--gold-d` | #F2B318, #8A5A00 | Emas/koin: harga, pilihan aktif, XP, ring fokus |

Netral (tidak dihitung di palet inti) bernada cokelat tanah: `--ink` #2E2216, `--ink-2` #5E4A33, `--ink-3` #7A644A, `--dirt` #6B4528, `--dirt-d` #4E3420.
Status saja: `--redstone` #B8322A (error), `--diamond-d` #146B75 (info).

Kontras yang sudah dicek (WCAG AA):
- ink di cream 12.9, ink-2 di cream 7.0, ink-3 di cream 4.7
- putih di grass-d 6.7, ink di gold 8.3, putih di redstone 6.0, cream di dirt-d 9.5
- **Dilarang**: teks putih di `--grass` (4.3) dan teks apa pun di `--grass-l` kecuali ink.

## Tipografi
- Judul, tombol, harga, label game: **Pixelify Sans**. Alasan: pixel tapi masih terbaca di ukuran 14px ke atas, punya huruf kecil.
- Isi teks: **Plus Jakarta Sans**. Alasan: sudah jadi font merek, teks panjang (deskripsi, S&K) tetap nyaman. Pixel font tidak dipakai untuk paragraf.
- Ukuran minimum teks: 12px. Label kecil memakai sentence case, bukan huruf besar dengan tracking lebar.

## Bentuk dan komponen
- Radius 0. Sudut "bertakik" pixel dibuat dengan box-shadow 3px di empat sisi.
- Tombol = blok: bevel terang di kiri-atas, gelap di kanan-bawah, turun 2px saat ditekan.
- Pilihan nominal dan kategori = slot inventory (cekung). Terpilih = bingkai emas.
- Ikon: set pixel 12x12 buatan sendiri (`components/pixel/PixelIcon.tsx`), bukan Lucide.
- Bayangan: offset keras tanpa blur, hanya pada panel yang mengambang (kartu, modal). Tanpa glow, tanpa glassmorphism.

## Gamifikasi (harus nyata, bukan dekorasi)
- Checkout adalah quest 3 langkah dengan bar XP yang terisi sesuai data yang benar-benar sudah diisi.
- Notifikasi "achievement" hanya untuk kejadian nyata: nickname terverifikasi, voucher terpasang, barang masuk keranjang.
- Lacak pesanan ditampilkan sebagai quest log dari status asli transaksi.
- Notifikasi penjualan hanya dari transaksi SUCCESS asli (nama produk + waktu, tanpa nama pembeli). Kalau tidak ada data, tidak tampil.
- Dilarang: poin/level/XP akun yang tidak ada di backend, nama pembeli karangan, angka statistik tanpa sumber.

## Dial
Dial: ENERGY 3 / RHYTHM 2 / MOTION 2
- Gerak: hover "lompat" bertahap (`steps()`), tekan tombol, bar XP terisi. Semua mati saat `prefers-reduced-motion`.

## Tata letak
- `/` adalah beranda nyata dengan dua pintu (Top Up dan Toko Minecraft), bukan redirect.
- Mobile: hotbar navigasi tetap di bawah layar (5 slot), target sentuh minimal 44px.
- Admin memakai tema terang yang sama: sidebar papan kayu, top bar rumput, panel bertakik. Field form admin dipaksa putih lewat `.admin-scope` di globals.css.

## Cover katalog (mockup)
- `components/pixel/PixelCover.tsx` menyusun "box art" dari tile blok + sprite item. Dipakai otomatis saat produk/game tidak punya gambar (kartu produk, halaman produk, tile Top Up, beranda, hero checkout).
- Scene per jenis: hosting (ruang server batu), skin (padang rumput), addon (ruang ramuan), Realms (pulau melayang), website (ruang kayu), desain (studio sandstone), intro 3D (bioskop malam), jasa setup (tambang), top up (tambang diamond), pulsa (langit), PLN (gua obor), e-wallet (blok emas), voucher (peti emas).
- PNG siap upload di `public/covers/*.png` (16:9 1280x720 untuk produk, 3:4 768x1024 untuk top up). Pakai sebagai Image URL di admin, misalnya `/covers/hosting-minecraft.png`.
- Pratinjau/ekspor ulang: jalankan server dengan `ENABLE_MOCKUPS=1`, buka `/mockup-covers` (galeri) atau `/mockup-covers?c=<slug>` lalu screenshot di ukuran cover. Halaman ini 404 di produksi tanpa env tersebut.
