# DESIGN-LOCK: @eterpedia.mc Instagram Carousel System (v2.0)

Status: **TERKUNCI (LOCKED)** untuk akun Instagram **`@eterpedia.mc`** (Komunitas, Ensiklopedia & Fakta Minecraft Indonesia, bagian dari ekosistem **EterShop** `etershop.eterverse.my.id`).

> **Aturan Kunci Utama:** Ukuran kanvas (`1080 x 1350 px`, diekspor ke PNG HD `2160 x 2700 px`), palet warna 60-30-10, pasangan font, masthead rumput atas, quest XP footer bawah, serta struktur 7 layout konten + 4 layout soft-CTA EterShop **tidak boleh diacak-acak**. Agen AI pembuat konten wajib mengisi data melalui skema JSON dan merendernya menggunakan `build_carousel.py`.

---


> **Aturan Judul (terkunci):** tulis judul/headline dalam *sentence case* (huruf kapital hanya di awal kalimat dan nama/istilah), BUKAN ALL CAPS. Alasan: huruf kapital Pixelify Sans ambigu ('B' mirip 'G', 'C' mirip 'O'), huruf kecilnya jauh lebih terbaca. Angka di teks pixel otomatis dirender dengan Press Start 2P (engine `pxnum`) karena angka Pixelify ambigu ('2' mirip '8', '5' mirip 'S').

## 1. Design Read & Dials

> **Design Read:** Reading this as: Instagram 4:5 editorial carousel system (`@eterpedia.mc`, powered by EterShop) for Indonesian student and Minecraft gamer audiences, in a tactile **Minecraft Block-Editorial** visual language, dial **ENERGY 3 / RHYTHM 3 / MOTION 1**.

### Alasan Satu Baris per Keputusan Desain (R-31)
- **Mengapa palet ini (Cream/Birch + Grass Emerald + Gold XP)?** Menyatukan identitas visual `@eterpedia.mc` langsung dengan `DESIGN.md` website `etershop.eterverse.my.id` sehingga penonton yang mampir dari Instagram ke website merasakan satu dunia brand yang utuh, hangat, dan berbeda tajam dari kompetitor berlatar putih-biru atau hitam polos.
- **Mengapa layout ini (Grass Masthead + Hero Frame + Stacked Block Card + Quest XP Footer)?** Memberi jangkar brand `@eterpedia.mc` yang langsung dikenali dalam 0,5 detik di feed, menjaga area baca terpisah bersih dari gambar, dan memicu rasa penasaran untuk menggeser lewat bar progres XP yang bertambah tiap slide.
- **Mengapa tipografi ini (`Pixelify Sans` + `Plus Jakarta Sans` + `JetBrains Mono`)?** `Pixelify Sans` menghadirkan karakter blok Minecraft yang autentik pada judul/badge sambil tetap memiliki huruf kecil yang mudah dibaca, `Plus Jakarta Sans` menjaga kenyamanan baca paragraf bahasa Indonesia di layar ponsel, dan `JetBrains Mono` khusus membedakan command/config server.
- **Mengapa spacing & kanvas ini (`1080x1350` dengan margin kiri-kanan `56px`, header `86px`, footer `82px`)?** Rasio 4:5 mengambil ruang vertikal terbesar di feed Instagram, sementara batas konten terukur menjaga minimal 15% ruang bernapas dan mencegah elemen terpotong di tampilan grid maupun ponsel.
- **Mengapa kartu bertakik dengan bevel & hard-shadow tanpa `border-radius`?** Merepresentasikan balok dan slot inventory Minecraft secara taktil, sekaligus menghindari tampilan kartu SaaS membulat generik.
- **Mengapa ikon pixel 12x12 SVG buatan sendiri & ilustrasi voxel tanpa teks?** Menghindari ikon garis generik (Lucide/sparkle) dan mencegah cacat huruf pada gambar hasil generator AI.

---

## 2. Kanvas & Spesifikasi Render Terkunci

- **Ukuran Desain Kanvas:** `1080 x 1350 px` (rasio 4:5 vertikal Instagram).
- **Resolusi Output PNG HD:** `2160 x 2700 px` (`device_scale_factor = 2`, format `.png` tanpa kompresi lossy).
- **Margin Kiri & Kanan Konten:** `56 px` (lebar area kerja `968 px`).
- **Tinggi Masthead Atas:** `86 px` + ornamen pixel tetesan rumput (`grass drip`).
- **Tinggi Footer Bawah:** `82 px` berisi bar progres 10 segmen XP + kredit sumber nyata + chip petunjuk geser / domain EterShop.

---

## 3. Palet Warna Terkunci (60-30-10, Terverifikasi WCAG AA)

| Porsi | Peran | Hex | Penggunaan | Kontras WCAG AA |
|---|---|---|---|---|
| 60% | Surface Utama (Cream) | `#F2EAD3` | Latar kanvas utama | Teks `#2E2216` = **12,9:1** (Lolos AAA) |
| 60% | Kartu Utama (Birch Panel) | `#FFFBF0` | Kartu konten utama | Teks `#2E2216` = **14,7:1** (Lolos AAA) |
| 60% | Slot Inventory | `#F7EFDC` / `#E6DABD` | Kotak poin, stat slot, baris tabel bergantian | Teks `#2E2216` = **13,4:1** (Lolos AAA) |
| 30% | Grass Dark (Struktur) | `#2D6914` | Masthead atas, badge hijau, pemenang versus | Teks `#FFFBF0` = **6,7:1** (Lolos AA) |
| 30% | Grass Mid & Light | `#3F8A1F` / `#6DBA3A` | Tetesan rumput, isi bar XP, bevel cahaya atas | Hanya dekorasi/bevel, **dilarang** teks putih di atas `#3F8A1F` |
| 30% | Dirt Footer | `#4E3420` / `#6B4528` | Bar footer bawah | Teks `#F2EAD3` = **9,5:1** (Lolos AAA) |
| 10% | Gold XP (Aksen Utama) | `#F2B318` / `#FFF1C2` | Sorotan 1 kata kunci, badge kategori, tombol CTA | Teks `#2E2216` di `#F2B318` = **8,3:1** (Lolos AAA) |
| Netral | Dark Oak Ink | `#2E2216` / `#5E4A33` | Judul, body, border 4-5px, bayangan keras | `#5E4A33` di `#FFFBF0` = **7,8:1** (Lolos AAA) |
| Status | Redstone (Mitos/Buruk) | `#B8322A` / `#FBE3DF` | Kolom kiri `versus` (opsi lemah / mitos) | Teks `#FFFBF0` di `#B8322A` = **6,0:1** (Lolos AA) |

**Warna & Efek yang Dilarang Keras:**
- Gradien ungu-biru, magenta, neon glow, blur glassmorphism berlapis, atau `border-radius` kapsul SaaS.
- Lebih dari **satu** kata/frasa yang disorot warna emas pada satu judul slide.

---

## 4. Tipografi & Batas Karakter Terkunci

1. **Judul Cover, Judul Slide, Masthead, Badge, Angka Besar:** `Pixelify Sans` (`700 Bold`).
   - Cover `h1`: `56px` - `72px` otomatis menyesuaikan panjang teks (maksimal **78 karakter**).
   - Judul Slide Isi `h2`: `44px` - `48px` (maksimal **58 karakter**, maksimal 2 baris).
2. **Subjudul, Isi Penjelasan, Tabel, Keterangan:** `Plus Jakarta Sans` (`600 SemiBold` / `700 Bold` / `800 ExtraBold`).
   - Ukuran teks isi: `24px` - `29px`, `line-height: 1.35 - 1.46`.
3. **Command Server & Domain Teknis:** `JetBrains Mono` (`700 Bold`).
4. **Aturan Copywriting:**
   - Bahasa Indonesia santai, akrab, tajam, memakai sapaan **"kamu"** / **"kalian"**.
   - **Dilarang keras** memakai karakter em dash (`—`) atau en dash (`–`), maupun kata klise AI (*revolusioner, seamless, ultimate, next generation*).

---

## 5. Tujuh Variasi Layout Slide Konten (Wajib Variatif)

Dalam satu carousel minimal 5 slide, slide isi **wajib memakai minimal 2 variasi layout berbeda** supaya ritme visual hidup (`RHYTHM 3`):

1. `cover` — Wajib di Slide 1. Gambar hero besar (`575px`), kicker badge di sudut kiri atas gambar, kartu judul menumpuk dengan 1 kata kunci blok emas, subtitle pemicu penasaran, dan 2-3 chip teaser isi.
2. `spotlight` — 1 topik/fakta mendalam + paragraf penjelasan padat + kotak kuning `#FFF1C2` (*Catatan Penting / Tahukah Kamu?*) berikon pixel.
3. `checklist` — 2 atau 3 slot inventory berurutan dengan ikon pixel 12x12 (`flame`, `potion`, `sword`, `shield`, `coin`, dll.) dan label tebal.
4. `versus` — Perbandingan 2 kolom berdampingan: kiri `#FBE3DF` (Mitos / Opsi Lama) vs kanan `#E8F5DF` berbayangan hijau (Fakta / Direkomendasikan) + baris kesimpulan bawah.
5. `big-stat` — 2 kotak angka raksasa berdampingan (`74px`, mis. `20 TPS` & `< 50 MSPT`, peluang drop `%`, tinggi Y-level) + kotak kesimpulan.
6. `steps` — 3 kolom horizontal berurutan (`STEP 01` -> `STEP 02` -> `STEP 03`) lengkap dengan kotak command gelap `#2E2216` + kesimpulan bawah.
7. `patch-table` — Tabel matriks berbingkai pixel tegas untuk merangkum item/mob/fitur update dengan 1 baris highlight emas `#FFF1C2`.

---

## 6. Lima Template Slide Terakhir: Community-First + Whisper Co-Branding

Slide penutup dirancang mengutamakan **pertumbuhan organik `@eterpedia.mc`** agar penonton nyaman menyimpan (*save*), berkomentar, dan menekan **Follow**:
- **85% Kartu Utama Komunitas `@eterpedia.mc`**: Ilustrasi atmosferik + pertanyaan diskusi + 3 kotak interaksi (*Komentar*, *Save Dulu*, *Follow `@eterpedia.mc`*).
- **15% Strip Kaki *Whisper Note***: Satu baris catatan pendukung hangat (*"Didukung oleh EterShop • etershop.eterverse.my.id"*) tanpa daftar harga, tanpa klaim jualan keras, dan tanpa tombol iklan mencolok.

Pilihan varian:
1. `cta-pure` — 100% murni `@eterpedia.mc` (strip bawah berisi ajakan tag/DM karya atau fakta unik komunitas).
2. `cta-community` — Pengenalan ekosistem komunitas Minecraft Indonesia bersama EterShop.
3. `cta-hosting` — Catatan halus dukungan EterShop untuk topik server, anti-lag, plugin/mod, atau seed mabar.
4. `cta-topup` — Catatan halus dukungan EterShop untuk topik update, trivia gamer, dan kebutuhan mabar.
5. `cta-minecraft-shop` — Catatan halus dukungan EterShop untuk topik skin, addon, build, dan Realms.

---

## 7. Format Seri Mingguan Terkunci: `ModPedia` (Sabtu 19:00 WIB)

Seri ensiklopedia & ulasan mod mingguan `@eterpedia.mc` dikunci pada `"series": "modpedia"` dan `"category": "REVIEW"`:
- **6 Slide Tetap**: `cover` (dengan badge `JAVA ONLY` / `BEDROCK`, unduhan, & ikon mod) -> `spotlight` -> `checklist` -> `steps` (grid 2x2 untuk 4 tahap instalasi) -> `big-stat` (Skor Akhir + statistik unduhan/versi + 5 baris Rubrik Bintang 1-5: *Fungsi, Visual, Performa, Gampang dipasang, Worth it buat mabar*) -> `cta-hosting` (request mod Sabtu depan + save).
- **Kejujuran Aset & Data**: Hanya mod gratis dari Modrinth/CurseForge, wajib screenshot asli halaman mod (tanpa gambar AI), serta wajib mencantumkan kredit kreator mod, versi mod, dan tanggal pengecekan.
