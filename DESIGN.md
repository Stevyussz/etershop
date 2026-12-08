# DESIGN.md: EterShop Storefront (Clean Neutral + Solid Logo Blue)

Arah desain terbaru: etalase toko digital Minecraft-first yang bersih, netral, terang, tanpa gradien berlebihan, dan tanpa card bersarang. Warna biru dari logo EterShop (`#0284C7`) dipakai terukur hanya sebagai aksen brand pada aksi utama, harga, dan elemen aktif, bukan membanjiri seluruh halaman.

## Identitas & Prioritas UX
- Fokus utama: **Produk & Jasa Minecraft EterShop** (Hosting EterHost, Skin Custom, Realms, Addon Bedrock, Website, Desain Logo & Banner, Intro Animasi 3D).
- Above-the-fold visual: Banner slide visual berfoto produk nyata di sisi kiri (8 kolom) + 2 mini banner visual bertumpuk di sisi kanan (4 kolom: EterHost & Konsultasi Custom Gratis), langsung diikuti tab kategori 1-klik dan grid produk.
- Tanpa card bersarang: satu level kontainer saja; pemisah antar blok memakai garis tipis (`border`) langsung di atas canvas netral.
- Top Up & PPOB (`/topup`) tetap aktif penuh sebagai layanan sekunder.

## Warna (85% Netral Bersih, 10-12% Biru Logo Solid, 3-5% Status)
| Porsi | Peran | Token | Hex |
|---|---|---|---|
| 85% | Permukaan & teks netral anti-silau | `--cream`, `--panel`, `--panel-2`, `--ink`, `--ink-2`, `--line` | `#E6E9EE`, `#F3F4F6`, `#DFE3EA`, `#181C24`, `#444B57`, `#CFD5DF` |
| 10-12% | Aksen brand EterShop (solid) | `--grass-d` (Primary), `--grass` (Hover) | `#0284C7`, `#0369A1` |
| 3-5% | Status fungsional | `--mint` (QRIS/Sukses), `--gold` (Rating/Promo), `--redstone` (Diskon/Error) | `#059669`, `#D97706`, `#DC2626` |

## Tipografi
- Judul & Display: **Bricolage Grotesque** (tajam, modern, ringkas).
- UI, Deskripsi & Harga: **Plus Jakarta Sans** (`tabular-nums` untuk nominal harga & jumlah terjual).
- Sentuhan Pixel Halus: **Pixelify Sans** hanya untuk aksen kecil khas Minecraft (sub-label brand).

## Larangan Visual
- Hindari gradien dekoratif biru-cyan/radial-orb di banner, navbar, tombol, maupun footer.
- Hindari div/card bersarang (box di dalam box).
- Hindari badge bertumpuk berlebihan di atas thumbnail produk.
