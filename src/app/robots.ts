import { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

/** Crawl rules: storefront open; admin, API, checkout, order and preview pages closed. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin', '/checkout', '/pesanan/', '/mockup-covers', '/topup/success', '/topup/error', '/topup/*/checkout', '/wishlist', '/cart'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
