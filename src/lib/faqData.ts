import type { PixelIconName } from "@/components/pixel/PixelIcon";

export interface FaqEntry {
  q: string;
  a: string;
}

export interface FaqCategory {
  id: string;
  label: string;
  icon: PixelIconName;
  faqs: FaqEntry[];
}

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "umum",
    label: "Umum",
    icon: "info",
    faqs: [
      {
        q: "Apa itu EterShop?",
        a: "EterShop adalah platform top-up game dan layanan digital terpercaya yang menyediakan Diamond FF, Diamond ML, Voucher Game, Pulsa, Token PLN, dan E-Wallet, serta toko produk & jasa Minecraft. Semua proses top-up berjalan otomatis 24 jam dengan harga terbaik.",
      },
      {
        q: "Apakah EterShop aman dan terpercaya?",
        a: "Ya, 100% aman. EterShop menggunakan gateway pembayaran resmi Midtrans (anak perusahaan Gojek) dan sistem distribusi produk digital bersertifikat. Semua transaksi terenkripsi dan bergaransi. Kami telah memproses 470+ pesanan sukses.",
      },
      {
        q: "Apakah EterShop beroperasi 24 jam?",
        a: "Ya. Sistem top-up berjalan otomatis 24 jam sehari, 7 hari seminggu, termasuk hari libur nasional. Produk biasanya terkirim dalam 5 detik hingga maks. 5 menit setelah pembayaran dikonfirmasi.",
      },
      {
        q: "Berapa lama proses pengiriman produk?",
        a: "Top-up otomatis biasanya selesai dalam 5 detik hingga maks. 5 menit. Jika lebih dari 5 menit, segera hubungi tim kami di cs.etershop@proton.me atau WhatsApp Admin dengan menyertakan nomor pesanan.",
      },
      {
        q: "Apakah ada biaya layanan tambahan?",
        a: "Tidak ada biaya tersembunyi. Harga yang tertera di katalog sudah merupakan harga final termasuk semua biaya layanan.",
      },
      {
        q: "Bagaimana cara melacak pesanan saya?",
        a: "Buka halaman Lacak Pesanan (/lacak) di menu navigasi, masukkan nomor pesanan TRX-..., POS-..., atau ETR-... kamu untuk melihat progres terbarunya.",
      },
    ],
  },
  {
    id: "topup",
    label: "Top Up Game",
    icon: "gamepad",
    faqs: [
      {
        q: "Game apa saja yang tersedia di EterShop?",
        a: "Kami menyediakan top-up untuk berbagai game populer seperti Mobile Legends, Free Fire, PUBG Mobile, Valorant, Genshin Impact, Honor of Kings, dan banyak lagi. Lihat katalog lengkapnya di halaman Top Up.",
      },
      {
        q: "Bagaimana cara menemukan User ID saya?",
        a: "Mobile Legends: Buka profil -> salin angka sebelum ( ) sebagai User ID dan angka di dalam ( ) sebagai Zone ID. Free Fire: Buka profil akun -> salin angka 9-10 digit di bawah nama. PUBG Mobile: Buka profil -> lihat Character ID.",
      },
      {
        q: "Apakah produk yang saya beli langsung masuk ke akun game?",
        a: "Ya. Diamond, Gold, UC, VP, dan mata uang dalam game lainnya langsung masuk secara otomatis ke akun yang kamu daftarkan. Tidak perlu login ke akun kamu. Pastikan ID yang dimasukkan benar!",
      },
      {
        q: "Mengapa saya perlu memasukkan Zone ID untuk Mobile Legends?",
        a: "Mobile Legends menggunakan kombinasi User ID + Zone ID untuk mengidentifikasi akun secara unik. Zone ID bisa ditemukan di dalam tanda kurung () setelah User ID di profil game kamu.",
      },
      {
        q: "Apakah bisa top-up akun orang lain?",
        a: "Bisa! Cukup masukkan User ID milik akun yang ingin kamu tuju. Tidak harus akun kamu sendiri.",
      },
      {
        q: "Top-up saya sudah dibayar tapi belum masuk, kenapa?",
        a: "Beberapa kemungkinan: (1) Server provider sedang sibuk, tunggu hingga 15 menit. (2) User ID yang dimasukkan salah. (3) Akun game sedang dalam maintenance. Jika lebih dari 30 menit belum masuk, segera hubungi admin dengan bukti pembayaran.",
      },
    ],
  },
  {
    id: "ppob",
    label: "Pulsa & PPOB",
    icon: "phone",
    faqs: [
      {
        q: "Operator pulsa apa saja yang didukung?",
        a: "Kami mendukung semua operator besar Indonesia: Telkomsel, Indosat Ooredoo, XL Axiata, Axis, Tri (3), Smartfren, dan By.U.",
      },
      {
        q: "Apakah pembelian token PLN butuh waktu lama?",
        a: "Token PLN biasanya terkirim dalam 5 detik hingga maks. 5 menit dalam bentuk 20 digit kode token yang dikirimkan ke halaman hasil transaksi dan bisa disalin.",
      },
      {
        q: "Bagaimana cara mengisi e-wallet (GoPay, OVO, dsb.)?",
        a: "Masukkan nomor HP yang terdaftar di e-wallet tersebut, pilih nominal, lalu bayar. Saldo akan masuk otomatis ke e-wallet kamu dalam hitungan menit.",
      },
      {
        q: "Apakah nomor HP untuk pulsa harus aktif?",
        a: "Ya, nomor tujuan harus aktif (tidak dalam masa tenggang kedaluwarsa). Pastikan nomor yang dimasukkan benar sebelum melakukan pembayaran.",
      },
    ],
  },
  {
    id: "pembayaran",
    label: "Pembayaran",
    icon: "qr",
    faqs: [
      {
        q: "Metode pembayaran apa saja yang tersedia?",
        a: "Saat ini EterShop menggunakan QRIS sebagai metode pembayaran utama. QRIS bisa dibayar menggunakan GoPay, OVO, DANA, ShopeePay, LinkAja, dan semua aplikasi mobile banking yang mendukung QRIS (BCA, BNI, BRI, Mandiri, dll.).",
      },
      {
        q: "Berapa lama QR Code berlaku?",
        a: "QR Code berlaku selama 15 menit sejak dibuat. Jika sudah kedaluwarsa, kamu perlu membuat pesanan baru. Pesanan yang tidak dibayar akan dibatalkan otomatis.",
      },
      {
        q: "Apakah pembayaran saya aman?",
        a: "Ya, 100% aman. Semua transaksi diproses oleh Midtrans, payment gateway resmi bersertifikat PCI DSS Level 1. EterShop tidak pernah menyimpan data kartu atau rekening bank kamu.",
      },
      {
        q: "Saya sudah bayar tapi status pesanan masih pending?",
        a: "Konfirmasi pembayaran dari bank/e-wallet biasanya memerlukan 1–3 menit. Jika setelah 5 menit masih pending, coba refresh halaman. Jika lebih dari 15 menit, hubungi admin dengan bukti transfer.",
      },
      {
        q: "Apakah ada minimal transaksi?",
        a: "Pembayaran QRIS memiliki batas minimum Rp 1.000 mengikuti standar sistem pembayaran QRIS di Indonesia.",
      },
      {
        q: "Kenapa harga di EterShop bisa lebih murah dari toko lain?",
        a: "EterShop bermitra langsung dengan distributor produk digital resmi dan menjual langsung ke konsumen dengan margin yang sangat tipis. Tidak ada perantara tambahan.",
      },
    ],
  },
  {
    id: "pesanan",
    label: "Pesanan & Refund",
    icon: "chest",
    faqs: [
      {
        q: "Kapan saya bisa mengajukan refund?",
        a: "Refund dapat diajukan jika: (1) Produk tidak terkirim setelah 1x24 jam dari pembayaran dikonfirmasi. (2) Terjadi double charge. (3) Produk yang diterima tidak sesuai pesanan. Hubungi admin dengan bukti transaksi.",
      },
      {
        q: "Berapa lama proses refund?",
        a: "Setelah klaim disetujui, refund diproses dalam 1–3 hari kerja. Dana dikembalikan ke metode pembayaran asal (e-wallet yang digunakan untuk QRIS). Untuk top-up yang gagal otomatis di provider, sistem juga memicu auto-refund.",
      },
      {
        q: "Apakah bisa refund jika salah memasukkan ID?",
        a: "Sayangnya tidak bisa. Pengguna bertanggung jawab penuh atas kebenaran data yang dimasukkan. Jika produk berhasil terkirim ke ID yang salah, refund tidak dapat diproses karena transaksi sudah final dari sisi provider.",
      },
      {
        q: "Bagaimana cara mendapat kabar pembaruan status pesanan?",
        a: "Untuk Top-Up Game, status langsung muncul di halaman transaksi dan bisa dicek kapan saja lewat Lacak Pesanan (/lacak). Untuk Toko Minecraft, jika kamu mengisi email saat checkout, notifikasi pembayaran, balasan chat admin, dan pesanan selesai juga dikirim ke emailmu.",
      },
      {
        q: "Apakah pesanan yang berhasil bisa dibatalkan?",
        a: "Tidak. Begitu pembayaran dikonfirmasi dan produk berhasil diproses, pesanan tidak dapat dibatalkan karena sistem otomatis langsung meneruskan ke provider.",
      },
    ],
  },
  {
    id: "keamanan",
    label: "Keamanan",
    icon: "shield",
    faqs: [
      {
        q: "Apakah akun game saya aman ketika top-up di EterShop?",
        a: "Ya, 100% aman. EterShop tidak pernah meminta password atau informasi login akun game kamu. Kami hanya membutuhkan User ID (dan Zone ID untuk game tertentu), bukan password.",
      },
      {
        q: "Bagaimana EterShop melindungi data saya?",
        a: "Data transaksi disimpan di database terenkripsi. Data pembayaran diproses sepenuhnya oleh Midtrans (bersertifikat PCI DSS). EterShop tidak pernah menjual atau membagikan data Anda kepada pihak ketiga.",
      },
      {
        q: "Ada yang mengaku sebagai admin EterShop meminta saldo/OTP. Benarkah?",
        a: "Itu penipuan. EterShop tidak pernah menghubungi Anda terlebih dahulu untuk meminta uang, saldo, kode OTP, atau informasi pribadi apapun. Jika ada yang mengaku admin EterShop dan meminta hal tersebut, abaikan dan laporkan ke kami segera.",
      },
      {
        q: "Apakah EterShop menerima pembayaran ke rekening pribadi?",
        a: "Tidak pernah. Semua pembayaran hanya dilakukan melalui sistem QRIS resmi dari Midtrans di halaman checkout kami. Jangan transfer ke rekening pribadi siapapun yang mengklaim dari EterShop.",
      },
    ],
  },
];
