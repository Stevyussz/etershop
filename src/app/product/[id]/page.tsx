import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'
import { AddToCartButton } from '@/components/product/AddToCartButton'
import { ShareButton } from '@/components/product/ShareButton'
import { WishlistButton } from '@/components/product/WishlistButton'
import { ProductCard } from '@/components/product/ProductCard'
import { PixelIcon } from '@/components/pixel/PixelIcon'
import { Sprite, spriteForCategory } from '@/components/pixel/PixelArt'
import { PixelCover } from '@/components/pixel/PixelCover'
import { formatRupiah } from '@/lib/utils'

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
        take: 3,
      });
    }
  } catch {
    // DB unavailable
  }

  if (!product || !product.isActive) notFound();

  const discount = product.originalPrice && product.originalPrice > product.price
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0

  const isOutOfStock = product.stock === 0
  const isLowStock = product.stock > 0 && product.stock <= 5

  const sprite = spriteForCategory(`${product.category.name} ${product.title}`)

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.title,
            description: product.description,
            image: product.imageUrl || 'https://etershop.vercel.app/logo.jpg',
            sku: product.id,
            offers: {
              '@type': 'Offer',
              price: product.price,
              priceCurrency: 'IDR',
              availability: product.stock === 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
              url: `https://etershop.vercel.app/product/${product.id}`
            },
            brand: { '@type': 'Brand', name: 'EterShop' }
          })
        }}
      />

      <div className="container mx-auto px-4 pt-10">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-ink-2">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" className="hover:text-ink hover:underline underline-offset-4">Beranda</Link></li>
            <li aria-hidden="true"><PixelIcon name="arrow" rotate={180} size={8} /></li>
            <li><Link href="/shop" className="hover:text-ink hover:underline underline-offset-4">Toko Minecraft</Link></li>
            <li aria-hidden="true"><PixelIcon name="arrow" rotate={180} size={8} /></li>
            <li><Link href={`/shop?category=${product.category.slug}`} className="hover:text-ink hover:underline underline-offset-4">{product.category.name}</Link></li>
            <li aria-hidden="true"><PixelIcon name="arrow" rotate={180} size={8} /></li>
            <li aria-current="page" className="line-clamp-1 font-semibold text-ink">{product.title}</li>
          </ol>
        </nav>

        <div className="grid gap-12 lg:grid-cols-2">
          {/* Item frame */}
          <div>
            <div className="px-panel bg-[#8A5A2B] p-4" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #8A5A2B 0 22px, #7A4E24 22px 24px)' }}>
              <div className="px-slot relative aspect-[4/3] w-full overflow-hidden">
                {product.imageUrl ? (
                  <Image src={product.imageUrl} alt={product.title} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" priority />
                ) : (
                  <PixelCover kind={sprite} ratio="4/3" className="h-full w-full" label={`Ilustrasi ${product.category.name}`} />
                )}
                <div className="absolute left-3 top-3 flex flex-col items-start gap-2">
                  {product.isFeatured && <span className="px-chip bg-gold"><PixelIcon name="crown" size={12} /> Unggulan</span>}
                  {discount > 0 && <span className="px-chip bg-redstone font-sans font-bold text-white">Hemat {discount}%</span>}
                </div>
              </div>
            </div>
            <Link href="/shop" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm text-ink-2 hover:text-ink hover:underline underline-offset-4">
              <PixelIcon name="arrow" size={12} /> Kembali ke Toko Minecraft
            </Link>
          </div>

          {/* Item tooltip */}
          <div className="flex flex-col">
            <p className="flex items-center gap-2 font-pixel text-base text-grass-d">
              <Sprite name={sprite} size={20} /> {product.category.name}
            </p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{product.title}</h1>

            <div className="mt-6 flex flex-wrap items-end gap-3">
              <p className="font-sans font-extrabold text-5xl leading-none text-ink tabular">{formatRupiah(product.price)}</p>
              {discount > 0 && (
                <p className="pb-1 text-base text-ink-2 line-through tabular">{formatRupiah(product.originalPrice!)}</p>
              )}
            </div>

            {isLowStock && (
              <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-redstone">
                <PixelIcon name="warning" size={14} /> Tinggal {product.stock} slot lagi.
              </p>
            )}
            {isOutOfStock && (
              <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-ink-2">
                <PixelIcon name="info" size={14} /> Stok habis. Tanya admin untuk pre-order.
              </p>
            )}

            <div className="px-flat mt-6 bg-panel p-5">
              <h2 className="mb-2 font-pixel text-lg">Deskripsi</h2>
              <p className="whitespace-pre-line text-base leading-relaxed text-ink-2">{product.description}</p>
            </div>

            <dl className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="px-slot p-3">
                <dt className="text-xs text-ink-2">Cara pesan</dt>
                <dd className="mt-1 font-pixel text-base">WhatsApp admin</dd>
              </div>
              <div className="px-slot p-3">
                <dt className="text-xs text-ink-2">Garansi</dt>
                <dd className="mt-1 font-pixel text-base"><Link href="/terms#garansi-refund" className="underline underline-offset-4">S&K berlaku</Link></dd>
              </div>
              <div className="px-slot p-3">
                <dt className="text-xs text-ink-2">Bantuan</dt>
                <dd className="mt-1 font-pixel text-base">WA & Discord</dd>
              </div>
            </dl>

            <div className="mt-8 space-y-4">
              <AddToCartButton product={{ id: product.id, title: product.title, price: product.price, imageUrl: product.imageUrl }} disabled={isOutOfStock} />
              <div className="flex flex-wrap gap-4">
                <WishlistButton productId={product.id} />
                <ShareButton title={product.title} id={product.id} />
              </div>
              <p className="text-sm text-ink-2">
                Pembayaran diatur bersama admin lewat WhatsApp setelah kamu checkout dari keranjang.
              </p>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-20" aria-labelledby="related-title">
            <h2 id="related-title" className="px-title mb-8 text-3xl">Item serupa</h2>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p: any) => (
                <ProductCard key={p.id} product={{ ...p, stock: p.stock ?? -1 }} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
