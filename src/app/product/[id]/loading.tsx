export default function ProductLoading() {
  return (
    <div className="container mx-auto px-4 pt-10" aria-busy="true" aria-label="Memuat produk">
      <div className="mb-8 h-4 w-64 animate-pulse bg-slot" />
      <div className="grid gap-12 lg:grid-cols-2">
        <div className="px-flat p-4"><div className="aspect-[4/3] animate-pulse bg-slot" /></div>
        <div className="space-y-4">
          <div className="h-5 w-32 animate-pulse bg-slot" />
          <div className="h-12 w-3/4 animate-pulse bg-slot" />
          <div className="h-12 w-48 animate-pulse bg-slot" />
          <div className="h-32 w-full animate-pulse bg-slot" />
          <div className="h-12 w-full animate-pulse bg-slot" />
        </div>
      </div>
      <p className="sr-only">Sedang memuat...</p>
    </div>
  )
}
