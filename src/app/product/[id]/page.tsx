import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { reviewsForProduct, ratingsFor } from '@/lib/reviews'
import { findProductByParam } from '@/lib/productLookup'
import { getCrossSellProducts } from '@/lib/recommendations'
import { productPath } from '@/lib/productSlug'
import { eterhostProductUrl } from '@/lib/site'
import { priceRange } from '@/lib/product'
import { formatRupiah } from '@/lib/utils'
import { ProductView } from '@/components/product/ProductView'
import type { CardProduct } from '@/components/product/ProductCard'

export const revalidate = 60

/** Plain-text summary for meta description (no markdown, no line breaks, ~155 chars). */
function summary(text: string, max = 155) {
  const t = text.replace(/[*_#>`~\[\]]/g, '').replace(/\s+/g, ' ').trim()
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t
}

/** "Skin Custom Epic - Skin Minecraft": adds the category and "Minecraft" only when they are not already there. */
function seoTitle(title: string, category: string) {
  const has = (a: string, b: string) => a.toLowerCase().includes(b.toLowerCase())
  let t = title
  if (!has(t, category) && !has(category, t)) t += ` - ${category}`
  if (!has(t, 'minecraft')) t += ' Minecraft'
  return t
}

export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await props.params
  let found = null
  try { found = await findProductByParam(id) } catch { /* DB unavailable */ }
  if (!found || !found.product.isActive) return { title: 'Produk Tidak Ditemukan', robots: { index: false } }
  const p = found.product
  const range = priceRange(p)
  const price = `${range.hasVariants && range.max > range.min ? 'mulai ' : ''}${formatRupiah(range.min)}`
  const description = summary(`${p.title} di EterShop ${price}. ${p.description}`)
  const path = productPath(p)
  return {
    title: seoTitle(p.title, p.category.name),
    description,
    alternates: { canonical: path },
    openGraph: { title: `${p.title} | EterShop`, description, url: path, type: 'website' },
    twitter: { card: 'summary_large_image', title: `${p.title} | EterShop`, description },
  }
}

export default async function ProductPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params
  let found: Awaited<ReturnType<typeof findProductByParam>> = null
  let related: CardProduct[] = []
  let complementary: CardProduct[] = []
  let reviewData: Awaited<ReturnType<typeof reviewsForProduct>> | null = null

  try {
    found = await findProductByParam(id)
  } catch {
    // DB unavailable
  }
  if (!found || !found.product.isActive) notFound()
  const product = found.product
  // Hosting products redirect straight to the live EterHost storefront
  const externalHost = eterhostProductUrl(product)
  if (externalHost) redirect(externalHost)
  // Old /product/<id> links (shared on WA, indexed by Google) move permanently to the readable URL
  if (found.legacy || decodeURIComponent(id) !== productPath(product).slice('/product/'.length)) permanentRedirect(productPath(product))

  try {
    related = await prisma.product.findMany({
      where: { categoryId: product.categoryId, NOT: { id: product.id }, isActive: true },
      include: { category: true },
      orderBy: [{ isFeatured: 'desc' }, { soldCount: 'desc' }],
      take: 4,
    })
    const [rv, ratings, comp] = await Promise.all([
      reviewsForProduct(product.id).catch(() => null),
      ratingsFor(related.map((r) => r.id)),
      getCrossSellProducts({
        excludeIds: [product.id, ...related.map((r) => r.id)],
        excludeCategoryIds: [product.categoryId],
        take: 4,
      }),
    ])
    reviewData = rv
    complementary = comp
    related = related.map((r) => ({ ...r, rating: ratings[r.id] }))
  } catch {
    // DB unavailable
  }

  return <ProductView product={{ ...product, images: product.images ?? [] }} related={related} complementary={complementary} reviews={reviewData?.reviews ?? []} summary={reviewData?.summary} />
}
