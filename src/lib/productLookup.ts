/** Server-side product lookup by URL segment (slug, or a legacy ObjectId). */
import prisma from "@/lib/prisma";
import { slugify, isObjectId } from "@/lib/productSlug";

export async function findProductByParam(param: string) {
  const key = decodeURIComponent(param).toLowerCase();
  if (isObjectId(key)) {
    const p = await prisma.product.findUnique({ where: { id: key }, include: { category: true } });
    return p ? { product: p, legacy: true } : null;
  }
  const bySlug = await prisma.product.findFirst({ where: { slug: key }, include: { category: true } });
  if (bySlug) return { product: bySlug, legacy: false };
  // Products saved before slugs existed: match on the title-derived slug
  const all = await prisma.product.findMany({ select: { id: true, title: true, slug: true } });
  const hit = all.find((p) => !p.slug && slugify(p.title) === key);
  if (!hit) return null;
  const p = await prisma.product.findUnique({ where: { id: hit.id }, include: { category: true } });
  return p ? { product: p, legacy: false } : null;
}

/** Unique slug for a product title (appends -2, -3, ... on collision). */
export async function uniqueSlug(title: string, exceptId?: string) {
  const base = slugify(title);
  const taken = new Set(
    (await prisma.product.findMany({ select: { id: true, title: true, slug: true } }))
      .filter((p) => p.id !== exceptId)
      .map((p) => p.slug || slugify(p.title))
  );
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

/** Gives every slug-less product a stored slug (run from the admin product page). */
export async function backfillProductSlugs() {
  const missing = await prisma.product.findMany({ where: { OR: [{ slug: null }, { slug: { isSet: false } }] }, select: { id: true, title: true } });
  for (const p of missing) await prisma.product.update({ where: { id: p.id }, data: { slug: await uniqueSlug(p.title, p.id) } });
  return missing.length;
}
