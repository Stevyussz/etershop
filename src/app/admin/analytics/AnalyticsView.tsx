import Link from "next/link";
import type { Stats } from "@/lib/analytics";
import { SOURCE_LABEL } from "@/lib/analyticsShared";
import { formatRupiah } from "@/lib/utils";
import { DailyChart } from "./DailyChart";


export const RANGES = [7, 30, 90];
const STEPS: { type: string; label: string }[] = [
  { type: "pageview", label: "Berkunjung" },
  { type: "product_view", label: "Lihat produk" },
  { type: "cart", label: "Keranjang / Beli sekarang" },
  { type: "checkout_start", label: "Buka checkout" },
  { type: "order_created", label: "Pesanan dibuat" },
];
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1).replace(".", ",")}%` : "-");

function Bars({ rows, total }: { rows: { label: string; n: number; sub?: string }[]; total: number }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between gap-3 text-sm"><span className="truncate font-semibold">{r.label}</span><span className="shrink-0 tabular text-ink-2">{r.n} · {pct(r.n, total)}{r.sub ? ` · ${r.sub}` : ""}</span></div>
          <div className="mt-1 h-2.5 bg-slot"><div className="h-full rounded-r-[4px] bg-grass" style={{ width: `${(r.n / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export function AnalyticsView({ s, days, base = "/admin/analytics" }: { s: Stats | null; days: number; base?: string }) {
  const funnelN = (t: string) => t === "cart"
    ? Math.max(s?.funnel.find((f) => f.type === "add_to_cart")?.n ?? 0, s?.funnel.find((f) => f.type === "buy_now")?.n ?? 0)
    : s?.funnel.find((f) => f.type === t)?.n ?? 0;
  const orders = funnelN("order_created");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="px-title px-title-shadow text-3xl md:text-4xl">Analitik</h1>
          <p className="mt-1 max-w-2xl text-ink-2">Data dari situs sendiri, tanpa cookie pihak ketiga dan tanpa menyimpan IP. Pengunjung dihitung per sesi browser; pengunjung yang mengaktifkan Do Not Track tidak tercatat.</p>
        </div>
        <nav aria-label="Rentang waktu" className="flex gap-2">
          {RANGES.map((r) => <Link key={r} href={`${base}?d=${r}`} aria-current={r === days ? "page" : undefined} className={`px-slot min-h-10 px-3.5 py-2 text-sm font-bold ${r === days ? "bg-gold-l" : ""}`}>{r} hari</Link>)}
        </nav>
      </div>

      {!s ? <p className="bg-redstone-l p-3 text-sm font-semibold text-redstone">Gagal memuat data analitik. Muat ulang halaman.</p> : (
        <>
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {[
              { l: "Pengunjung", v: s.visitors.toLocaleString("id-ID") },
              { l: "Tampilan halaman", v: s.pageviews.toLocaleString("id-ID") },
              { l: "Pesanan toko dibuat", v: orders.toLocaleString("id-ID"), sub: `konversi ${pct(orders, s.visitors)}` },
              { l: "Nilai checkout", v: formatRupiah(s.orderValue + s.topupValue), sub: `toko ${formatRupiah(s.orderValue)} · top up ${formatRupiah(s.topupValue)}` },
            ].map((k) => (
              <div key={k.l} className="px-panel p-4">
                <p className="text-sm text-ink-2">{k.l}</p>
                <p className="mt-1 font-sans text-2xl font-extrabold tabular">{k.v}</p>
                {k.sub && <p className="mt-0.5 text-xs text-ink-2">{k.sub}</p>}
              </div>
            ))}
          </div>

          <section className="px-panel p-5" aria-labelledby="an-daily">
            <h2 id="an-daily" className="mb-4 font-pixel text-xl">Pengunjung per hari</h2>
            {s.visitors === 0 ? <p className="text-sm text-ink-2">Belum ada data. Data mulai terkumpul setelah versi ini live.</p> : <DailyChart data={s.daily} />}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="px-panel p-5" aria-labelledby="an-funnel">
              <h2 id="an-funnel" className="font-pixel text-xl">Perjalanan pembeli</h2>
              <p className="mb-4 text-xs text-ink-2">Jumlah sesi yang sampai di tiap langkah. Persen dihitung dari semua pengunjung.</p>
              <Bars total={s.visitors} rows={STEPS.map((st, i) => {
                const n = funnelN(st.type), prev = i ? funnelN(STEPS[i - 1].type) : 0;
                return { label: st.label, n, sub: i ? `${pct(n, prev)} dari langkah sebelumnya` : undefined };
              })} />
            </section>
            <section className="px-panel p-5" aria-labelledby="an-src">
              <h2 id="an-src" className="font-pixel text-xl">Sumber pengunjung</h2>
              <p className="mb-4 text-xs text-ink-2">Tambahkan <code className="bg-slot px-1">?utm_source=tiktok</code> (atau instagram, whatsapp) di link bio supaya sumbernya tercatat tepat.</p>
              {s.sources.length ? <Bars total={s.visitors} rows={s.sources.map((x) => ({ label: SOURCE_LABEL[x.key] ?? x.key, n: x.n }))} /> : <p className="text-sm text-ink-2">Belum ada data.</p>}
              {s.devices.length > 0 && <p className="mt-4 text-xs text-ink-2">Perangkat: {s.devices.map((x) => `${x.key === "mobile" ? "HP" : "Desktop"} ${pct(x.n, s!.visitors)}`).join(" · ")}</p>}
            </section>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="px-panel p-5" aria-labelledby="an-prod">
              <h2 id="an-prod" className="mb-4 font-pixel text-xl">Produk paling dilihat</h2>
              {s.products.length ? (
                <table className="w-full text-left text-sm">
                  <thead><tr className="text-xs text-ink-2"><th className="pb-2">Produk</th><th className="pb-2 text-right">Dilihat</th><th className="pb-2 text-right">Keranjang/Beli</th></tr></thead>
                  <tbody>{s.products.map((p) => <tr key={p.id} className="border-t border-ink/10"><td className="py-2 pr-2"><Link href={`/product/${p.id}`} className="font-semibold hover:underline">{p.title}</Link></td><td className="text-right tabular">{p.views}</td><td className="text-right tabular">{p.carts} <span className="text-xs text-ink-2">({pct(p.carts, p.views)})</span></td></tr>)}</tbody>
                </table>
              ) : <p className="text-sm text-ink-2">Belum ada data.</p>}
            </section>
            <section className="px-panel p-5" aria-labelledby="an-pages">
              <h2 id="an-pages" className="mb-4 font-pixel text-xl">Halaman teratas</h2>
              {s.pages.length ? (
                <table className="w-full text-left text-sm">
                  <thead><tr className="text-xs text-ink-2"><th className="pb-2">Halaman</th><th className="pb-2 text-right">Tampilan</th></tr></thead>
                  <tbody>{s.pages.map((p) => <tr key={p.key} className="border-t border-ink/10"><td className="max-w-0 truncate py-2 pr-2 font-mono text-xs">{p.key}</td><td className="text-right tabular">{p.n}</td></tr>)}</tbody>
                </table>
              ) : <p className="text-sm text-ink-2">Belum ada data.</p>}
            </section>
          </div>

          <section className="px-panel p-5" aria-labelledby="an-pop">
            <h2 id="an-pop" className="mb-4 font-pixel text-xl">Performa popup</h2>
            {s.popups.length ? (
              <table className="w-full text-left text-sm">
                <thead><tr className="text-xs text-ink-2"><th className="pb-2">Popup</th><th className="pb-2 text-right">Tampil</th><th className="pb-2 text-right">Diklik</th><th className="pb-2 text-right">CTR</th></tr></thead>
                <tbody>{s.popups.map((p) => <tr key={p.id} className="border-t border-ink/10"><td className="py-2 pr-2 font-semibold">{p.title}</td><td className="text-right tabular">{p.views}</td><td className="text-right tabular">{p.clicks}</td><td className="text-right font-bold tabular">{pct(p.clicks, p.views)}</td></tr>)}</tbody>
              </table>
            ) : <p className="text-sm text-ink-2">Belum ada popup yang tampil di rentang ini.</p>}
          </section>
        </>
      )}
    </div>
  );
}
