"use client";

import { useState } from "react";
import Link from "next/link";
import { PixelIcon, type PixelIconName } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";

const faqCategories = [
  {
    id: "umum",
    label: "Umum",
    icon: "info" as PixelIconName,
    faqs: [
      { q: "Apa itu EterShop?", a: "EterShop adalah platform top-up game dan layanan digital terpercaya yang menyediakan Diamond FF, Diamond ML, Voucher Game, Pulsa, Token PLN, dan E-Wallet. Semua proses berjalan otomatis 24 jam dengan harga terbaik." },
      { q: "Apakah EterShop aman dan terpercaya?", a: "Ya, 100% aman. EterShop menggunakan gateway pembayaran resmi Midtrans (anak perusahaan Gojek) dan sistem distribusi produk digital bersertifikat. Semua transaksi terenkripsi dan bergaransi. Kami telah memproses 470+ pesanan sukses." },
      { q: "Apakah EterShop beroperasi 24 jam?", a: "Ya. Sistem kami berjalan otomatis 24 jam sehari, 7 hari seminggu, termasuk hari libur nasional. Produk biasanya terkirim dalam 5 detik hingga maks. 5 menit setelah pembayaran dikonfirmasi." },
      { q: "Berapa lama proses pengiriman produk?", a: "Proses biasanya selesai dalam 5 detik hingga maks. 5 menit secara otomatis. Jika lebih dari 5 menit, segera hubungi tim kami di cs.etershop@proton.me atau WhatsApp Admin dengan menyertakan nomor pesanan." },
      { q: "Apakah ada biaya layanan tambahan?", a: "Tidak ada biaya tersembunyi. Harga yang tertera di katalog sudah merupakan harga final termasuk semua biaya layanan." },
      { q: "Bagaimana cara melacak pesanan saya?", a: "Buka halaman Lacak Pesanan di menu navigasi, masukkan nomor pesanan. Kamu juga bisa melihat status real-time dari halaman hasil transaksi." },
    ]
  },
  {
    id: "topup",
    label: "Top Up Game",
    icon: "gamepad" as PixelIconName,
    faqs: [
      { q: "Game apa saja yang tersedia di EterShop?", a: "Kami menyediakan top-up untuk berbagai game populer seperti Mobile Legends, Free Fire, PUBG Mobile, Valorant, Genshin Impact, Honor of Kings, dan banyak lagi. Lihat katalog lengkapnya di halaman Top Up." },
      { q: "Bagaimana cara menemukan User ID saya?", a: "Mobile Legends: Buka profil → salin angka sebelum ( ) sebagai User ID dan angka di dalam ( ) sebagai Zone ID. Free Fire: Buka profil akun → salin angka 9-10 digit di bawah nama. PUBG Mobile: Buka profil → lihat Character ID." },
      { q: "Apakah produk yang saya beli langsung masuk ke akun game?", a: "Ya. Diamond, Gold, UC, VP, dan mata uang dalam game lainnya langsung masuk secara otomatis ke akun yang kamu daftarkan. Tidak perlu login ke akun kamu. Pastikan ID yang dimasukkan benar!" },
      { q: "Mengapa saya perlu memasukkan Zone ID untuk Mobile Legends?", a: "Mobile Legends menggunakan kombinasi User ID + Zone ID untuk mengidentifikasi akun secara unik. Zone ID bisa ditemukan di dalam tanda kurung () setelah User ID di profil game kamu." },
      { q: "Apakah bisa top-up akun orang lain?", a: "Bisa! Cukup masukkan User ID milik akun yang ingin kamu tuju. Tidak harus akun kamu sendiri." },
      { q: "Top-up saya sudah dibayar tapi belum masuk, kenapa?", a: "Beberapa kemungkinan: (1) Server provider sedang sibuk, tunggu hingga 15 menit. (2) User ID yang dimasukkan salah. (3) Akun game sedang dalam maintenance. Jika lebih dari 30 menit belum masuk, segera hubungi admin dengan bukti pembayaran." },
    ]
  },
  {
    id: "ppob",
    label: "Pulsa & PPOB",
    icon: "phone" as PixelIconName,
    faqs: [
      { q: "Operator pulsa apa saja yang didukung?", a: "Kami mendukung semua operator besar Indonesia: Telkomsel, Indosat Ooredoo, XL Axiata, Axis, Tri (3), Smartfren, dan By.U." },
      { q: "Apakah pembelian token PLN butuh waktu lama?", a: "Token PLN biasanya terkirim dalam 5 detik hingga maks. 5 menit dalam bentuk 20 digit kode token yang dikirimkan ke halaman hasil transaksi dan bisa disalin." },
      { q: "Bagaimana cara mengisi e-wallet (GoPay, OVO, dsb.)?", a: "Masukkan nomor HP yang terdaftar di e-wallet tersebut, pilih nominal, lalu bayar. Saldo akan masuk otomatis ke e-wallet kamu dalam hitungan menit." },
      { q: "Apakah nomor HP untuk pulsa harus aktif?", a: "Ya, nomor tujuan harus aktif (tidak dalam masa tenggang kedaluwarsa). Pastikan nomor yang dimasukkan benar sebelum melakukan pembayaran." },
    ]
  },
  {
    id: "pembayaran",
    label: "Pembayaran",
    icon: "qr" as PixelIconName,
    faqs: [
      { q: "Metode pembayaran apa saja yang tersedia?", a: "Saat ini EterShop menggunakan QRIS sebagai metode pembayaran utama. QRIS bisa dibayar menggunakan GoPay, OVO, DANA, ShopeePay, LinkAja, dan semua aplikasi mobile banking yang mendukung QRIS (BCA, BNI, BRI, Mandiri, dll.)." },
      { q: "Berapa lama QR Code berlaku?", a: "QR Code berlaku selama 15 menit sejak dibuat. Jika sudah kedaluwarsa, kamu perlu membuat pesanan baru. Pesanan yang tidak dibayar akan dibatalkan otomatis." },
      { q: "Apakah pembayaran saya aman?", a: "Ya, 100% aman. Semua transaksi diproses oleh Midtrans, payment gateway resmi bersertifikat PCI DSS Level 1. EterShop tidak pernah menyimpan data kartu atau rekening bank kamu." },
      { q: "Saya sudah bayar tapi status pesanan masih pending?", a: "Konfirmasi pembayaran dari bank/e-wallet biasanya memerlukan 1–3 menit. Jika setelah 5 menit masih pending, coba refresh halaman. Jika lebih dari 15 menit, hubungi admin dengan bukti transfer." },
      { q: "Apakah ada minimal transaksi?", a: "Tidak ada minimal transaksi khusus. Kamu bisa membeli produk dengan harga berapapun sesuai yang tersedia di katalog kami." },
      { q: "Kenapa harga di EterShop bisa lebih murah dari toko lain?", a: "EterShop bermitra langsung dengan distributor produk digital resmi dan menjual langsung ke konsumen dengan margin yang sangat tipis. Tidak ada perantara tambahan." },
    ]
  },
  {
    id: "pesanan",
    label: "Pesanan & Refund",
    icon: "chest" as PixelIconName,
    faqs: [
      { q: "Kapan saya bisa mengajukan refund?", a: "Refund dapat diajukan jika: (1) Produk tidak terkirim setelah 1×24 jam dari pembayaran dikonfirmasi. (2) Terjadi double charge. (3) Produk yang diterima tidak sesuai pesanan. Hubungi admin dengan bukti transaksi." },
      { q: "Berapa lama proses refund?", a: "Setelah klaim disetujui, refund diproses dalam 1–3 hari kerja. Dana dikembalikan ke metode pembayaran asal (e-wallet yang digunakan untuk QRIS)." },
      { q: "Apakah bisa refund jika salah memasukkan ID?", a: "Sayangnya tidak bisa. Pengguna bertanggung jawab penuh atas kebenaran data yang dimasukkan. Jika produk berhasil terkirim ke ID yang salah, refund tidak dapat diproses karena transaksi sudah final dari sisi provider." },
      { q: "Saya tidak mendapat notifikasi setelah pembayaran berhasil?", a: "Kamu bisa langsung mengecek status di halaman hasil transaksi atau Lacak Pesanan. EterShop tidak menggunakan notifikasi email/SMS untuk saat ini. Simpan nomor pesanan kamu!" },
      { q: "Apakah pesanan yang berhasil bisa dibatalkan?", a: "Tidak. Begitu pembayaran dikonfirmasi dan produk berhasil diproses, pesanan tidak dapat dibatalkan karena sistem otomatis langsung meneruskan ke provider." },
    ]
  },
  {
    id: "keamanan",
    label: "Keamanan",
    icon: "shield" as PixelIconName,
    faqs: [
      { q: "Apakah akun game saya aman ketika top-up di EterShop?", a: "Ya, 100% aman. EterShop tidak pernah meminta password atau informasi login akun game kamu. Kami hanya membutuhkan User ID (dan Zone ID untuk game tertentu), bukan password." },
      { q: "Bagaimana EterShop melindungi data saya?", a: "Data transaksi disimpan di database terenkripsi. Data pembayaran diproses sepenuhnya oleh Midtrans (bersertifikat PCI DSS). EterShop tidak pernah menjual atau membagikan data Anda kepada pihak ketiga." },
      { q: "Ada yang mengaku sebagai admin EterShop meminta saldo/OTP. Benarkah?", a: "Itu penipuan. EterShop tidak pernah menghubungi Anda terlebih dahulu untuk meminta uang, saldo, kode OTP, atau informasi pribadi apapun. Jika ada yang mengaku admin EterShop dan meminta hal tersebut, abaikan dan laporkan ke kami segera." },
      { q: "Apakah EterShop menerima pembayaran ke rekening pribadi?", a: "Tidak pernah. Semua pembayaran hanya dilakukan melalui sistem QRIS resmi dari Midtrans di halaman checkout kami. Jangan transfer ke rekening pribadi siapapun yang mengklaim dari EterShop." },
    ]
  },
]

function FAQItem({ q, a }: { q: string; a: string }) {
  return (
    <details className="px-flat group bg-panel">
      <summary className="flex min-h-14 cursor-pointer list-none items-start gap-3 p-4 font-semibold leading-snug hover:bg-panel-2">
        <span className="px-slot grid h-7 w-7 shrink-0 place-items-center" aria-hidden="true">
          <PixelIcon name="chevron" size={10} rotate={270} className="transition-transform group-open:rotate-90" />
        </span>
        <span className="flex-1 pt-0.5">{q}</span>
      </summary>
      <p className="border-t-2 border-dashed border-ink/20 px-4 pb-4 pl-14 pt-3 text-sm leading-relaxed text-ink-2">{a}</p>
    </details>
  );
}

export default function FAQClient() {
  const [activeTab, setActiveTab] = useState("umum");
  const [search, setSearch] = useState("");

  const activeCategory = faqCategories.find((c) => c.id === activeTab);
  const q = search.trim().toLowerCase();
  const searchResults = q.length > 1
    ? faqCategories.flatMap((c) => c.faqs.filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)).map((f) => ({ ...f, category: c.label })))
    : [];

  return (
    <div className="container mx-auto max-w-5xl px-4 pt-14">
      <p className="mb-3 flex items-center gap-2 font-pixel text-base text-grass-d">
        <PixelIcon name="info" size={14} /> Pusat bantuan
      </p>
      <h1 className="px-title px-title-shadow text-4xl sm:text-5xl">Pertanyaan yang sering ditanya</h1>
      <p className="mt-3 max-w-xl text-ink-2">Seputar top up, pembayaran QRIS, refund, dan keamanan akun.</p>

      <div className="relative mt-6 max-w-xl">
        <label htmlFor="faq-search" className="sr-only">Cari pertanyaan</label>
        <input id="faq-search" type="search" placeholder="Cari: refund, zone id, qris..." value={search} onChange={(e) => setSearch(e.target.value)} className="px-input pl-11" />
        <PixelIcon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2" />
      </div>

      <div className="mt-10">
        {q.length > 1 ? (
          <section aria-live="polite" aria-labelledby="faq-hasil">
            <h2 id="faq-hasil" className="mb-4 text-sm text-ink-2">{searchResults.length} hasil untuk &ldquo;{search.trim()}&rdquo;</h2>
            {searchResults.length > 0 ? (
              <div className="space-y-4">
                {searchResults.map((f, i) => (
                  <div key={i}>
                    <p className="mb-2 font-pixel text-sm text-grass-d">{f.category}</p>
                    <FAQItem q={f.q} a={f.a} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-flat flex flex-col items-center gap-3 px-6 py-12 text-center">
                <Sprite name="chestOpen" size={72} />
                <p className="font-pixel text-xl">Belum ada jawabannya</p>
                <p className="text-sm text-ink-2">Tanyakan langsung ke admin, biasanya dibalas cepat.</p>
              </div>
            )}
          </section>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[14rem_1fr]">
            <div role="group" aria-label="Kategori FAQ" className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 py-1 lg:flex-col lg:overflow-visible">
              {faqCategories.map(({ id, label, icon, faqs }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-pressed={activeTab === id}
                  className="px-slot flex min-h-12 shrink-0 items-center gap-2.5 px-3.5 text-left font-pixel text-base whitespace-nowrap"
                >
                  <PixelIcon name={icon} size={14} /> {label}
                  <span className="ml-auto pl-2 font-sans text-xs font-bold text-ink-2">{faqs.length}</span>
                </button>
              ))}
            </div>
            {activeCategory && (
              <section aria-labelledby="faq-cat">
                <h2 id="faq-cat" className="mb-5 flex items-center gap-3 font-pixel text-2xl">
                  <PixelIcon name={activeCategory.icon} size={20} /> {activeCategory.label}
                </h2>
                <div className="space-y-4">
                  {activeCategory.faqs.map((faq, i) => <FAQItem key={`${activeTab}-${i}`} q={faq.q} a={faq.a} />)}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      <aside className="px-panel mt-16 grid items-center gap-6 bg-gold-l p-6 md:grid-cols-[auto_1fr]">
        <Sprite name="chestGold" size={64} />
        <div>
          <h2 className="font-pixel text-2xl">Masih bingung?</h2>
          <p className="mt-1 text-sm text-ink-2">Chat admin di WhatsApp, kirim email, atau cek status pesananmu sendiri.</p>
          <div className="mt-4 flex flex-wrap gap-4">
            <a href="https://wa.me/c/6285175224481" target="_blank" rel="noopener noreferrer" className="px-btn"><PixelIcon name="chat" size={14} /> WhatsApp admin</a>
            <a href="mailto:cs.etershop@proton.me" className="px-btn px-btn-cream"><PixelIcon name="mail" size={14} /> Email CS</a>
            <Link href="/topup/track" className="px-btn px-btn-cream"><PixelIcon name="map" size={14} /> Lacak pesanan</Link>
          </div>
        </div>
      </aside>
      <p className="mt-8 text-center text-sm text-ink-2">
        Dengan memakai EterShop, kamu menyetujui <Link href="/terms" className="font-semibold text-ink underline underline-offset-4">Syarat & Ketentuan</Link> kami.
      </p>
    </div>
  );
}
