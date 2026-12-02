# Eterpedia Content Pack (`@eterpedia.mc` x `EterShop`)

Paket sistem desain terkunci & engine render otomatis khusus akun komunitas & ensiklopedia Minecraft **`@eterpedia.mc`** yang terhubung halus (*soft-promote*) ke **EterShop (`etershop.eterverse.my.id`)**.

## Dua Modul Utama

### 1. `eterpedia-carousel/` — Carousel Feed Instagram (`1080x1350` -> PNG HD `2160x2700`)
- `DESIGN-LOCK.md` & `SKILL.md`: Sistem desain terkunci v2.0 (7 variasi layout konten + 4 variasi slide soft-CTA EterShop).
- `build_carousel.py`: Validasi JSON + render otomatis semua slide ke **PNG HD `2160x2700 px`** + `caption.txt` + `contact-sheet.jpg`.
- `examples/`: 4 contoh lengkap siap posting (`01-fakta-unik`, `02-tips-anti-lag`, `03-update-deep-freeze`, dan seri mingguan `04-modpedia-sodium`).

```bash
python3 etershop-template-pack/eterpedia-carousel/build_carousel.py etershop-template-pack/eterpedia-carousel/examples/01-fakta-unik/post.json
```

### 2. `eterpedia-reels/` — Video Reaction / Spotlight Reels & Shorts (`1080x1920` RGBA Overlay + MP4)
- `DESIGN-LOCK-REELS.md`: Sistem safe-zone terkunci Instagram Reels (`9:16`), mendukung 2 tema panggung (`"light"` dan `"cinema-dark"`), 3 layout (`landscape-spotlight`, `portrait-hud`, `split-reaction`), serta opsi endcard 2 detik (`"outro": true/false`).
- `build_reel.py`: Menghasilkan **`overlay.png` RGBA transparan** (siap tempel di CapCut/VN/Premiere), **`cover.png`** (aman grid profil `4:5`), **`outro.png`**, **`caption.txt`**, serta **otomatis merender video `.mp4` H.264** via FFmpeg jika diberi argumen `--video`.
- `examples/`: 4 contoh lengkap (`01-borobudur-cinema-dark`, `02-borobudur-light`, `03-portrait-megabuild`, `04-split-reaction`).

```bash
# Hanya buat PNG transparan (untuk CapCut/VN) + Cover + Caption:
python3 etershop-template-pack/eterpedia-reels/build_reel.py etershop-template-pack/eterpedia-reels/examples/01-borobudur-cinema-dark/reel.json

# Sekalian render video MP4 otomatis dengan FFmpeg:
python3 etershop-template-pack/eterpedia-reels/build_reel.py etershop-template-pack/eterpedia-reels/examples/01-borobudur-cinema-dark/reel.json --video klip_sumber.mp4
```

### 3. `eterpedia-avatar/` — Foto Profil Resmi `@eterpedia.mc` (`2160x2160` PNG HD)
Dibangun ulang kapan saja lewat `python3 etershop-template-pack/eterpedia-carousel/build_avatar.py`.
