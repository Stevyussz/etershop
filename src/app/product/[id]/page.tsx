import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'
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
    }
  } catch {
    // DB unavailable
  }

  if (!product || !product.isActive) notFound();

  return <ProductView product={{ ...product, images: product.images ?? [] }} related={related} />
}
