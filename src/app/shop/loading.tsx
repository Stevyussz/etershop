export default function ShopLoading() {
  return (
    <div className="container mx-auto px-4 pt-14" aria-busy="true" aria-label="Memuat produk">
      <div className="h-6 w-48 animate-pulse bg-slot" />
      <div className="mt-4 h-12 w-80 max-w-full animate-pulse bg-slot" />
      <div className="mt-10 flex gap-4 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="px-slot h-14 w-32 shrink-0" />
        ))}
      </div>
      <div className="mt-12 grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="px-flat">
            <div className="aspect-video animate-pulse bg-slot" />
            <div className="space-y-3 border-t-[3px] border-ink p-4">
              <div className="h-4 w-24 animate-pulse bg-slot" />
              <div className="h-6 w-3/4 animate-pulse bg-slot" />
              <div className="h-11 w-full animate-pulse bg-slot" />
            </div>
          </div>
        ))}
      </div>
      <p className="sr-only">Sedang memuat...</p>
    </div>
  )
}
