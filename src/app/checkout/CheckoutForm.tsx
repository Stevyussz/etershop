"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/lib/store";
import { PageHero } from "@/components/pixel/PageHero";
import { VoucherBox, CountTo, type AppliedVoucher } from "./VoucherBox";
import { CrossSellShelf } from "@/components/cart/CrossSellShelf";
import { ServiceBriefSection } from "@/components/checkout/ServiceBriefSection";
import {
  composeOrderNote,
  detectBriefCategories,
  validateBriefs,
  type AllBriefValues,
  type BriefCategoryId,
} from "@/lib/checkoutBriefs";
import { track } from "@/lib/track";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import { Sprite } from "@/components/pixel/PixelArt";
import { formatRupiah } from "@/lib/utils";
import { ADMIN_WA_CATALOG, waLink } from "@/lib/site";
import { PLAN_INFO, dpAmount, type PaymentPlan } from "@/lib/shopOrderStatus";

interface LineInput { productId: string; variantIndex: number | null; qty: number }
interface PricedItem {
  productId: string;
  slug?: string | null;
  categorySlug?: string | null;
  categoryName?: string | null;
  title: string;
  variant: string | null;
  unitPrice: number;
  qty: number;
  paymentMode: string;
}

export const BUY_NOW_KEY = "etershop-buynow";
const PROFILE_KEY = "etershop-buyer";

/** Cart ids are "productId" or "productId__variantIndex". */
function parseCartId(id: string) {
  const [productId, v] = id.split("__");
  return { productId, variantIndex: v != null && v !== "" ? Number(v) : null };
}

export default function CheckoutForm() {
  const router = useRouter();
  const cartItems = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);

  const [source, setSource] = useState<"cart" | "buynow" | null>(null);
  const [lines, setLines] = useState<LineInput[]>([]);
  const [quote, setQuote] = useState<{ items: PricedItem[]; subtotal: number; plans: PaymentPlan[] } | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [wa, setWa] = useState("");
  const [discord, setDiscord] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [briefValues, setBriefValues] = useState<AllBriefValues>({});
  const [refFiles, setRefFiles] = useState<File[]>([]);
  const [plan, setPlan] = useState<PaymentPlan | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const updateBriefField = useCallback(
    (cat: BriefCategoryId, fieldId: string, value: string | string[]) => {
      setBriefValues((prev) => ({
        ...prev,
        [cat]: { ...(prev[cat] ?? {}), [fieldId]: value },
      }));
    },
    []
  );

  // Decide what is being bought: a "Beli sekarang" item or the whole cart
  useEffect(() => {
    let buyNow: LineInput | null = null;
    try {
      if (new URLSearchParams(location.search).get("buy") === "1") {
        const raw = sessionStorage.getItem(BUY_NOW_KEY);
        if (raw) buyNow = JSON.parse(raw);
      }
      const profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
      if (profile) { setName(profile.name || ""); setWa(profile.wa || ""); setDiscord(profile.discord || ""); setEmail(profile.email || ""); }
    } catch {}
    if (buyNow) { setSource("buynow"); setLines([buyNow]); }
    else {
      setSource("cart");
      setLines(useCartStore.getState().items.map((i) => ({ ...parseCartId(i.id), qty: i.quantity })));
    }
  }, []);

  // Keep cart lines in sync if the cart changes while on this page
  useEffect(() => {
    if (source === "cart") setLines(cartItems.map((i) => ({ ...parseCartId(i.id), qty: i.quantity })));
  }, [cartItems, source]);

  const key = JSON.stringify(lines);
  useEffect(() => {
    if (source === null) return;
    if (lines.length === 0) { setQuote(null); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    setQuoteError(null);
    fetch("/api/shop/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: lines }) })
      .then(async (r) => ({ ok: r.ok, d: await r.json() }))
      .then(({ ok, d }) => {
        if (cancelled) return;
        if (!ok) { setQuoteError(d.error || "Gagal memuat harga."); setQuote(null); }
        else { setQuote(d); setPlan((p) => (p && d.plans.includes(p) ? p : d.plans[0] ?? null)); if (!startTracked.current) { startTracked.current = true; track("checkout_start", { value: d.subtotal }); } }
      })
      .catch(() => !cancelled && setQuoteError("Gagal memuat harga. Periksa koneksi lalu muat ulang."))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, source]);

  const startTracked = useRef(false);
  const subtotal = quote?.subtotal ?? 0;
  const [voucher, setVoucher] = useState<AppliedVoucher | null>(null);
  // A voucher is checked against this exact cart; drop it when the cart or plan changes
  useEffect(() => { setVoucher(null); }, [subtotal]);
  useEffect(() => { if (plan === "CONSULT") setVoucher(null); }, [plan]);
  const discount = voucher?.discount ?? 0;
  const total = subtotal - discount;
  const payNow = plan === "DP" ? dpAmount(total) : plan === "CONSULT" ? 0 : total;
  const hasService = useMemo(() => !!quote?.items.some((i) => i.paymentMode !== "FULL"), [quote]);
  const briefCategories = useMemo(() => detectBriefCategories(quote?.items ?? []), [quote]);
  const hasBrief = briefCategories.length > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quote || !plan) return;
    setError(null);

    if (hasBrief) {
      const check = validateBriefs(briefCategories, briefValues);
      if (!check.ok) {
        setError(check.message);
        const el = document.getElementById(check.focusId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus();
        }
        return;
      }
    } else if (plan === "CONSULT" && note.trim().length < 10) {
      setError("Ceritakan detail pesananmu dulu (minimal 10 huruf).");
      document.getElementById("co-note")?.focus();
      return;
    }

    const finalNote = hasBrief
      ? composeOrderNote(briefCategories, briefValues, note, refFiles.map((f) => f.name))
      : note;

    setSubmitting(true);
    setUploadStatus(null);
    try {
      const res = await fetch("/api/shop/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines,
          customerName: name,
          whatsapp: wa,
          discord,
          email,
          note: finalNote,
          plan,
          voucherCode: voucher?.code ?? "",
        }),
      });
      const d = await res.json();
      if (!res.ok) { setError(d.error || "Gagal membuat pesanan."); setSubmitting(false); return; }

      // Upload attached reference files cleanly to the newly created order chat
      if (hasBrief && refFiles.length > 0 && d.code && d.token) {
        for (let idx = 0; idx < refFiles.length; idx++) {
          setUploadStatus(`Mengunggah referensi (${idx + 1}/${refFiles.length})...`);
          try {
            const formData = new FormData();
            formData.append("t", d.token);
            formData.append("file", refFiles[idx]);
            if (idx === 0) formData.append("caption", "Lampiran referensi pesanan dari checkout");
            await fetch(`/api/shop/orders/${encodeURIComponent(d.code)}/files`, {
              method: "POST",
              body: formData,
            });
          } catch {
            // Order is already saved; buyer can re-send files from the order page if an upload fails
          }
        }
      }

      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, wa, discord, email }));
        if (source === "buynow") sessionStorage.removeItem(BUY_NOW_KEY);
      } catch {}
      if (source === "cart") clearCart();
      track("order_created", { value: plan === "CONSULT" ? undefined : total });
      router.push(`/pesanan/${d.code}?t=${d.token}${plan !== "CONSULT" ? "&bayar=1" : ""}`);
    } catch {
      setError("Koneksi terputus. Coba lagi.");
      setSubmitting(false);
      setUploadStatus(null);
    }
  };

  const waFallback = quote
    ? waLink(`Halo EterShop! Saya mau pesan:\n\n${quote.items.map((i) => `- ${i.title}${i.variant ? ` (${i.variant})` : ""} x${i.qty}`).join("\n")}\n\nTotal ${formatRupiah(subtotal)}`)
    : ADMIN_WA_CATALOG;

  return (
    <div>
      <PageHero kicker="Checkout" icon="cart" title="Selesaikan pesanan" sprites={["chestGold", "gold", "diamond"]}>
        Bayar langsung di sini pakai QRIS. Untuk jasa, kamu bisa DP 50% atau konsultasi dulu.
      </PageHero>

      <div className="container mx-auto px-4 pt-10">
        {loading ? (
          <div className="px-flat p-10 text-center text-ink-2" aria-busy="true">Menghitung harga terbaru...</div>
        ) : !quote && !quoteError ? (
          <div className="px-flat flex flex-col items-center gap-3 px-6 py-14 text-center">
            <Sprite name="chestOpen" size={88} />
            <p className="font-pixel text-xl">Belum ada yang mau dibayar</p>
            <p className="text-sm text-ink-2">Pilih produk dulu di Toko Minecraft.</p>
            <Link href="/shop" className="px-btn mt-2"><PixelIcon name="pickaxe" size={14} /> Buka Toko Minecraft</Link>
          </div>
        ) : quoteError ? (
          <div className="px-flat flex flex-col items-center gap-3 bg-redstone-l px-6 py-12 text-center">
            <PixelIcon name="warning" size={36} className="text-redstone" />
            <p className="font-pixel text-xl">Keranjang perlu dicek</p>
            <p className="max-w-md text-sm text-ink-2">{quoteError}</p>
            <Link href="/shop" className="px-btn mt-2">Kembali ke toko</Link>
          </div>
        ) : quote && (
          <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
            <div className="space-y-6">
              <section className="px-panel p-5 md:p-7" aria-labelledby="co-buyer">
                <h2 id="co-buyer" className="mb-5 flex items-center gap-3 font-pixel text-2xl">
                  <span className="px-slot grid h-10 w-10 place-items-center text-xl">1</span> Data pemesan
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="co-name" className="mb-1.5 block text-sm font-semibold">Nama</label>
                    <input id="co-name" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Nama atau nickname" className="px-input" />
                  </div>
                  <div>
                    <label htmlFor="co-wa" className="mb-1.5 block text-sm font-semibold">Nomor WhatsApp</label>
                    <input id="co-wa" required inputMode="tel" value={wa} onChange={(e) => setWa(e.target.value)} autoComplete="tel" placeholder="081234567890" aria-describedby="co-wa-hint" className="px-input" />
                    <p id="co-wa-hint" className="mt-1 text-xs text-ink-2">Untuk kirim link pesanan &amp; hasil.</p>
                  </div>
                  <div>
                    <label htmlFor="co-mail" className="mb-1.5 block text-sm font-semibold">Email <span className="font-normal text-ink-2">(opsional)</span></label>
                    <input id="co-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="kamu@gmail.com" aria-describedby="co-mail-hint" className="px-input" />
                    <p id="co-mail-hint" className="mt-1 text-xs text-ink-2">Dapat kabar saat dibayar, dibalas admin &amp; selesai.</p>
                  </div>
                  <div>
                    <label htmlFor="co-dc" className="mb-1.5 block text-sm font-semibold">Discord <span className="font-normal text-ink-2">(opsional)</span></label>
                    <input id="co-dc" value={discord} onChange={(e) => setDiscord(e.target.value)} placeholder="username" className="px-input" />
                  </div>
                  {!hasBrief && (
                    <div className="sm:col-span-2">
                      <label htmlFor="co-note" className="mb-1.5 block text-sm font-semibold">
                        {plan === "CONSULT" ? "Detail permintaan" : "Catatan untuk admin"}{" "}
                        <span className="font-normal text-ink-2">{plan === "CONSULT" ? "(wajib)" : hasService ? "(disarankan)" : "(opsional)"}</span>
                      </label>
                      <textarea
                        id="co-note"
                        rows={3}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={2000}
                        placeholder="Contoh: Gamertag Minecraft / catatan tambahan untuk admin."
                        className="px-input min-h-24"
                      />
                    </div>
                  )}
                </div>
              </section>

              {hasBrief && (
                <ServiceBriefSection
                  stepNumber={2}
                  categories={briefCategories}
                  values={briefValues}
                  onChange={updateBriefField}
                  files={refFiles}
                  onFilesChange={setRefFiles}
                  extraNote={note}
                  onExtraNoteChange={setNote}
                />
              )}

              <section className="px-panel p-5 md:p-7" aria-labelledby="co-plan">
                <h2 id="co-plan" className="mb-5 flex items-center gap-3 font-pixel text-2xl">
                  <span className="px-slot grid h-10 w-10 place-items-center text-xl">{hasBrief ? 3 : 2}</span> Cara bayar
                </h2>
                <div role="radiogroup" aria-labelledby="co-plan" className="grid gap-3.5">
                  {quote.plans.map((p) => {
                    const active = plan === p;
                    const now = p === "DP" ? dpAmount(total) : p === "CONSULT" ? 0 : total;
                    return (
                      <button key={p} type="button" role="radio" aria-checked={active} onClick={() => setPlan(p)} className={`px-slot flex items-center gap-4 p-4 text-left ${active ? "is-selected" : ""}`}>
                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${active ? "border-grass-d bg-grass-d" : "border-line-strong bg-panel"}`}>
                          {active && <span className="block h-2 w-2 rounded-full bg-white" />}
                        </span>
                        <span className="flex-1">
                          <span className="block font-bold text-ink">{PLAN_INFO[p].label}</span>
                          <span className="text-sm text-ink-2">
                            {p === "FULL" && `Bayar ${formatRupiah(now)} via QRIS, pesanan langsung diproses.`}
                            {p === "DP" && `Bayar ${formatRupiah(now)} sekarang, sisa ${formatRupiah(total - now)} dilunasi sebelum hasil akhir dikirim.`}
                            {p === "CONSULT" && "Kirim detail dulu. Admin tentukan harga, lalu kamu bayar dari halaman pesanan."}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            <aside className="lg:sticky lg:top-24 lg:h-fit">
              <section className="px-panel p-5 md:p-6" aria-labelledby="co-sum">
                <h2 id="co-sum" className="font-pixel text-2xl">Ringkasan</h2>
                <ul className="mt-4 space-y-3 text-sm">
                  {quote.items.map((i, idx) => (
                    <li key={idx} className="flex justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink">{i.title}</span>
                        {i.variant && <span className="text-ink-2">Varian {i.variant} · </span>}
                        <span className="text-ink-2">x{i.qty}</span>
                      </span>
                      <span className="shrink-0 font-bold tabular text-ink">{formatRupiah(i.unitPrice * i.qty)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 border-t border-dashed border-border pt-4">
                  <VoucherBox items={lines} applied={voucher} onApplied={setVoucher}
                    disabled={plan === "CONSULT"} disabledHint="Voucher bisa dipakai kalau pilih bayar penuh atau DP (harga sudah pasti)." />
                </div>
                <dl className="mt-4 space-y-2 border-t border-dashed border-border pt-4 text-sm">
                  <div className="flex justify-between"><dt className="text-ink-2">Total pesanan</dt><dd className={`tabular ${discount > 0 ? "text-ink-2 line-through" : "font-bold"}`}>{formatRupiah(subtotal)}</dd></div>
                  {discount > 0 && <div className="flex justify-between font-semibold text-grass-d"><dt>Hemat voucher</dt><dd className="tabular">-{formatRupiah(discount)}</dd></div>}
                  {discount > 0 && <div className="flex justify-between"><dt className="text-ink-2">Total setelah voucher</dt><dd className="font-bold tabular"><CountTo value={total} /></dd></div>}
                  {plan === "DP" && <div className="flex justify-between"><dt className="text-ink-2">Sisa (dilunasi nanti)</dt><dd className="tabular">{formatRupiah(total - payNow)}</dd></div>}
                  <div className="flex items-end justify-between pt-1">
                    <dt className="font-pixel text-lg">Bayar sekarang</dt>
                    <dd className="text-3xl font-extrabold tabular text-grass-d"><CountTo value={payNow} /></dd>
                  </div>
                </dl>

                <div aria-live="polite">
                  {error && (
                    <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-redstone/40 bg-redstone-l p-3 text-sm font-semibold text-redstone">
                      <PixelIcon name="alert" size={14} className="mt-0.5 shrink-0" /> {error}
                    </p>
                  )}
                </div>

                <button type="submit" disabled={submitting || !plan} className="px-btn mt-5 w-full text-lg" style={{ minHeight: 54 }}>
                  {submitting ? (
                    <><PixelIcon name="refresh" size={16} className="animate-spin" /> {uploadStatus || "Membuat pesanan..."}</>
                  ) : plan === "CONSULT" ? (
                    <><PixelIcon name="chat" size={16} /> Kirim permintaan</>
                  ) : (
                    <><PixelIcon name="qr" size={18} /> Buat pesanan &amp; bayar</>
                  )}
                </button>
                <p className="mt-3 text-xs text-ink-2">
                  Dengan memesan, kamu menyetujui <Link href="/terms" className="font-semibold text-ink underline underline-offset-2">Syarat &amp; Ketentuan</Link>. Link pesanan dipakai untuk bayar, cek status, dan menerima hasil.
                </p>
              </section>
              <a href={waFallback} target="_blank" rel="noopener noreferrer" className="mt-5 flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-ink-2 underline underline-offset-4 hover:text-ink">
                <PixelIcon name="chat" size={12} /> Lebih suka pesan lewat WhatsApp?
              </a>
              {source === "cart" && (
                <CrossSellShelf excludeIds={lines.map((l) => l.productId)} />
              )}
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
