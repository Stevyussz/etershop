/** Readable product URLs: /product/minecraft-skin-design instead of /product/6afb0633d71d939441aeaadb. */
export function slugify(text: string) {
  return text
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "") || "produk";
}

export const isObjectId = (s: string) => /^[a-f0-9]{24}$/.test(s);

export function productPath(p: { id: string; slug?: string | null; title: string }) {
  return `/product/${p.slug || slugify(p.title)}`;
}
