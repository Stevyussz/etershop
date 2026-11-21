"use client";

import { useState } from "react";
import Link from "next/link";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { PageHero } from "@/components/pixel/PageHero";
import { FAQ_CATEGORIES } from "@/lib/faqData";
import { ADMIN_WA_CATALOG, SUPPORT_EMAIL } from "@/lib/site";

function FAQItem({ q, a }: { q: string; a: string }) {
  return (
    <details className="px-flat group bg-panel">
      <summary className="flex min-h-14 cursor-pointer list-none items-start gap-3 p-4 font-semibold leading-snug hover:bg-panel-2">
        <span className="px-slot grid h-7 w-7 shrink-0 place-items-center" aria-hidden="true">
          <PixelIcon name="chevron" size={10} rotate={270} className="transition-transform group-open:rotate-90" />
        </span>
        <span className="flex-1 pt-0.5">{q}</span>
      </summary>
      <p className="border-t-2 border-dashed border-ink/20 px-4 pb-4 pl-14 pt-3 text-sm leading-relaxed text-ink-2">{a}</p>
    </details>
  );
}

export default function FAQClient() {
  const [activeTab, setActiveTab] = useState("umum");
  const [search, setSearch] = useState("");

  const activeCategory = FAQ_CATEGORIES.find((c) => c.id === activeTab);
  const q = search.trim().toLowerCase();
  const searchResults = q.length > 1
    ? FAQ_CATEGORIES.flatMap((c) => c.faqs.filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)).map((f) => ({ ...f, category: c.label })))
    : [];

  return (
    <div>
    <PageHero kicker="Pusat bantuan" icon="info" title="Pertanyaan yang sering ditanya" sprites={["chest", "torch", "diamond"]}>
      Seputar top up, pembayaran QRIS, refund, dan keamanan akun.
    </PageHero>
    <div className="container mx-auto max-w-5xl px-4 pt-10">
      <div className="relative max-w-xl">
        <label htmlFor="faq-search" className="sr-only">Cari pertanyaan</label>
        <input id="faq-search" type="search" placeholder="Cari: refund, zone id, qris..." value={search} onChange={(e) => setSearch(e.target.value)} className="px-input pl-11" />
        <PixelIcon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2" />
      </div>

      <div className="mt-10">
        {q.length > 1 ? (
          <section aria-live="polite" aria-labelledby="faq-hasil">
            <h2 id="faq-hasil" className="mb-4 text-sm text-ink-2">{searchResults.length} hasil untuk &ldquo;{search.trim()}&rdquo;</h2>
            {searchResults.length > 0 ? (
              <div className="space-y-4">
                {searchResults.map((f, i) => (
                  <div key={i}>
                    <p className="mb-2 font-pixel text-sm text-grass-d">{f.category}</p>
                    <FAQItem q={f.q} a={f.a} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-flat flex flex-col items-center gap-3 px-6 py-12 text-center">
                <Sprite name="chestOpen" size={72} />
                <p className="font-pixel text-xl">Belum ada jawabannya</p>
                <p className="text-sm text-ink-2">Tanyakan langsung ke admin, biasanya dibalas cepat.</p>
              </div>
            )}
          </section>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[14rem_1fr]">
            <div role="group" aria-label="Kategori FAQ" className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 py-1 lg:flex-col lg:overflow-visible">
              {FAQ_CATEGORIES.map(({ id, label, icon, faqs }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-pressed={activeTab === id}
                  className="px-slot flex min-h-12 shrink-0 items-center gap-2.5 px-3.5 text-left font-pixel text-base whitespace-nowrap"
                >
                  <PixelIcon name={icon} size={14} /> {label}
                  <span className="ml-auto pl-2 font-sans text-xs font-bold text-ink-2">{faqs.length}</span>
                </button>
              ))}
            </div>
            {activeCategory && (
              <section aria-labelledby="faq-cat">
                <h2 id="faq-cat" className="mb-5 flex items-center gap-3 font-pixel text-2xl">
                  <PixelIcon name={activeCategory.icon} size={20} /> {activeCategory.label}
                </h2>
                <div className="space-y-4">
                  {activeCategory.faqs.map((faq, i) => <FAQItem key={`${activeTab}-${i}`} q={faq.q} a={faq.a} />)}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      <aside className="px-panel mt-16 grid items-center gap-6 bg-gold-l p-6 md:grid-cols-[auto_1fr]">
        <Sprite name="chestGold" size={64} />
        <div>
          <h2 className="font-pixel text-2xl">Masih bingung?</h2>
          <p className="mt-1 text-sm text-ink-2">Chat admin di WhatsApp, kirim email, atau cek status pesananmu sendiri.</p>
          <div className="mt-4 flex flex-wrap gap-4">
            <Link href="/bantuan" className="px-btn"><PixelIcon name="scroll" size={14} /> Buat Tiket Bantuan / Saran</Link>
            <a href={ADMIN_WA_CATALOG} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-cream"><PixelIcon name="chat" size={14} /> WhatsApp admin</a>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="px-btn px-btn-cream"><PixelIcon name="mail" size={14} /> Email CS</a>
            <Link href="/lacak" className="px-btn px-btn-cream"><PixelIcon name="map" size={14} /> Lacak pesanan</Link>
          </div>
        </div>
      </aside>
      <p className="mt-8 text-center text-sm text-ink-2">
        Dengan memakai EterShop, kamu menyetujui <Link href="/terms" className="font-semibold text-ink underline underline-offset-4">Syarat & Ketentuan</Link> kami.
      </p>
    </div>
    </div>
  );
}
