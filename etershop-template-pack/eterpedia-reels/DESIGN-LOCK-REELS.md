# DESIGN-LOCK: @eterpedia.mc Instagram Reels / TikTok / Shorts System (v1.0)

Status: **TERKUNCI (LOCKED)** untuk konten video pendek / reaction / build spotlight **`@eterpedia.mc`** (`1080 x 1920 px`, rasio 9:16) yang terhubung halus ke **EterShop (`etershop.eterverse.my.id`)**.

> **Design Read:** Reading this as: 9:16 vertical short-form video overlay & MP4 compositing system (`@eterpedia.mc` x EterShop) for Indonesian Minecraft & gaming audiences, in a **Minecraft Block-Editorial** visual language with dual stage modes (`light` and `cinema-dark`), dial **ENERGY 3 / RHYTHM 2 / MOTION 2**.

---

## 1. Safe Zone Terkunci Instagram Reels (`1080 x 1920 px`)

- **Batas Aman Atas (`y >= 236 px`)**: Menghindari header Reels, tombol kembali, dan ikon kamera.
- **Batas Aman Bawah (`y <= 1474 px`, menyisakan `446 px` bawah bersih)**: Menghindari foto profil, `@eterpedia.mc`, tombol Follow, caption, dan marquee lagu.
- **Batas Aman Sisi Kanan Bawah (`x <= 940 px` untuk elemen pada `y >= 1020 px`)**: Menghindari deretan tombol Like, Comment, Repost, Share, dan piringan audio di sisi kanan layar.
- **Aman Grid Profil `4:5` (`y = 285..1635 px`)**: Kartu headline hook dan jendela video utama ditempatkan di pusat kanvas sehingga saat tampil sebagai thumbnail `4:5` di profil `@eterpedia.mc`, judul maupun subjek video tetap utuh.

---

## 2. Dua Tema Panggung (`theme`)

1. `"light"` (**Warm Birch Stage**): Latar panggung `#F2EAD3` / `#FFFBF0` seragam dengan carousel feed `@eterpedia.mc`. Cocok untuk fakta ringan, klip siang hari yang cerah, atau konten edukasi cepat.
2. `"cinema-dark"` (**Dark Oak Cinema Stage**): Latar panggung `#1B140E` gelap hangat agar mata penonton terkunci penuh ke layar video `16:9` (seperti sinematik shader megabuild Candi Borobudur), sementara kartu judul dan badge tetap memakai panel `#FFFBF0`, rumput `#2D6914`, dan emas `#F2B318`.

---

## 3. Tiga Layout Utama + Endcard Opsional

| Layout | Kapan Dipakai | Koordinat Lubang Video Transparan (`x, y, w, h`) |
|---|---|---|
| `landscape-spotlight` | Video sumber horizontal `16:9` (YouTube, PC gameplay, cinematic megabuild, trailer update) | `(48, 622, 984, 552)` (Bebas banner promosi; fokus 100% ke video + 1 bar ringkas fakta & credit kreator) |
| `portrait-hud` | Video sumber vertikal `9:16` / `4:5` (TikTok, Shorts, rekaman vertikal) | `(0, 0, 1080, 1920)` (75% layar bawah bersih total tanpa watermark/banner bawah) |
| `split-reaction` | Dua video atas-bawah (Atas: klip karya/momen, Bawah: facecam reaksi / gameplay pembanding) | Atas `(54, 250, 972, 512)` & Bawah `(54, 952, 876, 500)` |
| `outro: false` (Default) | Default **mati** agar video me-*loop* mulus; bila diset `true`, menampilkan endcard 2 detik ajakan **Follow `@eterpedia.mc`** + 1 baris *Supported by EterShop* | Full card `1080x1920` |

---

## 4. Aturan Keras Atribusi & Hak Cipta Video Kreator (WAJIB)

Setiap kali `@eterpedia.mc` me-react, mengulas, atau mengambil cuplikan video/build karya orang lain:
1. **Wajib Isi `creator_handle` & `creator_platform` di `reel.json`**:
   - Contoh: `"creator_handle": "@baww_mc"` (atau nama kanal asli `"Baww"`), `"creator_platform": "YouTube"`, serta `"source_url"` bila tersedia.
   - `build_reel.py` **otomatis menolak render (`CarouselValidationError`)** bila `creator_handle` kosong atau ditulis asal seperti `"unknown"`, `"random"`, `"internet"`, atau `"-"`.
2. **Wajib Tampil di Dalam Frame Video & di Caption**:
   - Badge sumber kreator selalu tampil jelas di dalam frame overlay (`Sumber: YouTube / Baww`).
   - File `caption.txt` otomatis menyertakan tag/credit kreator beserta kalimat etika kurasi aman:
     `DM @eterpedia.mc jika ingin pembaruan credit atau permintaan penurunan konten.`

---

## 5. Alasan Satu Baris Keputusan Desain (R-31)
- **Mengapa dual output (`overlay.png` RGBA + auto `.mp4` FFmpeg)?** Memberi fleksibilitas penuh: kreator manusia bisa menempelkan `overlay.png` di CapCut/VN dalam 5 detik, sedangkan agen AI bisa langsung merender `.mp4` siap upload otomatis.
- **Mengapa kolom bawah pada `landscape-spotlight`, `portrait-hud`, dan `split-reaction` dipersempit di sisi kanan (`right: 140-148px`)?** Mencegah tabrakan visual dengan deretan ikon Like/Comment/Share Instagram Reels di tepi kanan bawah.
- **Mengapa kalimat judul wajib *sentence case* dengan satu kata kunci blok emas?** Huruf kecil `Pixelify Sans` terbaca jauh lebih cepat dalam 2 detik pertama video dibanding ALL CAPS, sedangkan blok emas mengunci fokus mata pada inti cerita (mis. `Candi Borobudur`).
- **Mengapa panggung utama Reels 100% bebas banner promosi dan default `outro: false`?** Menghindari *ad-blindness* saat mengejar jangkauan organik & *looping watch-time*, sementara *endcard* opsional fokus mengajak *Follow `@eterpedia.mc`* dengan *Whisper Note* EterShop satu baris yang kalem.
