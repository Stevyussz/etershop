import type { Metadata } from 'next'
import FAQClient from './FAQClient'

export const metadata: Metadata = {
  alternates: { canonical: '/faq' },
  title: 'FAQ: Pertanyaan yang Sering Ditanya',
  description: 'Temukan jawaban untuk pertanyaan seputar top-up game, pembayaran QRIS, refund, keamanan transaksi, dan layanan PPOB di EterShop.',
  keywords: ['faq etershop', 'cara top up diamond ml', 'cara bayar qris', 'refund etershop', 'keamanan topup game'],
}

export default function FAQPage() {
  return <FAQClient />
}
