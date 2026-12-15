import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Bricolage_Grotesque, Pixelify_Sans } from 'next/font/google'
import './globals.css'
import ConditionalLayout from '@/components/layout/ConditionalLayout'
import prisma from '@/lib/prisma'
import { SITE_URL, SITE_NAME, SITE_ALT_NAMES, ADMIN_WA_CHAT, DISCORD_URL, ETERHOST_URL } from '@/lib/site'

const font = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
})

const display = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

const pixel = Pixelify_Sans({
  subsets: ['latin'],
  variable: '--font-pixelify',
  weight: ['500', '600', '700'],
  display: 'swap',
})

const DESC = 'EterShop, toko produk & jasa Minecraft terlengkap di Indonesia (530+ order sukses & bergaransi). Pesan Skin Custom 3D, Addon Bedrock, Minecraft Realms, Hosting EterHost, Website, Desain Logo & Intro 3D. Bayar QRIS & bisa DP 50%.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: 'EterShop - Toko Minecraft #1 Indonesia | Skin, Addon, Realms & Hosting',
    template: '%s | EterShop',
  },
  description: DESC,
  keywords: [
    'etershop', 'eter shop', 'toko minecraft indonesia', 'toko minecraft nomor 1 indonesia', 'toko minecraft terpercaya',
    'jasa skin minecraft custom', 'jasa skin minecraft 3d', 'jasa bikin addon minecraft', 'jasa addon minecraft bedrock',
    'beli minecraft realms murah', 'hosting minecraft murah indonesia', 'eterhost',
    'jasa website server minecraft', 'desain logo server minecraft', 'jasa intro 3d minecraft',
    'top up game murah', 'diamond ml murah', 'diamond ff murah', 'top up qris',
  ],
  authors: [{ name: 'EterShop', url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: {
    title: 'EterShop - Toko Minecraft #1 Indonesia | Skin, Addon, Realms & Hosting',
    description: DESC,
    url: SITE_URL,
    siteName: SITE_NAME,
    images: [{ url: '/banners/slide-1-store.webp', width: 1600, height: 740, alt: 'EterShop - Toko Produk & Jasa Minecraft Indonesia Terlengkap' }],
    locale: 'id_ID',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EterShop - Toko Minecraft #1 Indonesia | Skin, Addon, Realms & Hosting',
    description: DESC,
    images: ['/banners/slide-1-store.webp'],
  },
  // Favicon, icon.png and apple-icon.png live in src/app (file convention, EterShop logo)
  manifest: '/manifest.json',
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  // No site-wide canonical here: each page declares its own (a layout canonical would mark every page as a copy of the home page)
  category: 'shopping',
}

/** Organization + WebSite structured data: tells Google the brand name, logo and site search. */
const SITE_JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['Organization', 'OnlineStore'],
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: SITE_ALT_NAMES,
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.jpg`, width: 1024, height: 1024 },
      description: DESC,
      sameAs: ['https://www.instagram.com/etershop.eu', DISCORD_URL, ETERHOST_URL],
      areaServed: { '@type': 'Country', name: 'Indonesia' },
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', url: ADMIN_WA_CHAT, availableLanguage: ['Indonesian'] },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: SITE_ALT_NAMES,
      url: SITE_URL,
      inLanguage: 'id-ID',
      publisher: { '@id': `${SITE_URL}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
  ],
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
    <html lang="id" className={`${font.variable} ${display.variable} ${pixel.variable}`}>
      <body className="font-sans bg-cream text-ink min-h-screen flex flex-col antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSONLD) }} />
         <ConditionalLayout settings={settings}>
            {children}
         </ConditionalLayout>
      </body>
    </html>
  )
}
