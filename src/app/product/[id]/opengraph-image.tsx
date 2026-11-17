/**
 * Share card for each product (WhatsApp, Instagram DM, Discord, X, Facebook).
 * Pixel style: grass strip, framed cover, price with discount, rating and sold count, flash sale badge.
 */
import { ImageResponse } from "next/og";
import prisma from "@/lib/prisma";
import { appUrl } from "@/lib/shopOrders";
import { ratingsFor } from "@/lib/reviews";
import { priceRange, discountPercent, isFlashActive, shortCount, parseVariants } from "@/lib/product";

export const alt = "Produk EterShop";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 300;

const INK = "#2E2216", CREAM = "#FFF6E0", PANEL = "#F7EFDC", GRASS = "#5DA130", GRASS_D = "#2D6914", DIRT = "#8B5A2B", GOLD = "#F2B318", GOLD_L = "#FFE9A8", RED = "#B8322A";

const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

/** Fetches a Google font as TTF, limited to the glyphs we draw. Returns null when offline. */
async function googleFont(family: string, weight: number, text: string) {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}&text=${encodeURIComponent(text)}`, { signal: AbortSignal.timeout(4000) })).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    return await (await fetch(url, { signal: AbortSignal.timeout(4000) })).arrayBuffer();
  } catch {
    return null;
  }
}

/** Pixel size from PNG/JPEG headers, so the cover keeps its real aspect ratio. */
function dims(buf: Buffer): { w: number; h: number } | null {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
      i += 2 + len;
    }
  }
  return null;
}

/** Loads the cover as a data URL (PNG/JPEG only, which the renderer supports). */
async function cover(src: string | null | undefined) {
  if (!src) return null;
  try {
    const url = /^https?:\/\//.test(src) ? src : `${appUrl()}${src.startsWith("/") ? "" : "/"}${src}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/image\/(png|jpe?g)/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 4 * 1024 * 1024) return null;
    return { src: `data:${type};base64,${buf.toString("base64")}`, size: dims(buf) };
  } catch {
    return null;
  }
}

function Star({ fill }: { fill: boolean }) {
  return (
    <svg width="30" height="30" viewBox="0 0 12 12" style={{ marginRight: 3 }}>
      <path d="M5 0h2v2h1v2h4v1h-1v1h-1v1h-1v2h1v2h-1v1h-1v-1h-2v1h-1v-1h-1v-2h1v-2h-1v-1h-1v-1h-1v-1h4v-2h1z" fill={fill ? GOLD : "#D8CBAF"} />
    </svg>
  );
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = /^[a-f0-9]{24}$/.test(id)
    ? await prisma.product.findUnique({ where: { id }, include: { category: true } }).catch(() => null)
    : null;

  const title = product?.isActive ? product.title : "Toko Minecraft & Top Up";
  const range = product ? priceRange(product) : null;
  const variants = product ? parseVariants(product.variantsJson) : [];
  const original = variants.length ? variants.find((v) => v.price === range?.min)?.originalPrice ?? null : product?.originalPrice ?? null;
  const off = range ? discountPercent(range.min, original) : 0;
  const flash = product ? isFlashActive(product.flashSaleEndsAt, Date.now()) : false;
  const rating = product ? (await ratingsFor([product.id]))[product.id] : undefined;
  const img = (await cover(product?.imageUrl ?? product?.images?.[0])) ?? (await cover("/logo.jpg"));

  const priceText = range ? `${range.hasVariants && range.max > range.min ? "Mulai " : ""}${rp(range.min)}` : "";
  const glyphs = `${title}${product?.category?.name ?? ""}EterShop${priceText}${original ? rp(original) : ""}-${off}%FLASH SALE terjual ulasan Mulai 0123456789,.()·etershop.yusrilastaghina.my.id`;
  const [pixel, sans] = await Promise.all([googleFont("Pixelify Sans", 700, glyphs), googleFont("Plus Jakarta Sans", 800, glyphs)]);
  const fonts = [
    ...(pixel ? [{ name: "Pixel", data: pixel, weight: 700 as const, style: "normal" as const }] : []),
    ...(sans ? [{ name: "Sans", data: sans, weight: 800 as const, style: "normal" as const }] : []),
  ];
  const titleSize = title.length > 46 ? 42 : title.length > 26 ? 50 : 60;
  // Cover box: real aspect ratio, fitted into 560x470
  const ratio = img?.size ? img.size.w / img.size.h : 1;
  const boxW = Math.round(Math.min(560, 470 * ratio)), boxH = Math.round(Math.min(470, 560 / ratio));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: PANEL, fontFamily: "Sans", color: INK }}>
        {/* grass + dirt strip */}
        <div style={{ display: "flex", height: 34, background: GRASS }} />
        <div style={{ display: "flex", height: 14, background: DIRT, borderBottom: `6px solid ${INK}` }}>
          {Array.from({ length: 40 }).map((_, i) => <div key={i} style={{ width: 30, height: i % 3 === 0 ? 14 : 7, background: i % 2 ? GRASS : GRASS_D }} />)}
        </div>

        <div style={{ display: "flex", flex: 1, padding: "40px 56px 36px", gap: 48, alignItems: "center" }}>
          {/* cover */}
          <div style={{ display: "flex", width: boxW + 12, height: boxH + 12, flexShrink: 0, background: CREAM, border: `6px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}`, alignItems: "center", justifyContent: "center", overflow: "hidden", position: "relative" }}>
            {img
              // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
              ? <img src={img.src} width={boxW} height={boxH} style={{ objectFit: "cover" }} />
              : <div style={{ display: "flex", fontFamily: "Pixel", fontSize: 120, color: GRASS_D }}>E</div>}
            {flash && (
              <div style={{ position: "absolute", top: 18, left: 18, display: "flex", background: RED, color: "#fff", fontFamily: "Pixel", fontSize: 30, padding: "8px 16px", border: `4px solid ${INK}` }}>FLASH SALE</div>
            )}
          </div>

          {/* text */}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, height: 520, justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {product?.category?.name && (
                <div style={{ display: "flex", alignSelf: "flex-start", background: GOLD_L, border: `4px solid ${INK}`, padding: "6px 16px", fontSize: 24, marginBottom: 22 }}>{product.category.name}</div>
              )}
              <div style={{ display: "flex", fontFamily: "Pixel", fontSize: titleSize, lineHeight: 1.08, maxHeight: titleSize * 1.08 * 3, overflow: "hidden" }}>{title}</div>
            </div>

            <div style={{ display: "flex", flexDirection: "column" }}>
              {(rating?.count || (product?.soldCount ?? 0) > 0) ? (
                <div style={{ display: "flex", alignItems: "center", fontSize: 26, marginBottom: 14, color: "#5C4A36" }}>
                  {rating && rating.count > 0 && (
                    <div style={{ display: "flex", alignItems: "center", marginRight: 18 }}>
                      {[1, 2, 3, 4, 5].map((n) => <Star key={n} fill={n <= Math.round(rating.avg)} />)}
                      <div style={{ display: "flex", marginLeft: 8, color: INK }}>{rating.avg.toFixed(1).replace(".", ",")} ({rating.count} ulasan)</div>
                    </div>
                  )}
                  {(product?.soldCount ?? 0) > 0 && <div style={{ display: "flex" }}>{shortCount(product!.soldCount)} terjual</div>}
                </div>
              ) : null}
              {off > 0 && original && (
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                  <div style={{ display: "flex", fontSize: 28, color: "#8A7A63", textDecoration: "line-through" }}>{rp(original)}</div>
                  <div style={{ display: "flex", background: RED, color: "#fff", fontSize: 26, padding: "4px 10px", border: `3px solid ${INK}` }}>-{off}%</div>
                </div>
              )}
              {priceText && (
                <div style={{ display: "flex", alignItems: "baseline", whiteSpace: "nowrap" }}>
                  {priceText.startsWith("Mulai ") && <div style={{ display: "flex", fontSize: 28, marginRight: 12, color: "#5C4A36" }}>Mulai</div>}
                  <div style={{ display: "flex", fontSize: 60, lineHeight: 1 }}>{priceText.replace("Mulai ", "")}</div>
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column", marginTop: 22, paddingTop: 16, borderTop: `4px dashed ${INK}` }}>
                <div style={{ display: "flex", fontFamily: "Pixel", fontSize: 38 }}>
                  <span style={{ color: GRASS_D }}>Eter</span><span style={{ color: "#C98A0B" }}>Shop</span>
                </div>
                <div style={{ display: "flex", fontSize: 20, color: "#5C4A36", marginTop: 2 }}>{appUrl().replace(/^https?:\/\//, "")}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined }
  );
}
