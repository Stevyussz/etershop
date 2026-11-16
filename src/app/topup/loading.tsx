/** Skeleton for the Top Up catalog while brands load. */
export default function TopupLoading() {
  return (
    <div className="container mx-auto px-4 pt-14" aria-busy="true" aria-label="Memuat katalog top up">
      <div className="h-5 w-40 animate-pulse bg-slot" />
      <div className="mt-4 h-12 w-72 max-w-full animate-pulse bg-slot" />
      <div className="mt-10 flex gap-3 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="px-slot h-12 w-28 shrink-0" />)}
      </div>
      {Array.from({ length: 2 }).map((_, row) => (
        <div key={row} className="mt-12">
          <div className="mb-5 h-7 w-40 animate-pulse bg-slot" />
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="px-flat p-1.5"><div className="aspect-[3/4] animate-pulse bg-slot" /><div className="mt-2 h-4 w-3/4 animate-pulse bg-slot" /></div>
            ))}
          </div>
        </div>
      ))}
      <p className="sr-only">Sedang memuat...</p>
    </div>
  )
}
