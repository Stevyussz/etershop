---
name: eterpedia-carousel
description: Research Minecraft facts/updates/tips, populate the locked @eterpedia.mc 1080x1350 carousel JSON template with varied slide layouts and contextual EterShop soft-CTA, and automatically render HD PNG slides (2160x2700) ready to post on Instagram.
---

# Eterpedia Carousel Generator (`@eterpedia.mc` x `EterShop`)

Gunakan skill ini setiap kali diminta membuat konten feeds/carousel Instagram untuk **`@eterpedia.mc`** (fakta unik, update/snapshot terbaru, tips server, mekanik tersembunyi, seed, lore, atau perbandingan Minecraft).

> **ATURAN WAJIB AGEN AI:**
> 1. **JANGAN PERNAH** hanya memberikan kode HTML/JSON mentah ke user. Kamu **WAJIB** menjalankan `build_carousel.py` sampai seluruh slide ter-render menjadi gambar **PNG HD (`2160x2700 px`)** beserta `caption.txt`!
> 2. **JANGAN PERNAH** mengubah warna, font, ukuran kanvas (`1080x1350`), header, atau CSS di dalam folder `engine/`. Desain sudah dikunci penuh di `DESIGN-LOCK.md`.
> 3. **WAJIB RISET FAKTA NYATA:** Cari & verifikasi dulu data/update Minecraft terbaru (versi, mekanik Java/Bedrock, angka damage/peluang/koordinat, nama snapshot Mojang) sebelum menulis JSON. Cantumkan sumber asli di setiap slide (`source`). Dilarang mengarang klaim atau statistik palsu.
> 4. **WAJIB INSPEKSI VISUAL PNG:** Setelah `build_carousel.py` selesai merender PNG HD dan `contact-sheet.jpg`, buka dan periksa gambar hasilnya memakai tool pembaca gambar (`read_file` / view image) untuk memastikan tidak ada teks bertabrakan, gambar terpotong buruk, atau kontras rusak.

---


> **Aturan Judul (terkunci):** tulis judul/headline dalam *sentence case* (huruf kapital hanya di awal kalimat dan nama/istilah), BUKAN ALL CAPS. Alasan: huruf kapital Pixelify Sans ambigu ('B' mirip 'G', 'C' mirip 'O'), huruf kecilnya jauh lebih terbaca. Angka di teks pixel otomatis dirender dengan Press Start 2P (engine `pxnum`) karena angka Pixelify ambigu ('2' mirip '8', '5' mirip 'S').

## Alur Kerja Standar (5 Langkah)

### Langkah 1: Riset Topik & Fakta Valid
- Gunakan web search / sumber resmi (*Minecraft Wiki, Minecraft.net Changelogs/Snapshots, Modrinth, PaperMC Docs*) untuk memastikan setiap detail akurat.
- Tentukan sudut pandang **hook** yang memancing rasa penasaran di Slide 1 (pertanyaan menantang, kesalahan umum pemain lama, atau kejutan update baru).

### Langkah 2: Siapkan Visual Slide (Tanpa Teks Cacat!)
- Gunakan gambar dari `etershop-template-pack/eterpedia-carousel/assets/library/`, screenshot gameplay Minecraft asli beresolusi jernih, atau generate ilustrasi voxel bergaya Minecraft **tanpa teks/huruf/UI HUD** lalu simpan ke folder postingan atau `assets/library/`.
- Hindari screenshot layar menu/profiler yang penuh teks kecil.

### Langkah 3: Susun File Spesifikasi `post.json`
Buat folder baru untuk postingan (misal `etershop-template-pack/posts/<tanggal>-<slug>/post.json`).
Pilih kombinasi layout isi yang **bervariasi** (minimal 2-3 jenis berbeda dalam 1 postingan) dan tutup dengan **1 varian CTA EterShop** yang paling nyambung dengan topik:

#### Pilihan `layout` Slide Konten (`slides[1..-2]`):
- `spotlight`: `{ "layout": "spotlight", "tag": "FAKTA #01", "image": "...", "title": "...", "keyword": "...", "body": "...", "tip_label": "PRO TIP", "tip_text": "...", "tip_icon": "flame", "source": "..." }`
- `checklist`: `{ "layout": "checklist", "tag": "MEKANIK", "image": "...", "title": "...", "keyword": "...", "items": [{ "icon": "potion", "label": "Judul Poin", "text": "Penjelasan singkat" }], "source": "..." }`
- `versus`: `{ "layout": "versus", "tag": " ADU OPSI", "image": "...", "title": "...", "keyword": "...", "left": { "badge": "MITOS / LAMA", "title": "...", "points": ["..."] }, "right": { "badge": "FAKTA / REKOMENDASI", "title": "...", "points": ["..."] }, "verdict": "...", "source": "..." }`
- `big-stat`: `{ "layout": "big-stat", "tag": "PATOKAN ANGKA", "image": "...", "title": "...", "keyword": "...", "stats": [{ "value": "20", "label": "TPS", "sub": "kondisi mulus" }, { "value": "< 50", "label": "MSPT", "sub": "batas aman (ms)" }], "takeaway": "...", "source": "..." }`
- `steps`: `{ "layout": "steps", "tag": "URUTAN CARA", "image": "...", "title": "...", "keyword": "...", "steps": [{ "label": "Pasang plugin", "code": "/chunky" }, ...], "takeaway": "...", "source": "..." }`
- `patch-table`: `{ "layout": "patch-table", "tag": "RINGKASAN DATA", "image": "...", "title": "...", "keyword": "...", "columns": ["Nama", "Efek"], "rows": [{ "cells": ["jeb_", "Domba warna-warni"], "highlight": false }, { "cells": ["Johnny", "Vindicator agresif"], "highlight": true }], "note": "...", "source": "..." }`

#### Pilihan Slide Terakhir (`slides[-1]`, Community-First 85% + Whisper Note 15%):
- `cta-pure` -> 100% murni interaksi komunitas `@eterpedia.mc` & ajakan kirim ide/build lewat DM (tanpa co-brand).
- `cta-community` -> Topik nostalgia, teori lore, debat santai komunitas + *Whisper Note* ekosistem EterShop.
- `cta-hosting` -> Topik server, optimasi lag, modpack, plugin, seed mabar.
- `cta-topup` -> Topik fakta umum gamer, update besar, berita game.
- `cta-minecraft-shop` -> Topik mob, skin, addon, Realms, estetika bangunan.

Contoh struktur `slides[-1]` (cukup isi pertanyaan diskusi komunitas; *Whisper Note* di bawah otomatis tampil halus tanpa bahasa jualan):
```json
{
  "layout": "cta-hosting",
  "prompt_headline": "Server mabar kamu sering ngelag karena apa?",
  "prompt_body": "Cerita di komentar kendala server kamu, dan save postingan ini buat panduan setup!"
}
```

#### Ikon Pixel 12x12 yang Tersedia (`icon` / `tip_icon` / `kicker_icon`):
`book`, `sword`, `pickaxe`, `chest`, `flame`, `snowflake`, `potion`, `shield`, `server`, `qris`, `coin`, `crown`, `check`, `cross`, `compass`, `bookmark`, `chat`, `heart`, `star`, `star_empty`, `download`, `puzzle`.

---

## Seri Rutin Mingguan: `ModPedia` (Sabtu 19:00 WIB)

Gunakan `"series": "modpedia"` dan `"category": "REVIEW"` pada `post.json` (lihat contoh lengkap di `examples/04-modpedia-sodium/post.json`):
- **Aturan Sumber**: Wajib mod **gratis** dari **Modrinth / CurseForge**, memakai **screenshot asli dari galeri halaman mod** (dilarang gambar AI), mencantumkan kredit pembuat (`author`), versi mod, dan tanggal pengecekan.
- **Urutan 6 Slide Terkunci**:
  1. `cover` (`kicker: "MODPEDIA #XX • SABTU MALAM"`, `edition: "JAVA ONLY" | "BEDROCK" | "JAVA & BEDROCK"`, `downloads`, `author`, `mod_icon`)
  2. `spotlight` (fungsi utama mod dalam 2-3 kalimat)
  3. `checklist` (3 keunggulan utama + screenshot asli)
  4. `steps` (4 langkah cara pasang: `Loader -> Download -> Folder mods -> Main`)
  5. `big-stat` (`final_score` + 2 statistik + 5 baris `rubric` tetap skor `1..5`: `Fungsi`, `Visual`, `Performa`, `Gampang dipasang`, `Worth it buat mabar` + `meta_note` versi & tanggal cek)
  6. `cta-hosting` / `cta-pure` (ajakan request mod minggu depan di komentar + save)

#### Batas Karakter & Aturan Copywriting:
- `cover.headline`: maks **78 karakter**; `cover.subtitle`: maks **95 karakter**.
- `title` slide isi: maks **58 karakter**; `prompt_headline` CTA: maks **64 karakter**.
- **Dilarang keras** memakai em dash (`—`) atau en dash (`–`), maupun buzzword AI (*revolusioner, seamless, ultimate*). Validator otomatis menolak build jika melanggar.

### Langkah 4: Render Otomatis ke PNG HD (`2160x2700`)
Jalankan perintah satu baris ini:
```bash
python3 "etershop-template-pack/eterpedia-carousel/build_carousel.py" "path/ke/post.json"
```
Script ini otomatis menghasilkan:
- `eterpedia-<slug>-slide-01.png` s/d `slide-NN.png` (**2160x2700 px HD**)
- `eterpedia-<slug>-slide-01.html` s/d `slide-NN.html`
- `eterpedia-<slug>-caption.txt` (caption siap copy ke Instagram `@eterpedia.mc`)
- `eterpedia-<slug>-contact-sheet.jpg` (lembar ringkasan semua slide untuk QA cepat)

### Langkah 5: Audit Visual Sebelum Kirim ke User
Buka file `eterpedia-<slug>-contact-sheet.jpg` serta beberapa PNG slide memakai tool pembaca gambar (`read_file`) untuk memastikan:
1. Semua teks terbaca tajam, tidak menabrak pinggir kartu, dan tidak ada gambar gagal termuat.
2. Kontras teks memenuhi WCAG AA dan ritme antar slide terlihat bervariasi.
3. Laporkan lokasi file PNG HD dan `caption.txt` kepada user.

---

## Mode Reels / Video Reaction (`1080x1920`, Portrait & Landscape)

Untuk konten video pendek / reaction / build spotlight (misal me-react karya megabuild kreator Indonesia atau luar), gunakan engine `eterpedia-reels/build_reel.py` (lihat detail di `../eterpedia-reels/DESIGN-LOCK-REELS.md`):

### Aturan Wajib Hak Cipta & Credit Video Orang Lain:
- **WAJIB** mencari tahu dan mengisi `"creator_handle"` (username `@...` atau nama kanal resmi kreator) serta `"creator_platform"` (`"YouTube"`, `"TikTok"`, `"Instagram"`, `"Reddit"`, `"X"`), ditambah `"source_url"` bila ada.
- **DILARANG** mengosongkan credit atau menulis `"unknown"` / `"sumber internet"` (validator otomatis menggagalkan render).
- Credit wajib tampil di dalam frame overlay (`Sumber: <Platform> / <Handle>`) **DAN** tertulis/ter-tag di `caption.txt` lengkap dengan kalimat izin penurunan konten (`DM @eterpedia.mc jika ingin pembaruan credit atau permintaan penurunan konten.`).

### Pilihan `layout` & `theme` di `reel.json`:
- `"layout"`: `"landscape-spotlight"` (video 16:9 utuh di tengah), `"portrait-hud"` (video 9:16 layar penuh + HUD mengambang), atau `"split-reaction"` (2 video atas-bawah: klip karya + video reaksi).
- `"theme"`: `"cinema-dark"` (panggung gelap sinematik `#1B140E`) atau `"light"` (panggung terang `#F2EAD3`).
- `"outro"`: `true` atau `false` (`outro_variant`: `"cta-hosting"`, `"cta-topup"`, `"cta-minecraft-shop"`, `"cta-community"`).

### Perintah Render Reels (Menghasilkan RGBA `overlay.png`, `cover.png`, `caption.txt`, dan `.mp4`):
```bash
python3 "etershop-template-pack/eterpedia-reels/build_reel.py" "path/ke/reel.json" [--video klip.mp4] [--reaction cam.mp4]
```
