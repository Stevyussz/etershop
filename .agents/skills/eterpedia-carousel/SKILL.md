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
4. **Pilih varian soft-CTA EterShop yang nyambung dengan topik** (`cta-hosting`, `cta-topup`, `cta-minecraft-shop`, atau `cta-community`).
5. **WAJIB jalankan script render sampai keluar file gambar PNG HD / video MP4** (jangan hanya memberikan kode mentah):
   - **Untuk Carousel Feed (`2160x2700` PNG HD)**:
     ```bash
     python3 "etershop-template-pack/eterpedia-carousel/build_carousel.py" "<path/ke/post.json>"
     ```
   - **Untuk Reels / Video Reaction (`1080x1920` RGBA `overlay.png`, `cover.png`, `outro.png`, dan `.mp4` jika ada video)**:
     ```bash
     python3 "etershop-template-pack/eterpedia-reels/build_reel.py" "<path/ke/reel.json>" [--video klip.mp4] [--reaction cam.mp4]
     ```
6. **Inspeksi visual file PNG hasil render** sebelum menyerahkan ke user untuk memastikan safe-zone aman, credit kreator terbaca jelas, tidak ada teks terpotong, dan kontras tajam.
