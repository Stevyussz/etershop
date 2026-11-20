import type { Metadata } from 'next'
import Link from 'next/link'
import { PixelIcon, type PixelIconName } from '@/components/pixel/PixelIcon'
import { ADMIN_WA_CATALOG, DISCORD_URL, SUPPORT_EMAIL } from '@/lib/site'

// Pixel stand-ins for the section icons
const px = (name: PixelIconName) => function PxIcon({ className }: { className?: string }) {
  return <PixelIcon name={name} size={16} className={className} />
}
const Shield = px('shield'), CreditCard = px('qr'), RefreshCw = px('refresh'), Lock = px('shield'), AlertTriangle = px('warning')
const Scale = px('scroll'), FileText = px('scroll'), ChevronRight = function PxChevron({ className }: { className?: string }) { return <PixelIcon name="arrow" rotate={180} size={10} className={className} /> }, ArrowLeft = px('arrow'), Check = px('check')
const Clock = px('clock'), Users = px('chat'), Zap = px('bolt'), MessageSquare = px('chat'), Ban = px('close'), Globe = px('map')

export const metadata: Metadata = {
  alternates: { canonical: '/terms' },
  title: 'Syarat & Ketentuan',
  description: 'Syarat dan Ketentuan penggunaan layanan EterShop. Pelajari hak dan kewajiban pengguna, kebijakan pembayaran, refund, dan privasi.',
}

const sections = [
  { id: 'ketentuan-umum',   label: 'Ketentuan Umum',       icon: FileText },
  { id: 'layanan',          label: 'Penggunaan Layanan',   icon: Globe },
  { id: 'pembayaran',       label: 'Pembayaran',           icon: CreditCard },
  { id: 'garansi-refund',   label: 'Garansi & Refund',     icon: RefreshCw },
  { id: 'larangan',         label: 'Larangan Pengguna',    icon: Ban },
  { id: 'privasi',          label: 'Kebijakan Privasi',    icon: Lock },
  { id: 'tanggung-jawab',   label: 'Batasan Tanggung Jawab', icon: Shield },
  { id: 'penyelesaian',     label: 'Penyelesaian Sengketa', icon: Scale },
  { id: 'perubahan',        label: 'Perubahan Ketentuan',  icon: AlertTriangle },
  { id: 'kontak',           label: 'Kontak & Dukungan',    icon: MessageSquare },
]

function SectionAnchor({ id }: { id: string }) {
  return <div id={id} className="scroll-mt-24" />
}

function SectionTitle({ icon: Icon, title }: { icon: React.ElementType; title: string; color?: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="px-slot grid h-10 w-10 shrink-0 place-items-center text-grass-d"><Icon /></span>
      <h2 className="font-pixel text-2xl text-ink">{title}</h2>
    </div>
  )
}

function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-3 text-base leading-relaxed text-ink-2">
      {children}
    </div>
  )
}

function Ul({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2 mt-3">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <Check className="mt-1 shrink-0 text-grass-d" />
          <span className="leading-relaxed text-ink-2">{item}</span>
        </li>
      ))}
    </ul>
  )
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`px-panel p-6 md:p-8 ${className}`}>
      {children}
    </section>
  )
}

export default function TermsPage() {
  const updatedAt = '15 April 2026'

  return (
    <div>

      {/* ── Hero Header ── */}
      <div className="relative">
        <div className="container mx-auto px-4 max-w-6xl py-12">
          <Link href="/topup" className="inline-flex items-center gap-2 text-ink-2 hover:text-ink text-sm mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Kembali ke Toko
          </Link>
          <div className="flex items-start gap-5">
            <div className="px-slot hidden h-16 w-16 shrink-0 place-items-center text-grass-d sm:grid">
              <Shield className="" />
            </div>
            <div>
              <h1 className="px-title px-title-shadow text-4xl sm:text-5xl">
                Syarat & Ketentuan
              </h1>
              <p className="text-ink-2 mt-2 text-sm max-w-xl">
                Harap baca dengan seksama sebelum menggunakan layanan EterShop. Dengan menggunakan layanan kami, Anda dianggap telah membaca dan menyetujui semua ketentuan berikut.
              </p>
              <div className="flex items-center gap-4 mt-4 text-sm text-ink-2">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Terakhir diperbarui: {updatedAt}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> Berlaku untuk semua pengguna EterShop
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 max-w-6xl py-10">
        <div className="flex flex-col lg:flex-row gap-8">

          {/* ── Sticky Sidebar Navigation ── */}
          <aside className="lg:w-64 xl:w-72 flex-shrink-0">
            <div className="lg:sticky lg:top-24">
              <div className="px-flat bg-panel p-4">
                <p className="font-pixel text-base text-ink mb-3 px-2">
                  Navigasi Cepat
                </p>
                <nav className="space-y-0.5">
                  {sections.map(({ id, label, icon: Icon }) => (
                    <a
                      key={id}
                      href={`#${id}`}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-ink-2 hover:text-ink hover:bg-panel-2 transition-all group"
                    >
                      <Icon className="w-3.5 h-3.5 flex-shrink-0 group-hover:text-grass-d transition-colors" />
                      {label}
                      <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                  ))}
                </nav>
                <div className="mt-4 pt-4 border-t border-ink/20">
                  <Link
                    href="/faq"
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-grass-d hover:bg-panel-2 transition-all font-bold"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Lihat FAQ
                    <ChevronRight className="w-3 h-3 ml-auto" />
                  </Link>
                </div>
              </div>

              {/* Quick contact */}
              <div className="mt-4 px-flat bg-gold-l p-4">
                <p className="text-sm font-bold text-ink mb-1">Ada pertanyaan?</p>
                <p className="text-sm text-ink-2 mb-3">Kami bantu lewat WhatsApp dan Discord.</p>
                <Link
                  href={ADMIN_WA_CATALOG}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-btn px-btn-sm w-full"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Admin
                </Link>
              </div>
            </div>
          </aside>

          {/* ── Main Content ── */}
          <div className="flex-1 space-y-8 min-w-0">

            {/* 1. KETENTUAN UMUM */}
            <Card>
              <SectionAnchor id="ketentuan-umum" />
              <SectionTitle icon={FileText} title="1. Ketentuan Umum" color="violet" />
              <Prose>
                <p>
                  EterShop (<strong className="text-ink">&ldquo;kami&rdquo;</strong> atau <strong className="text-ink">&ldquo;platform&rdquo;</strong>) adalah platform layanan top-up game, pulsa, token listrik, e-wallet, dan layanan digital lainnya yang beroperasi di wilayah Republik Indonesia.
                </p>
                <p>
                  Dengan mengakses dan menggunakan layanan EterShop, Anda (<strong className="text-ink">&ldquo;Pengguna&rdquo;</strong>) menyatakan bahwa:
                </p>
                <Ul items={[
                  'Anda telah berusia minimal 13 tahun atau memiliki izin dari orang tua/wali.',
                  'Data yang Anda berikan adalah benar, akurat, dan tidak menyesatkan.',
                  'Anda menggunakan layanan ini untuk kepentingan pribadi yang sah.',
                  'Anda memahami bahwa layanan digital bersifat final dan tidak dapat dikembalikan kecuali dalam kondisi tertentu.',
                  'Anda tunduk pada seluruh ketentuan yang berlaku dalam dokumen ini.',
                ]} />
                <p>
                  EterShop berhak memperbarui, mengubah, atau menghentikan layanan kapan saja tanpa pemberitahuan sebelumnya. Penggunaan berkelanjutan dianggap sebagai penerimaan atas setiap perubahan.
                </p>
              </Prose>
            </Card>

            {/* 2. PENGGUNAAN LAYANAN */}
            <Card>
              <SectionAnchor id="layanan" />
              <SectionTitle icon={Globe} title="2. Penggunaan Layanan" color="indigo" />
              <Prose>
                <p>
                  EterShop menyediakan layanan berikut secara otomatis 24 jam sehari, 7 hari seminggu:
                </p>
                <Ul items={[
                  'Top Up Diamond, Voucher, dan mata uang dalam game',
                  'Pembelian Pulsa & Kuota Data semua operator',
                  'Token Listrik PLN (Prabayar)',
                  'Top Up E-Wallet (GoPay, OVO, DANA, ShopeePay, dll.)',
                  'Layanan PPOB lainnya sesuai ketersediaan',
                ]} />
                <p>
                  Pengguna bertanggung jawab penuh atas kebenaran data yang dimasukkan (User ID, nomor HP, nomor meter PLN, dsb.). EterShop tidak bertanggung jawab atas kegagalan pengiriman yang disebabkan oleh kesalahan data Pengguna.
                </p>
                <p>
                  Waktu pemrosesan bersifat otomatis dan umumnya selesai dalam <strong className="text-ink">5 detik hingga maks. 5 menit</strong>. Jika lebih dari 5 menit, segera hubungi tim kami melalui WhatsApp atau email <strong className="text-ink">cs.etershop@proton.me</strong>.
                </p>
              </Prose>
            </Card>

            {/* 3. PEMBAYARAN */}
            <Card>
              <SectionAnchor id="pembayaran" />
              <SectionTitle icon={CreditCard} title="3. Pembayaran" color="violet" />

              {/* Highlight box */}
              <div className="px-flat bg-gold-l p-4 mb-5 flex items-start gap-3">
                <Zap className="w-4 h-4 text-grass-d flex-shrink-0 mt-0.5" />
                <p className="text-sm text-ink-2">
                  Semua transaksi diproses melalui gateway pembayaran resmi <strong className="text-ink">Midtrans</strong> (PT Midtrans, anak perusahaan Gojek). Data pembayaran Anda tidak pernah disimpan oleh EterShop.
                </p>
              </div>

              <Prose>
                <p><strong className="text-ink">Metode Pembayaran yang Tersedia:</strong></p>
                <Ul items={[
                  'QRIS: semua e-wallet dan mobile banking yang mendukung standar QRIS (GoPay, OVO, DANA, ShopeePay, BCA, BNI, Mandiri, dll.)',
                  'Transfer Bank (jika tersedia sesuai nominal transaksi)',
                ]} />
                <p><strong className="text-ink">Ketentuan Pembayaran:</strong></p>
                <Ul items={[
                  'Pesanan yang belum dibayar akan dibatalkan otomatis setelah 15 menit.',
                  'Bukti pembayaran tidak perlu dikirim, sistem kami menerima konfirmasi otomatis dari Midtrans.',
                  'Harga yang tertera sudah termasuk semua biaya layanan, kecuali dinyatakan lain.',
                  'EterShop berhak mengubah harga produk kapan saja tanpa pemberitahuan sebelumnya.',
                  'Transaksi yang sudah dibayar tidak dapat dibatalkan dari sisi Pengguna.',
                  'Screenshot atau kuitansi pembayaran tersedia di halaman riwayat transaksi.',
                ]} />
                <p className="text-sm text-ink-2 px-slot p-3 mt-2">
                  ⚠️ EterShop tidak pernah meminta pembayaran melalui transfer langsung ke rekening pribadi. Hati-hati terhadap penipuan yang mengatasnamakan EterShop.
                </p>
              </Prose>
            </Card>

            {/* 4. GARANSI & REFUND */}
            <Card>
              <SectionAnchor id="garansi-refund" />
              <SectionTitle icon={RefreshCw} title="4. Garansi & Refund" color="emerald" />

              <div className="grid sm:grid-cols-2 gap-3 mb-6">
                {[
                  { label: 'Refund Otomatis', desc: 'Jika produk gagal terkirim akibat kesalahan sistem kami, dana dikembalikan otomatis.', icon: RefreshCw, color: 'emerald' },
                  { label: 'Tanpa Refund', desc: 'Pembelian berhasil tidak dapat di-refund. Pastikan data tujuan benar sebelum bayar.', icon: AlertTriangle, color: 'amber' },
                ].map(({ label, desc, icon: Icon }) => (
                  <div key={label} className="px-slot p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className="text-grass-d" />
                      <span className="font-pixel text-base text-ink">{label}</span>
                    </div>
                    <p className="text-sm text-ink-2 leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>

              <Prose>
                <p><strong className="text-ink">Kondisi Refund Disetujui:</strong></p>
                <Ul items={[
                  'Produk tidak terkirim lebih dari 1×24 jam setelah pembayaran dikonfirmasi.',
                  'Terjadi double charge: dua kali pembayaran untuk satu pesanan yang sama.',
                  'Produk yang dikirim tidak sesuai dengan yang dipesan (beda nominal/jenis).',
                  'Terdapat kendala teknis dari pihak EterShop atau provider kami.',
                ]} />
                <p><strong className="text-ink">Kondisi Refund Ditolak:</strong></p>
                <Ul items={[
                  'Pengguna salah memasukkan User ID, nomor HP, atau data tujuan lainnya.',
                  'Produk berhasil terkirim namun Pengguna mengklaim tidak menerima.',
                  'Perubahan keputusan pembelian setelah transaksi berhasil.',
                  'Akun game yang dituju sedang diblokir atau tidak valid.',
                ]} />
                <p>
                  Proses refund dilakukan dalam <strong className="text-ink">1–3 hari kerja</strong> melalui metode pembayaran asal. Hubungi kami via WhatsApp atau Discord untuk mengajukan klaim refund dengan menyertakan bukti transaksi.
                </p>
              </Prose>
            </Card>

            {/* 5. LARANGAN */}
            <Card>
              <SectionAnchor id="larangan" />
              <SectionTitle icon={Ban} title="5. Larangan Pengguna" color="rose" />
              <Prose>
                <p>Pengguna dilarang keras untuk melakukan hal-hal berikut saat menggunakan layanan EterShop:</p>
                <Ul items={[
                  'Menggunakan layanan untuk kegiatan penipuan, pencucian uang, atau aktivitas ilegal lainnya.',
                  'Melakukan chargeback tidak sah kepada bank/e-wallet setelah menerima produk.',
                  'Mengeksploitasi bug, celah sistem, atau melakukan serangan siber terhadap platform.',
                  'Mendistribusikan ulang produk digital EterShop tanpa izin tertulis.',
                  'Menggunakan bot, skrip otomatis, atau program pihak ketiga untuk mengakses layanan.',
                  'Memberikan informasi palsu atau menyesatkan saat melakukan transaksi.',
                  'Melakukan pembelian menggunakan metode pembayaran yang dicuri atau tidak sah.',
                ]} />
                <p className="text-sm bg-redstone-l p-3 text-redstone mt-2">
                  Pelanggaran terhadap ketentuan ini dapat mengakibatkan pemblokiran akun, pembatalan transaksi tanpa refund, dan/atau pelaporan kepada pihak berwajib.
                </p>
              </Prose>
            </Card>

            {/* 6. PRIVASI */}
            <Card>
              <SectionAnchor id="privasi" />
              <SectionTitle icon={Lock} title="6. Kebijakan Privasi" color="indigo" />
              <Prose>
                <p>EterShop mengumpulkan data berikut untuk menjalankan layanan:</p>
                <Ul items={[
                  'User ID game, nomor HP, atau ID tujuan yang Anda masukkan saat transaksi.',
                  'Data pembayaran (diproses oleh Midtrans, EterShop tidak menyimpan data kartu/rekening).',
                  'Data teknis: alamat IP, browser, dan log transaksi untuk keamanan dan audit.',
                ]} />
                <p><strong className="text-ink">Kami berkomitmen:</strong></p>
                <Ul items={[
                  'Tidak menjual atau membagikan data Anda kepada pihak ketiga tanpa persetujuan.',
                  'Data disimpan di server yang terenkripsi dan aman.',
                  'Data transaksi disimpan selama 12 bulan untuk keperluan audit dan dispute resolution.',
                  'Anda berhak meminta penghapusan data dengan menghubungi tim kami.',
                ]} />
              </Prose>
            </Card>

            {/* 7. BATASAN TANGGUNG JAWAB */}
            <Card>
              <SectionAnchor id="tanggung-jawab" />
              <SectionTitle icon={Shield} title="7. Batasan Tanggung Jawab" color="amber" />
              <Prose>
                <p>
                  EterShop bertindak sebagai <strong className="text-ink">penyelenggara layanan</strong> distribusi produk digital. Dalam kapasitas ini, EterShop tidak bertanggung jawab atas:
                </p>
                <Ul items={[
                  'Gangguan layanan dari sisi publisher game (Garena, Moonton, Riot Games, dll.).',
                  'Keterlambatan yang disebabkan oleh maintenance server provider.',
                  'Kerugian tidak langsung akibat kesalahan pengisian data oleh Pengguna.',
                  'Kehilangan akun game akibat kebijakan internal publisher.',
                  'Perbedaan nilai tukar atau kebijakan harga dari publisher game.',
                  'Kegagalan koneksi internet dari sisi Pengguna saat transaksi.',
                ]} />
                <p>
                  Tanggung jawab maksimal EterShop dalam setiap kasus terbatas pada nilai transaksi yang dipersengketakan.
                </p>
              </Prose>
            </Card>

            {/* 8. PENYELESAIAN SENGKETA */}
            <Card>
              <SectionAnchor id="penyelesaian" />
              <SectionTitle icon={Scale} title="8. Penyelesaian Sengketa" color="violet" />
              <Prose>
                <p>
                  Apabila terjadi sengketa antara Pengguna dan EterShop, langkah-langkah berikut akan diambil secara bertahap:
                </p>
                <div className="space-y-3 mt-3">
                  {[
                    { step: '01', title: 'Negosiasi Langsung', desc: 'Pengguna menghubungi tim EterShop via WhatsApp atau Discord dengan menyertakan bukti transaksi dan deskripsi masalah.' },
                    { step: '02', title: 'Investigasi Internal', desc: 'Tim EterShop melakukan investigasi dalam 1–3 hari kerja dan memberikan respons tertulis.' },
                    { step: '03', title: 'Mediasi', desc: 'Jika tidak tercapai kesepakatan, kedua pihak dapat memilih mediator yang disepakati bersama.' },
                    { step: '04', title: 'Hukum Indonesia', desc: 'Sengketa yang tidak dapat diselesaikan melalui mediasi akan diselesaikan berdasarkan hukum yang berlaku di Republik Indonesia.' },
                  ].map(({ step, title, desc }) => (
                    <div key={step} className="flex gap-4 p-4 px-slot">
                      <div className="w-8 h-8 rounded-lg px-slot grid place-items-center flex items-center justify-center flex-shrink-0">
                        <span className="font-pixel text-base text-ink">{step}</span>
                      </div>
                      <div>
                        <p className="text-ink font-bold text-sm mb-1">{title}</p>
                        <p className="text-ink-2 text-sm leading-relaxed">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Prose>
            </Card>

            {/* 9. PERUBAHAN KETENTUAN */}
            <Card>
              <SectionAnchor id="perubahan" />
              <SectionTitle icon={AlertTriangle} title="9. Perubahan Ketentuan" color="amber" />
              <Prose>
                <p>
                  EterShop berhak mengubah Syarat & Ketentuan ini kapan saja. Perubahan signifikan akan diumumkan melalui:
                </p>
                <Ul items={[
                  'Banner pengumuman di halaman utama storefront.',
                  'Notifikasi di grup WhatsApp dan Discord komunitas EterShop.',
                  'Pembaruan tanggal "Terakhir diperbarui" di bagian atas dokumen ini.',
                ]} />
                <p>
                  Penggunaan layanan setelah perubahan diterbitkan dianggap sebagai persetujuan terhadap ketentuan yang diperbarui.
                </p>
              </Prose>
            </Card>

            {/* 10. KONTAK */}
            <Card>
              <SectionAnchor id="kontak" />
              <SectionTitle icon={MessageSquare} title="10. Kontak & Dukungan" color="indigo" />
              <Prose>
                <p>Untuk pertanyaan, klaim, atau masukan terkait ketentuan ini, hubungi kami melalui:</p>
              </Prose>
              <div className="grid sm:grid-cols-2 gap-3 mt-5">
                {[
                  { label: 'Email Support', sub: SUPPORT_EMAIL, href: `mailto:${SUPPORT_EMAIL}`, emoji: '📧' },
                  { label: 'WhatsApp Admin', sub: 'Respons 1–24 jam', href: ADMIN_WA_CATALOG, emoji: '💬' },
                  { label: 'Discord Server', sub: 'Support & komunitas', href: DISCORD_URL, emoji: '🎮' },
                  { label: 'Lacak Pesanan', sub: 'Cek status transaksi', href: '/lacak', emoji: '📦' },
                ].map(({ label, sub, href, emoji }) => (
                  <a
                    key={label}
                    href={href}
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="flex items-center gap-3 p-4 px-slot hover:bg-panel-2 transition-all group"
                  >
                    <span className="text-2xl" aria-hidden="true">{emoji}</span>
                    <div>
                      <p className="text-ink font-bold text-sm">{label}</p>
                      <p className="text-ink-2 text-sm">{sub}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-ink-2 group-hover:text-grass-d ml-auto transition-colors" />
                  </a>
                ))}
              </div>
            </Card>

            {/* Footer note */}
            <div className="text-center py-6 text-sm text-ink-2">
              Dokumen ini berlaku efektif sejak <strong className="text-ink-2">{updatedAt}</strong>. &copy; 2026 EterShop. Hak cipta dilindungi.
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
