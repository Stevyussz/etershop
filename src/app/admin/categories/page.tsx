/**
 * @file src/app/admin/categories/page.tsx
 * @description Admin Categories Management Page.
 *
 * Allows the admin to create and delete product categories.
 * Categories group general (non-topup) products in the storefront.
 *
 * NOTE: Topup game products are NOT grouped by categories — they use
 * the "brand" field from Digiflazz directly. Categories here apply
 * to physical/digital products in the general shop section.
 */

import prisma from "@/lib/prisma";
import { createCategory, deleteCategory } from "../actions";
import { Tags, Plus, Trash2, FolderOpen, Hash } from "lucide-react";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  let categories: any[] = [];
  try {
    categories = await prisma.category.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { products: true } } },
    });
  } catch {
    // DB unavailable
  }

  return (
    <div>
      {/* ── Page Header ── */}
      <div className="flex items-center gap-4 mb-8">
        <div className="h-12 w-12 rounded-2xl bg-gold-l border border-gold-d flex items-center justify-center">
          <Tags className="h-6 w-6 text-gold-d" />
        </div>
        <div>
          <h1 className="px-title px-title-shadow text-3xl md:text-4xl text-ink">Manajemen Kategori</h1>
          <p className="text-ink-2 text-sm">
            Kelola kategori untuk mengelompokkan produk di halaman Shop.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ── Add Category Form ── */}
        <div className="lg:col-span-1">
          <div className="bg-panel px-flat rounded-3xl p-6 sticky top-6">
            <div className="flex items-center gap-2 mb-5">
              <Plus className="h-5 w-5 text-grass-d" />
              <h2 className="text-base font-bold text-ink">Tambah Kategori</h2>
            </div>

            <form action={createCategory} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="name" className="text-xs font-bold text-ink-2 uppercase tracking-wider">
                  Nama Kategori
                </label>
                <input
                  id="name"
                  name="name"
                  required
                  placeholder="Cth: Server Hosting"
                  className="w-full bg-white border border-ink/20 text-ink px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-grass-d focus:ring-1 focus:ring-gold/50 transition-all placeholder:text-ink-3"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="slug" className="text-xs font-bold text-ink-2 uppercase tracking-wider">
                  Slug (URL)
                </label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-2" />
                  <input
                    id="slug"
                    name="slug"
                    required
                    placeholder="server-hosting"
                    className="w-full bg-white border border-ink/20 text-ink pl-9 pr-4 py-3 rounded-xl text-sm focus:outline-none focus:border-grass-d focus:ring-1 focus:ring-gold/50 transition-all font-mono placeholder:text-ink-3 placeholder:font-sans"
                  />
                </div>
                <p className="text-xs text-ink-2">Huruf kecil, angka, dan tanda hubung saja.</p>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl font-bold text-sm text-white bg-grass-d hover:bg-grass hover:-translate-y-0.5 transition-all active:scale-95"
              >
                + Simpan Kategori
              </button>
            </form>
          </div>
        </div>

        {/* ── Categories List ── */}
        <div className="lg:col-span-2">
          <div className="bg-panel px-flat rounded-3xl overflow-hidden ">
            {/* Header */}
            <div className="flex items-center gap-3 px-6 py-4 border-b border-ink/20">
              <FolderOpen className="h-5 w-5 text-ink-2" />
              <h2 className="font-bold text-ink">Daftar Kategori</h2>
              <span className="ml-auto text-xs font-bold text-ink-2 bg-panel-2 px-2.5 py-1 rounded-full border border-ink/20">
                {categories.length} kategori
              </span>
            </div>

            {/* List */}
            {categories.length === 0 ? (
              <div className="py-16 text-center">
                <Tags className="h-10 w-10 mx-auto mb-3 text-ink-2" />
                <p className="font-bold text-ink">Belum ada kategori</p>
                <p className="text-ink-2 text-sm mt-1">Tambah kategori pertama menggunakan form di sebelah kiri.</p>
              </div>
            ) : (
              <div className="divide-y divide-ink/15">
                {categories.map((cat: any) => (
                  <div
                    key={cat.id}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-slot transition-colors group"
                  >
                    {/* Icon */}
                    <div className="w-9 h-9 rounded-xl bg-gold-l flex items-center justify-center shrink-0">
                      <Tags className="h-4 w-4 text-gold-d" />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-ink font-bold text-sm leading-tight">{cat.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="text-[10px] text-ink-2 bg-[#2E2216]/30 border border-ink/20 px-2 py-0.5 rounded-md font-mono">
                          /{cat.slug}
                        </code>
                        <span className="text-xs text-grass-d font-semibold">
                          {cat._count.products} produk
                        </span>
                      </div>
                    </div>

                    {/* Date */}
                    <span className="text-xs text-ink-2 hidden sm:block shrink-0">
                      {formatDate(cat.createdAt)}
                    </span>

                    {/* Delete — server action form */}
                    <form
                      action={async () => {
                        "use server";
                        await deleteCategory(cat.id);
                      }}
                    >
                      <button
                        type="submit"
                        title={cat._count.products > 0 ? "Tidak bisa hapus: masih ada produk" : "Hapus Kategori"}
                        disabled={cat._count.products > 0}
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-ink-2 hover:text-redstone hover:bg-redstone-l disabled:opacity-30 disabled:cursor-not-allowed transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Info Note */}
          <p className="text-xs text-ink-2 mt-4 px-2">
            Kategori dengan produk aktif tidak dapat dihapus. Pindahkan atau hapus produknya terlebih dahulu.
          </p>
        </div>
      </div>
    </div>
  );
}
