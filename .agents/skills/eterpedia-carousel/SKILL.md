---
name: eterpedia-carousel
description: Research Minecraft facts/updates/tips/viral builds, populate the locked @eterpedia.mc templates (1080x1350 Carousel OR 1080x1920 Reels/Reaction for Portrait & Landscape videos) with contextual EterShop soft-CTA, and automatically render HD PNGs or MP4 videos.
---

# Eterpedia Content Engine (`@eterpedia.mc` x `EterShop`)

Gunakan skill ini setiap kali diminta membuat konten Instagram untuk **`@eterpedia.mc`**:
1. **Carousel Feed (`1080x1350` -> PNG HD `2160x2700`)** memakai `eterpedia-carousel/build_carousel.py`.
2. **Reels / Reaction / Video Spotlight (`1080x1920` RGBA Overlay + Cover + Auto MP4)** memakai `eterpedia-reels/build_reel.py`.

Baca referensi lengkap sebelum mengeksekusi:
- Panduan Carousel: `etershop-template-pack/eterpedia-carousel/SKILL.md` & `DESIGN-LOCK.md`
- Panduan Reels (Landscape, Portrait & Split Reaction): `etershop-template-pack/eterpedia-reels/DESIGN-LOCK-REELS.md`
- Contoh siap pakai: `etershop-template-pack/eterpedia-carousel/examples/` & `etershop-template-pack/eterpedia-reels/examples/`

## Aturan Wajib Agen AI

1. **WAJIB CANTUMKAN SOURCE / CREDIT / TAG KREATOR ASLI (ATURAN HAK CIPTA & ETIKA REPOST)**:
   - Setiap kali membuat konten *reaction*, *build spotlight*, atau mengambil cuplikan video/gambar karya kreator lain, kamu **WAJIB** mencari tahu nama/username kreator aslinya beserta platform asalnya (`YouTube`, `TikTok`, `Instagram`, `Reddit`, `X`).
   - Pada `reel.json`, wajib mengisi `"creator_handle"` (gunakan `@username` IG/TikTok kreator bila ada agar langsung ke-tag di caption, atau nama channel resminya), `"creator_platform"`, dan `"source_url"` (link video asli).
   - **DILARANG KERAS** mengosongkan credit atau menulis `"unknown"` / `"sumber internet"` (`build_reel.py` akan otomatis menolak render!). Jika kreator asli benar-benar tidak dapat diverifikasi, jangan ambil videonya atau tanyakan dulu ke user.
   - Pastikan credit tampil di dalam frame video (`credit`) **DAN** tertulis + ter-tag di `caption.txt` beserta kalimat etika penurunan konten (`DM @eterpedia.mc jika ingin pembaruan credit atau permintaan penurunan konten`).
2. **Riset fakta nyata lebih dulu** (dilarang mengarang klaim, dilarang memakai em dash `—` atau buzzword AI).
3. **Tulis judul/headline dalam sentence case** (huruf kapital hanya di awal kalimat dan nama diri/istilah resmi, BUKAN ALL CAPS) agar huruf `Pixelify Sans` terbaca tajam.
4. **Community-First & Ultra-Soft Co-Branding (DILARANG JUALAN KERAS)**:
   - Prioritas utama `@eterpedia.mc` adalah **kenyamanan tontonan/bacaan, interaksi komentar, save, share, dan follow organik**.
   - Jangan menulis kalimat promosi kasar/jualan di slide, overlay video, maupun caption. Gunakan varian slide penutup (`cta-pure`, `cta-community`, `cta-hosting`, `cta-topup`, `cta-minecraft-shop`) yang fokus 85% pada diskusi komunitas `@eterpedia.mc` + 15% *Whisper Note* kalem (`Didukung oleh EterShop • etershop.eterverse.my.id`).
   - Pada Reels (`reel.json`), layar utama video 100% bebas banner promosi, dan biarkan `"outro": false` secara default agar video me-*loop* mulus (nyalakan `"outro": true` hanya jika diminta user).
5. **Aturan Khusus Seri Mingguan `ModPedia` (`"series": "modpedia"`, Tayang Sabtu 19:00 WIB)**:
   - Hanya bahas **mod gratis resmi dari Modrinth atau CurseForge** (wajib ambil screenshot asli dari halaman galeri mod, **DILARANG memakai gambar AI** untuk slide mod).
   - Wajib tepat **6 slide** dengan kategori `"category": "REVIEW"` dan urutan layout:
     1. `cover`: nama mod + hook 1 kalimat + `"edition"` (`"JAVA ONLY"` / `"BEDROCK"` / `"JAVA & BEDROCK"`) + `"downloads"` + `"author"` + `"mod_icon"`.
     2. `spotlight`: penjelasan mod ini melakukan apa (2-3 kalimat).
     3. `checklist`: 3 poin kenapa mod ini keren + screenshot asli.
     4. `steps`: 4 langkah cara pasang (`Loader -> Download -> Folder mods -> Main`).
     5. `big-stat`: `"final_score"` (`1.0..5.0`) + 2 statistik (`Total Unduhan`, `Versi Minecraft`) + 5 rubrik tetap (`Fungsi`, `Visual`, `Performa`, `Gampang dipasang`, `Worth it buat mabar` masing-masing skor `1..5`) + `"meta_note"` berisi nama author, nomor versi, dan tanggal cek.
     6. `cta-hosting` (atau `cta-pure`): ajakan komen request mod minggu depan + save panduan.
6. **WAJIB jalankan script render sampai keluar file gambar PNG HD / video MP4** (jangan hanya memberikan kode mentah):
   - **Untuk Carousel Feed (`2160x2700` PNG HD)**:
     ```bash
     python3 "etershop-template-pack/eterpedia-carousel/build_carousel.py" "<path/ke/post.json>"
     ```
   - **Untuk Reels / Video Reaction (`1080x1920` RGBA `overlay.png`, `cover.png`, `outro.png`, dan `.mp4` jika ada video)**:
     ```bash
     python3 "etershop-template-pack/eterpedia-reels/build_reel.py" "<path/ke/reel.json>" [--video klip.mp4] [--reaction cam.mp4]
     ```
6. **Inspeksi visual file PNG hasil render** sebelum menyerahkan ke user untuk memastikan safe-zone aman, credit kreator terbaca jelas, tidak ada teks terpotong, dan kontras tajam.
