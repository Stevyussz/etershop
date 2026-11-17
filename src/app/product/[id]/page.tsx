import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'
import { reviewsForProduct, ratingsFor } from '@/lib/reviews'
import { ProductView } from '@/components/product/ProductView'

export const revalidate = 60

export async function generateMetadata(props: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const params = await props.params;
  let product = null;
  try {
    product = await prisma.product.findUnique({
      where: { id: params.id },
      include: { category: true }
    });
  } catch {
    // DB unavailable
  }

  if (!product) return { title: 'Produk Tidak Ditemukan' }

  return {
    title: product.title,
    description: product.description.substring(0, 160),
    openGraph: {
      title: `${product.title} | EterShop`,
      description: product.description.substring(0, 160),
      images: product.imageUrl ? [product.imageUrl] : ['/logo.jpg'],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: product.title,
      description: product.description.substring(0, 160),
      images: product.imageUrl ? [product.imageUrl] : ['/logo.jpg'],
    }
  }
}

export default async function ProductPage(props: {
  params: Promise<{ id: string }>
}) {
  const params = await props.params;
  let product = null;
  let related: any[] = [];
  let reviewData: Awaited<ReturnType<typeof reviewsForProduct>> | null = null;

  try {
    product = await prisma.product.findUnique({
      where: { id: params.id },
      include: { category: true }
    });

    if (product && product.isActive) {
      related = await prisma.product.findMany({
        where: { categoryId: product.categoryId, NOT: { id: product.id }, isActive: true },
        include: { category: true },
        orderBy: [{ isFeatured: 'desc' }, { soldCount: 'desc' }],
        take: 4,
      });
      const [rv, ratings] = await Promise.all([reviewsForProduct(product.id).catch(() => null), ratingsFor(related.map((r) => r.id))]);
      reviewData = rv;
      related = related.map((r) => ({ ...r, rating: ratings[r.id] }));
    }
  } catch {
    // DB unavailable
  }

  if (!product || !product.isActive) notFound();

  return <ProductView product={{ ...product, images: product.images ?? [] }} related={related} reviews={reviewData?.reviews ?? []} summary={reviewData?.summary} />
}
