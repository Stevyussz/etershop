"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  HelpCircle, ChevronDown, Search, ArrowLeft, Zap,
  Package, Shield, Gamepad, Smartphone, MessageSquare, ChevronRight,
  Star, Lock, CheckCircle2, CreditCard, FileText
} from "lucide-react";

const faqCategories = [
  {
    id: "umum",
    label: "Umum",
    icon: HelpCircle,
    color: "violet",
    faqs: [
      { q: "Apa itu EterShop?", a: "EterShop adalah platform top-up game dan layanan digital terpercaya yang menyediakan Diamond FF, Diamond ML, Voucher Game, Pulsa, Token PLN, dan E-Wallet. Semua proses berjalan otomatis 24 jam dengan harga terbaik." },
      { q: "Apakah EterShop aman dan terpercaya?", a: "Ya, 100% aman. EterShop menggunakan gateway pembayaran resmi Midtrans (anak perusahaan Gojek) dan beroperasi dengan provider resmi Digiflazz. Semua transaksi terenkripsi dan bergaransi. Kami telah memproses 470+ pesanan sukses." },
      { q: "Apakah EterShop beroperasi 24 jam?", a: "Ya. Sistem kami berjalan otomatis 24 jam sehari, 7 hari seminggu, termasuk hari libur nasional. Produk biasanya terkirim dalam 1–5 menit setelah pembayaran dikonfirmasi." },
      { q: "Berapa lama proses pengiriman produk?", a: "Untuk top-up game dan PPOB, proses biasanya selesai dalam 1–5 menit secara otomatis. Dalam kondisi server provider sedang sibuk atau gangguan, bisa memakan waktu hingga 1×24 jam. Jika lebih dari itu, hubungi admin kami." },
      { q: "Apakah ada biaya layanan tambahan?", a: "Tidak ada biaya tersembunyi. Harga yang tertera di katalog sudah merupakan harga final termasuk semua biaya layanan." },
      { q: "Bagaimana cara melacak pesanan saya?", a: "Buka halaman Lacak Pesanan di menu navigasi, masukkan nomor pesanan. Kamu juga bisa melihat status real-time dari halaman hasil transaksi." },
    ]
  },
  {
    id: "topup",
    label: "Top Up Game",
    icon: Gamepad,
    color: "indigo",
    faqs: [
      { q: "Game apa saja yang tersedia di EterShop?", a: "Kami menyediakan top-up untuk berbagai game populer seperti Mobile Legends, Free Fire, PUBG Mobile, Valorant, Genshin Impact, Honor of Kings, dan banyak lagi. Lihat katalog lengkapnya di halaman Top Up." },
      { q: "Bagaimana cara menemukan User ID saya?", a: "Mobile Legends: Buka profil → salin angka sebelum ( ) sebagai User ID dan angka di dalam ( ) sebagai Zone ID. Free Fire: Buka profil akun → salin angka 9-10 digit di bawah nama. PUBG Mobile: Buka profil → lihat Character ID." },
      { q: "Apakah produk yang saya beli langsung masuk ke akun game?", a: "Ya. Diamond, Gold, UC, VP, dan mata uang dalam game lainnya langsung masuk secara otomatis ke akun yang kamu daftarkan. Tidak perlu login ke akun kamu. Pastikan ID yang dimasukkan benar!" },
      { q: "Mengapa saya perlu memasukkan Zone ID untuk Mobile Legends?", a: "Mobile Legends menggunakan kombinasi User ID + Zone ID untuk mengidentifikasi akun secara unik. Zone ID bisa ditemukan di dalam tanda kurung () setelah User ID di profil game kamu." },
      { q: "Apakah bisa top-up akun orang lain?", a: "Bisa! Cukup masukkan User ID milik akun yang ingin kamu tuju. Tidak harus akun kamu sendiri." },
      { q: "Top-up saya sudah dibayar tapi belum masuk, kenapa?", a: "Beberapa kemungkinan: (1) Server provider sedang sibuk — tunggu hingga 15 menit. (2) User ID yang dimasukkan salah. (3) Akun game sedang dalam maintenance. Jika lebih dari 30 menit belum masuk, segera hubungi admin dengan bukti pembayaran." },
    ]
  },
  {
    id: "ppob",
    label: "Pulsa & PPOB",
    icon: Smartphone,
    color: "blue",
    faqs: [
      { q: "Operator pulsa apa saja yang didukung?", a: "Kami mendukung semua operator besar Indonesia: Telkomsel, Indosat Ooredoo, XL Axiata, Axis, Tri (3), Smartfren, dan By.U." },
      { q: "Apakah pembelian token PLN butuh waktu lama?", a: "Token PLN biasanya terkirim dalam 1–5 menit dalam bentuk 20 digit kode token yang dikirimkan ke halaman hasil transaksi dan bisa disalin." },
      { q: "Bagaimana cara mengisi e-wallet (GoPay, OVO, dsb.)?", a: "Masukkan nomor HP yang terdaftar di e-wallet tersebut, pilih nominal, lalu bayar. Saldo akan masuk otomatis ke e-wallet kamu dalam hitungan menit." },
      { q: "Apakah nomor HP untuk pulsa harus aktif?", a: "Ya, nomor tujuan harus aktif (tidak dalam masa tenggang kedaluwarsa). Pastikan nomor yang dimasukkan benar sebelum melakukan pembayaran." },
    ]
  },
  {
    id: "pembayaran",
    label: "Pembayaran",
    icon: CreditCard,
    color: "emerald",
    faqs: [
      { q: "Metode pembayaran apa saja yang tersedia?", a: "Saat ini EterShop menggunakan QRIS sebagai metode pembayaran utama. QRIS bisa dibayar menggunakan GoPay, OVO, DANA, ShopeePay, LinkAja, dan semua aplikasi mobile banking yang mendukung QRIS (BCA, BNI, BRI, Mandiri, dll.)." },
      { q: "Berapa lama QR Code berlaku?", a: "QR Code berlaku selama 15 menit sejak dibuat. Jika sudah kedaluwarsa, kamu perlu membuat pesanan baru. Pesanan yang tidak dibayar akan dibatalkan otomatis." },
      { q: "Apakah pembayaran saya aman?", a: "Ya, 100% aman. Semua transaksi diproses oleh Midtrans — payment gateway resmi bersertifikat PCI DSS Level 1. EterShop tidak pernah menyimpan data kartu atau rekening bank kamu." },
      { q: "Saya sudah bayar tapi status pesanan masih pending?", a: "Konfirmasi pembayaran dari bank/e-wallet biasanya memerlukan 1–3 menit. Jika setelah 5 menit masih pending, coba refresh halaman. Jika lebih dari 15 menit, hubungi admin dengan bukti transfer." },
      { q: "Apakah ada minimal transaksi?", a: "Tidak ada minimal transaksi khusus. Kamu bisa membeli produk dengan harga berapapun sesuai yang tersedia di katalog kami." },
      { q: "Kenapa harga di EterShop bisa lebih murah dari toko lain?", a: "EterShop menggunakan harga grosir dari provider resmi Digiflazz dan menjual langsung ke konsumen dengan margin yang sangat tipis. Tidak ada perantara tambahan." },
    ]
  },
  {
    id: "pesanan",
    label: "Pesanan & Refund",
    icon: Package,
    color: "amber",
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
    icon: Shield,
    color: "rose",
    faqs: [
      { q: "Apakah akun game saya aman ketika top-up di EterShop?", a: "Ya, 100% aman. EterShop tidak pernah meminta password atau informasi login akun game kamu. Kami hanya membutuhkan User ID (dan Zone ID untuk game tertentu) — bukan password." },
      { q: "Bagaimana EterShop melindungi data saya?", a: "Data transaksi disimpan di database terenkripsi. Data pembayaran diproses sepenuhnya oleh Midtrans (bersertifikat PCI DSS). EterShop tidak pernah menjual atau membagikan data Anda kepada pihak ketiga." },
      { q: "Ada yang mengaku sebagai admin EterShop meminta saldo/OTP. Benarkah?", a: "❌ PENIPUAN! EterShop tidak pernah menghubungi Anda terlebih dahulu untuk meminta uang, saldo, kode OTP, atau informasi pribadi apapun. Jika ada yang mengaku admin EterShop dan meminta hal tersebut, abaikan dan laporkan ke kami segera." },
      { q: "Apakah EterShop menerima pembayaran ke rekening pribadi?", a: "❌ TIDAK PERNAH. Semua pembayaran hanya dilakukan melalui sistem QRIS resmi dari Midtrans di halaman checkout kami. Jangan transfer ke rekening pribadi siapapun yang mengklaim dari EterShop." },
    ]
  },
]

const colorMap: Record<string, { text: string; bg: string; border: string; activeBg: string }> = {
  violet:  { text: "text-violet-400",  bg: "bg-violet-500/10",  border: "border-violet-500/20",  activeBg: "bg-violet-500" },
  indigo:  { text: "text-indigo-400",  bg: "bg-indigo-500/10",  border: "border-indigo-500/20",  activeBg: "bg-indigo-500" },
  blue:    { text: "text-blue-400",    bg: "bg-blue-500/10",    border: "border-blue-500/20",    activeBg: "bg-blue-500" },
  emerald: { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20", activeBg: "bg-emerald-500" },
  amber:   { text: "text-amber-400",   bg: "bg-amber-500/10",   border: "border-amber-500/20",   activeBg: "bg-amber-500" },
  rose:    { text: "text-rose-400",    bg: "bg-rose-500/10",    border: "border-rose-500/20",    activeBg: "bg-rose-500" },
}

function FAQAccordion({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`border rounded-2xl transition-all duration-200 overflow-hidden ${open ? "border-violet-500/25 bg-violet-500/[0.03]" : "border-white/[0.05] bg-white/[0.01] hover:border-white/10"}`}>
      <button onClick={() => setOpen(!open)} className="w-full text-left px-5 py-4 flex items-start gap-3 group">
        <div className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${open ? "border-violet-500/50 bg-violet-500/20" : "border-white/10"}`}>
          {open ? <CheckCircle2 className="w-3 h-3 text-violet-400" /> : <HelpCircle className="w-3 h-3 text-slate-600" />}
        </div>
        <span className={`text-sm font-bold flex-1 leading-snug transition-colors ${open ? "text-white" : "text-slate-300 group-hover:text-white"}`}>{q}</span>
        <ChevronDown className={`w-4 h-4 flex-shrink-0 mt-0.5 transition-transform duration-300 text-slate-500 ${open ? "rotate-180 text-violet-400" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
            <div className="px-5 pb-5 ml-8">
              <p className="text-sm text-slate-400 leading-relaxed">{a}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function FAQClient() {
  const [activeTab, setActiveTab] = useState("umum")
  const [search, setSearch] = useState("")

  const activeCategory = faqCategories.find(c => c.id === activeTab)
  const totalFaqs = faqCategories.reduce((a, c) => a + c.faqs.length, 0)

  const searchResults = search.trim().length > 1
    ? faqCategories.flatMap(c => c.faqs.filter(f =>
        f.q.toLowerCase().includes(search.toLowerCase()) || f.a.toLowerCase().includes(search.toLowerCase())
      ).map(f => ({ ...f, category: c.label })))
    : []

  return (
    <div className="min-h-screen bg-[#09090f]">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[700px] h-[280px] bg-indigo-600/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Hero */}
      <div className="relative border-b border-white/[0.05]">
        <div className="container mx-auto px-4 max-w-5xl py-12">
          <Link href="/topup" className="inline-flex items-center gap-2 text-slate-500 hover:text-white text-sm mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Kembali ke Toko
          </Link>
          <div className="flex flex-col md:flex-row md:items-end gap-6 justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 mb-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[11px] font-bold uppercase tracking-widest">
                <Star className="w-3 h-3" /> Pusat Bantuan
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
                FAQ — Pertanyaan<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">yang Sering Ditanya</span>
              </h1>
              <p className="text-slate-500 mt-3 text-sm max-w-lg leading-relaxed">
                Temukan jawaban cepat untuk pertanyaan seputar layanan, pembayaran, top-up game, dan keamanan EterShop.
              </p>
            </div>
            <div className="flex gap-4 flex-shrink-0">
              {[{ label: "Pertanyaan", value: `${totalFaqs}+` }, { label: "Kategori", value: `${faqCategories.length}` }].map(({ label, value }) => (
                <div key={label} className="text-center">
                  <div className="text-2xl font-black text-white">{value}</div>
                  <div className="text-[11px] text-slate-600">{label}</div>
                </div>
              ))}
            </div>
          </div>
          {/* Search */}
          <div className="mt-6 relative max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Cari pertanyaan..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 rounded-2xl h-12 pl-11 pr-4 text-white text-sm focus:outline-none focus:border-violet-500/40 focus:ring-2 focus:ring-violet-500/10 transition-all placeholder:text-slate-600"
            />
            {search && <button onClick={() => setSearch("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors text-xs">✕</button>}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 max-w-5xl py-10">
        {/* Search results */}
        {search.trim().length > 1 ? (
          <div>
            <p className="text-sm text-slate-500 mb-4">
              {searchResults.length} hasil untuk <strong className="text-white">"{search}"</strong>
            </p>
            {searchResults.length > 0 ? (
              <div className="space-y-2">
                {searchResults.map((f, i) => (
                  <div key={i}>
                    <div className="text-[10px] text-violet-500 font-bold uppercase tracking-widest mb-1 ml-1">{f.category}</div>
                    <FAQAccordion q={f.q} a={f.a} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 text-slate-600">
                <HelpCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="font-bold text-white mb-1">Tidak ditemukan</p>
                <p className="text-sm">Coba kata kunci lain atau hubungi admin kami.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Category sidebar */}
            <aside className="lg:w-56 flex-shrink-0">
              <div className="lg:sticky lg:top-24 space-y-1.5">
                {faqCategories.map(({ id, label, icon: Icon, color, faqs }) => {
                  const isActive = activeTab === id
                  const c = colorMap[color] ?? colorMap.violet
                  return (
                    <button
                      key={id}
                      onClick={() => setActiveTab(id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all text-left ${isActive ? `${c.activeBg} text-white shadow-lg` : "text-slate-500 hover:text-white hover:bg-white/5"}`}
                    >
                      <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-white" : c.text}`} />
                      {label}
                      <span className={`ml-auto text-[10px] font-black ${isActive ? "text-white/60" : "text-slate-700"}`}>{faqs.length}</span>
                    </button>
                  )
                })}
                <div className="pt-4 mt-2 border-t border-white/5 space-y-1">
                  <Link href="/terms" className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-violet-400 hover:bg-violet-500/5 transition-all">
                    <Lock className="w-3.5 h-3.5" /> Syarat & Ketentuan <ChevronRight className="w-3 h-3 ml-auto" />
                  </Link>
                  <Link href="/topup/track" className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-violet-400 hover:bg-violet-500/5 transition-all">
                    <Package className="w-3.5 h-3.5" /> Lacak Pesanan <ChevronRight className="w-3 h-3 ml-auto" />
                  </Link>
                </div>
              </div>
            </aside>

            {/* FAQ content */}
            <div className="flex-1 min-w-0">
              {activeCategory && (
                <AnimatePresence mode="wait">
                  <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
                    <div className="flex items-center gap-3 mb-5">
                      {(() => {
                        const c = colorMap[activeCategory.color] ?? colorMap.violet
                        const Icon = activeCategory.icon
                        return (
                          <>
                            <div className={`w-10 h-10 rounded-2xl ${c.bg} border ${c.border} flex items-center justify-center`}>
                              <Icon className={`w-5 h-5 ${c.text}`} />
                            </div>
                            <div>
                              <h2 className="text-lg font-black text-white">{activeCategory.label}</h2>
                              <p className="text-xs text-slate-600">{activeCategory.faqs.length} pertanyaan</p>
                            </div>
                          </>
                        )
                      })()}
                    </div>
                    <div className="space-y-2">
                      {activeCategory.faqs.map((faq, i) => <FAQAccordion key={i} q={faq.q} a={faq.a} />)}
                    </div>
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="mt-14 bg-gradient-to-br from-violet-900/30 to-indigo-900/20 border border-violet-500/15 rounded-3xl p-8 text-center">
          <div className="w-14 h-14 bg-violet-500/15 border border-violet-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <MessageSquare className="w-7 h-7 text-violet-400" />
          </div>
          <h3 className="text-xl font-black text-white mb-2">Masih ada pertanyaan?</h3>
          <p className="text-slate-500 text-sm max-w-md mx-auto mb-6 leading-relaxed">
            Tim admin EterShop siap membantu kamu 24/7. Hubungi kami melalui WhatsApp atau bergabung di Discord.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a href="https://wa.me/c/6285175224481" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-2xl font-bold text-sm transition-all shadow-lg shadow-violet-600/25 hover:-translate-y-0.5">
              <MessageSquare className="w-4 h-4" /> WhatsApp Admin
            </a>
            <a href="https://dsc.gg/etershop" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 px-6 py-3 bg-white/[0.06] hover:bg-white/10 border border-white/10 text-white rounded-2xl font-bold text-sm transition-all hover:-translate-y-0.5">
              <Zap className="w-4 h-4" /> Discord Server
            </a>
            <Link href="/topup/track"
              className="flex items-center gap-2 px-6 py-3 bg-white/[0.06] hover:bg-white/10 border border-white/10 text-white rounded-2xl font-bold text-sm transition-all hover:-translate-y-0.5">
              <Package className="w-4 h-4" /> Lacak Pesanan
            </Link>
          </div>
        </div>

        <div className="text-center mt-8 text-xs text-slate-700">
          Dengan menggunakan layanan EterShop, Anda menyetujui{" "}
          <Link href="/terms" className="text-violet-500 hover:text-violet-300 transition-colors underline underline-offset-2">Syarat & Ketentuan</Link>{" "}
          kami. &copy; 2026 EterShop.
        </div>
      </div>
    </div>
  )
}
