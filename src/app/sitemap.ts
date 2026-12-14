import { MetadataRoute } from 'next'
import prisma from '@/lib/prisma'
import { SITE_URL, eterhostProductUrl } from '@/lib/site'
import { productPath } from '@/lib/productSlug'
import { isSafeImageUrl } from '@/lib/product'

export const revalidate = 3600

const isEphemeralDiscordUrl = (u: string) => /^https?:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\//i.test(u)
const xmlEscapeUrl = (u: string) => u.replace(/&/g, '&amp;')

/** Sitemap: storefront pages, shop categories, non-redirecting active products (by slug) and top-up brands. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  let brands: string[] = []
  let products: { id: string; slug: string | null; title: string; updatedAt: Date; imageUrl: string | null; category: { slug: string } }[] = []
  let categories: { slug: string }[] = []
  try {
    const [b, p, c] = await Promise.all([
      prisma.topupProduct.findMany({ where: { isActive: true }, select: { brand: true }, distinct: ['brand'] }),
      prisma.product.findMany({
        where: { isActive: true },
        select: { id: true, slug: true, title: true, updatedAt: true, imageUrl: true, category: { select: { slug: true } } },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.category.findMany({ select: { slug: true } }),
    ])
    brands = b.map((x) => x.brand)
    // Exclude hosting products that 307-redirect externally to eterhost.my.id
    products = p.filter((item) => !eterhostProductUrl(item))
    categories = c
  } catch (error) {
    console.error('[Sitemap] Failed to fetch data:', error)
  }

  const absSafeImage = (u: string | null): string | null => {
    if (!u || !isSafeImageUrl(u) || isEphemeralDiscordUrl(u)) return null
    const full = /^https?:\/\//.test(u) ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`
    return xmlEscapeUrl(full)
  }

  return [
    { url: SITE_URL, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/shop`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${SITE_URL}/topup`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    ...products.map((p) => {
      const img = absSafeImage(p.imageUrl)
      return {
        url: `${SITE_URL}${productPath(p)}`,
        lastModified: p.updatedAt,
        changeFrequency: 'weekly' as const,
        priority: 0.85,
        ...(img ? { images: [img] } : {}),
      }
    }),
    ...categories.map((c) => ({
      url: `${SITE_URL}/shop?category=${encodeURIComponent(c.slug)}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...brands.map((brand) => ({
      url: `${SITE_URL}/topup/${brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: 0.75,
    })),
    { url: `${SITE_URL}/lacak`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/bantuan`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/faq`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
  ]
}
