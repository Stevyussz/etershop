import type { Metadata } from 'next'
import FAQClient from './FAQClient'
import { FAQ_CATEGORIES } from '@/lib/faqData'

export const metadata: Metadata = {
  alternates: { canonical: '/faq' },
  title: 'FAQ: Pertanyaan yang Sering Ditanya',
  description: 'Temukan jawaban untuk pertanyaan seputar top-up game, pembayaran QRIS, refund, keamanan transaksi, dan layanan PPOB di EterShop.',
  keywords: ['faq etershop', 'cara top up diamond ml', 'cara bayar qris', 'refund etershop', 'keamanan topup game'],
}

export default function FAQPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_CATEGORIES.flatMap((cat) =>
      cat.faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      }))
    ),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <FAQClient />
    </>
  )
}
