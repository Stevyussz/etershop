import { MetadataRoute } from 'next'
import prisma from '@/lib/prisma'
import { SITE_URL } from '@/lib/site'
import { productPath } from '@/lib/productSlug'

export const revalidate = 3600

/** Sitemap: storefront pages, shop categories, every active product (by slug) and every top up game. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  let brands: string[] = []
  let products: { id: string; slug: string | null; title: string; updatedAt: Date; imageUrl: string | null }[] = []
  let categories: { slug: string }[] = []
  try {
    const [b, p, c] = await Promise.all([
      prisma.topupProduct.findMany({ where: { isActive: true }, select: { brand: true }, distinct: ['brand'] }),
      prisma.product.findMany({ where: { isActive: true }, select: { id: true, slug: true, title: true, updatedAt: true, imageUrl: true }, orderBy: { updatedAt: 'desc' } }),
      prisma.category.findMany({ select: { slug: true } }),
    ])
    brands = b.map((x) => x.brand)
    products = p
    categories = c
  } catch (error) {
    console.error('[Sitemap] Failed to fetch data:', error)
  }
  const abs = (u: string) => (/^https?:\/\//.test(u) ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`)

  return [
    { url: SITE_URL, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/shop`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${SITE_URL}/topup`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    ...products.map((p) => ({
      url: `${SITE_URL}${productPath(p)}`,
      lastModified: p.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
      ...(p.imageUrl ? { images: [abs(p.imageUrl)] } : {}),
    })),
    ...categories.map((c) => ({ url: `${SITE_URL}/shop?category=${encodeURIComponent(c.slug)}`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...brands.map((brand) => ({ url: `${SITE_URL}/topup/${brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, lastModified: now, changeFrequency: 'daily' as const, priority: 0.75 })),
    { url: `${SITE_URL}/lacak`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/bantuan`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/faq`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
  ]
}
