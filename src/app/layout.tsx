import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Pixelify_Sans } from 'next/font/google'
import './globals.css'
import ConditionalLayout from '@/components/layout/ConditionalLayout'
import prisma from '@/lib/prisma'

const font = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
})

const pixel = Pixelify_Sans({
  subsets: ['latin'],
  variable: '--font-pixelify',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://etershop.vercel.app'),
  title: {
    default: 'EterShop | Teraman, Termurah Se-Isekai',
    template: '%s | EterShop'
  },
  description: 'EterShop adalah platform digital terpercaya: Diamond FF, ML, Voucher Game, dan PPOB Instan. Proses otomatis 24 jam, aman, dan bergaransi.',
  keywords: [
    'etershop', 'topup game termurah', 'topup game isekai', 'diamond ff termurah', 
    'diamond ml termurah', 'token pln murah', 'pulsa murah 24 jam', 'topup game instan'
  ],
  authors: [{ name: 'EterShop Team' }],
  creator: 'EterShop',
  publisher: 'EterShop',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    title: 'EterShop | Teraman, Termurah Se-Isekai',
    description: 'Topup Game & PPOB Tercepat dengan harga paling miring. Proses otomatis 24 jam, cepat dan terpercaya.',
    url: 'https://etershop.vercel.app',
    siteName: 'EterShop',
    images: [{ url: '/logo.jpg', width: 1200, height: 630, alt: 'EterShop Branding' }],
    locale: 'id_ID',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EterShop | Teraman, Termurah Se-Isekai',
    description: 'Beli Diamond/Voucher Game termurah dan tercepat hanya di EterShop.',
    images: ['/logo.jpg'],
  },
  icons: {
    icon: '/logo.jpg',
    shortcut: '/logo.jpg',
    apple: '/logo.jpg',
  },
  manifest: '/manifest.json',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://etershop.vercel.app',
  },
  category: 'technology',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Graceful fallback: if DATABASE_URL is not set (e.g. during Vercel build prerender),
  // return null settings so the layout still renders without crashing.
  let settings = null;
  try {
    settings = await prisma.siteSettings.findUnique({
      where: { id: 'main' }
    });
  } catch {
    // DB unavailable during static prerender — safe to ignore, defaults will be used
  }

  return (
    <html lang="id" className={`${font.variable} ${pixel.variable}`}>
      <body className="font-sans bg-cream text-ink min-h-screen flex flex-col antialiased">
         <ConditionalLayout settings={settings}>
            {children}
         </ConditionalLayout>
      </body>
    </html>
  )
}
