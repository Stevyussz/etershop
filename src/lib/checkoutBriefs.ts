/**
 * Per-category structured checkout brief definitions for custom EterShop services.
 * Covers: Skin MC, Jasa Addon, Jasa Website, Desain Logo & Banner, and Intro Animasi 3D.
 * Realms and instant products intentionally bypass this so checkout stays fast and minimal.
 */

export type BriefCategoryId = "skin" | "addon" | "website" | "desain" | "intro-3d";

export type BriefFieldKind = "choice" | "multi" | "text" | "textarea";

export interface BriefFieldDef {
  id: string;
  label: string;
  kind: BriefFieldKind;
  required?: boolean;
  minLength?: number;
  placeholder?: string;
  hint?: string;
  options?: string[];
  colSpan?: 1 | 2;
}

export interface BriefSchema {
  id: BriefCategoryId;
  badge: string;
  title: string;
  subtitle: string;
  uploadHint: string;
  fields: BriefFieldDef[];
}

export type BriefValues = Record<string, string | string[]>;
export type AllBriefValues = Partial<Record<BriefCategoryId, BriefValues>>;

export const BRIEF_SCHEMAS: Record<BriefCategoryId, BriefSchema> = {
  skin: {
    id: "skin",
    badge: "Brief Skin MC",
    title: "Detail Skin Minecraft",
    subtitle: "Biar karakter sesuai bayanganmu dan tidak perlu bolak-balik revisi dasar.",
    uploadHint: "Lampirkan foto referensi (Pinterest/karakter) atau file skin lama (.png) kalau mau remake.",
    fields: [
      {
        id: "orderType",
        label: "Jenis pesanan",
        kind: "choice",
        required: true,
        options: ["Buat Skin Baru", "Remake / Edit Skin Lama"],
        colSpan: 2,
      },
      {
        id: "armModel",
        label: "Model lengan",
        kind: "choice",
        required: true,
        options: ["Classic (Steve 4px)", "Slim (Alex 3px)"],
        colSpan: 1,
      },
      {
        id: "edition",
        label: "Edisi Minecraft",
        kind: "choice",
        required: true,
        options: ["Bedrock / MCPE", "Java Edition", "Keduanya"],
        colSpan: 1,
      },
      {
        id: "concept",
        label: "Konsep & detail karakter",
        kind: "textarea",
        required: true,
        minLength: 10,
        placeholder:
          "Contoh: Karakter cowok rambut hitam agak berantakan, hoodie biru navy + jaket terbuka, mata biru glow, sepatu sneakers putih.",
        hint: "Tulis warna dominan, pakaian, rambut, atau aksesoris khusus (topi/masker/armor/efek glow).",
        colSpan: 2,
      },
      {
        id: "refLink",
        label: "Link referensi",
        kind: "text",
        required: false,
        placeholder: "https://pinterest.com/... atau link NameMC (opsional)",
        colSpan: 2,
      },
    ],
  },
  addon: {
    id: "addon",
    badge: "Brief Jasa Addon",
    title: "Detail Addon Minecraft Bedrock",
    subtitle: "Jelaskan fitur & target versinya supaya admin bisa langsung cek kelayakan dan estimasi harga.",
    uploadHint: "Lampirkan sketsa item/mob, dokumen konsep, atau file referensi (.png, .pdf, .mcpack).",
    fields: [
      {
        id: "mcVersion",
        label: "Target versi Minecraft Bedrock",
        kind: "text",
        required: true,
        minLength: 3,
        placeholder: "Contoh: 1.21.50 atau 1.21 terbaru",
        colSpan: 1,
      },
      {
        id: "usage",
        label: "Dipakai untuk",
        kind: "choice",
        required: true,
        options: ["Singleplayer / Mabar", "Minecraft Realms", "Server Komunitas"],
        colSpan: 1,
      },
      {
        id: "features",
        label: "Jenis fitur yang dibutuhkan",
        kind: "multi",
        required: true,
        options: [
          "Item / Senjata Custom",
          "Mob / Entity Custom",
          "Armor & Equipment",
          "Block / Recipe Crafting",
          "Effect & Ability",
          "Custom Mechanic / Sistem",
        ],
        colSpan: 2,
      },
      {
        id: "concept",
        label: "Penjelasan konsep & cara kerja addon",
        kind: "textarea",
        required: true,
        minLength: 15,
        placeholder:
          "Contoh: Mau pedang petir yang kalau klik kanan/tahan keluar sambaran petir dengan cooldown 10 detik, resep crafting pakai 2 diamond + 1 lightning rod.",
        hint: "Semakin jelas alur fitur & jumlah item/mob-nya, semakin cepat admin menentukan estimasi harga.",
        colSpan: 2,
      },
      {
        id: "refLink",
        label: "Link referensi",
        kind: "text",
        required: false,
        placeholder: "Link YouTube / MCPEDL / Google Docs (opsional)",
        colSpan: 2,
      },
    ],
  },
  website: {
    id: "website",
    badge: "Brief Website",
    title: "Detail Pembuatan Website",
    subtitle: "Isi gambaran website impianmu agar admin langsung siapkan struktur halaman & estimasinya.",
    uploadHint: "Lampirkan logo brand/server, mockup, atau screenshot desain referensi (opsional).",
    fields: [
      {
        id: "webType",
        label: "Jenis website",
        kind: "choice",
        required: true,
        options: ["Server Minecraft", "Komunitas / Clan", "Toko / Katalog", "Landing Page / Personal"],
        colSpan: 2,
      },
      {
        id: "brandName",
        label: "Nama website / server / brand",
        kind: "text",
        required: true,
        minLength: 2,
        placeholder: "Contoh: Nusantara SMP atau Nama Tokomu",
        colSpan: 2,
      },
      {
        id: "features",
        label: "Fitur utama yang diinginkan",
        kind: "multi",
        required: false,
        options: [
          "Status Server & IP Copy",
          "Katalog / Store / Pricelist",
          "Integrasi WA / Discord",
          "Galeri & Testimoni",
          "Form Kontak / Daftar",
          "Custom Request",
        ],
        colSpan: 2,
      },
      {
        id: "concept",
        label: "Konsep tampilan, warna & kebutuhan halaman",
        kind: "textarea",
        required: true,
        minLength: 12,
        placeholder:
          "Contoh: Tema gelap biru neon, halaman utama ada info server, daftar rank, dan tombol join Discord + WA admin.",
        colSpan: 2,
      },
      {
        id: "refLink",
        label: "Link website referensi",
        kind: "text",
        required: false,
        placeholder: "Contoh: https://... (opsional)",
        colSpan: 2,
      },
    ],
  },
  desain: {
    id: "desain",
    badge: "Brief Desain",
    title: "Detail Desain Logo & Banner",
    subtitle: "Kasih tahu teks, gaya visual, dan warna utamanya supaya hasil langsung pas di konsep awal.",
    uploadHint: "Lampirkan sketsa, referensi gaya desain, atau skin/maskot yang ingin dimasukkan (opsional).",
    fields: [
      {
        id: "designType",
        label: "Jenis desain",
        kind: "choice",
        required: true,
        options: ["Logo", "Banner YouTube / Server", "Icon Server MC", "Paket Logo + Banner"],
        colSpan: 2,
      },
      {
        id: "displayText",
        label: "Teks / nama yang ditampilkan",
        kind: "text",
        required: true,
        minLength: 2,
        placeholder: "Contoh: ETERVERSE SMP atau Nama Channel",
        colSpan: 1,
      },
      {
        id: "styleMood",
        label: "Gaya desain",
        kind: "choice",
        required: true,
        options: ["Minecraft 3D / Voxel", "Minimalis Modern", "Gaming / Esport", "Ilustrasi / Art"],
        colSpan: 1,
      },
      {
        id: "concept",
        label: "Warna dominan & elemen yang diinginkan",
        kind: "textarea",
        required: true,
        minLength: 10,
        placeholder:
          "Contoh: Warna biru muda & putih, ada ikon pedang berlian dan kastil di belakang teks, nuansa bersih & profesional.",
        colSpan: 2,
      },
      {
        id: "refLink",
        label: "Link referensi gaya / warna",
        kind: "text",
        required: false,
        placeholder: "Link Pinterest / Dribbble / YouTube (opsional)",
        colSpan: 2,
      },
    ],
  },
  "intro-3d": {
    id: "intro-3d",
    badge: "Brief Intro 3D",
    title: "Detail Intro Animasi 3D Minecraft",
    subtitle: "Siapkan teks channel, vibe animasi, dan skin karaktermu biar animasinya langsung digarap.",
    uploadHint: "Lampirkan file skin Minecraft (.png) karakter yang mau dipakai di intro (sangat disarankan).",
    fields: [
      {
        id: "channelText",
        label: "Teks / nama channel di intro",
        kind: "text",
        required: true,
        minLength: 2,
        placeholder: "Contoh: STEVYMC",
        colSpan: 1,
      },
      {
        id: "duration",
        label: "Perkiraan durasi",
        kind: "choice",
        required: true,
        options: ["Singkat (5-8 detik)", "Standar (10-15 detik)"],
        colSpan: 1,
      },
      {
        id: "style",
        label: "Gaya animasi",
        kind: "choice",
        required: true,
        options: ["Epic / Cinematic", "PvP / Action", "Santai / Lucu", "Custom Request"],
        colSpan: 2,
      },
      {
        id: "concept",
        label: "Konsep adegan, warna & referensi lagu",
        kind: "textarea",
        required: true,
        minLength: 10,
        placeholder:
          "Contoh: Karakter pegang pedang netherite di atas tebing, kamera zoom lalu muncul teks 3D warna biru glow. Lagu bebas yang beat cepat.",
        colSpan: 2,
      },
      {
        id: "refLink",
        label: "Link referensi intro / lagu / skin",
        kind: "text",
        required: false,
        placeholder: "Link YouTube referensi atau NameMC (opsional)",
        colSpan: 2,
      },
    ],
  },
};

export interface BriefDetectItem {
  categorySlug?: string | null;
  slug?: string | null;
  title?: string | null;
}

const VALID_IDS = new Set<BriefCategoryId>(["skin", "addon", "website", "desain", "intro-3d"]);

/** Maps cart/quote items to unique ordered custom brief category IDs (excludes Realms & generic products). */
export function detectBriefCategories(items: BriefDetectItem[]): BriefCategoryId[] {
  const found: BriefCategoryId[] = [];
  const add = (id: BriefCategoryId) => {
    if (!found.includes(id)) found.push(id);
  };

  for (const item of items) {
    const cat = (item.categorySlug ?? "").toLowerCase().trim();
    if (VALID_IDS.has(cat as BriefCategoryId)) {
      add(cat as BriefCategoryId);
      continue;
    }
    if (cat === "realms" || cat === "hosting") continue;

    // Fallback by product slug/title if category slug was customized in admin
    const hay = `${item.slug ?? ""} ${item.title ?? ""}`.toLowerCase();
    if (hay.includes("realms") || hay.includes("hosting")) continue;
    if (hay.includes("skin")) add("skin");
    else if (hay.includes("addon") || hay.includes("add-on")) add("addon");
    else if (hay.includes("website") || hay.includes("web ")) add("website");
    else if (hay.includes("intro") && (hay.includes("3d") || hay.includes("animasi"))) add("intro-3d");
    else if (hay.includes("logo") || hay.includes("banner") || hay.includes("desain")) add("desain");
  }

  return found;
}

export function briefInputId(cat: BriefCategoryId, fieldId: string) {
  return `brief-${cat}-${fieldId}`;
}

export function validateBriefs(
  categories: BriefCategoryId[],
  allValues: AllBriefValues
): { ok: true } | { ok: false; message: string; focusId: string } {
  for (const cat of categories) {
    const schema = BRIEF_SCHEMAS[cat];
    const values = allValues[cat] ?? {};
    for (const field of schema.fields) {
      if (!field.required) continue;
      const raw = values[field.id];
      const focusId = briefInputId(cat, field.id);

      if (field.kind === "multi") {
        const arr = Array.isArray(raw) ? raw.filter(Boolean) : [];
        if (arr.length === 0) {
          return {
            ok: false,
            message: `Pilih minimal 1 opsi pada "${field.label}" (${schema.badge}).`,
            focusId,
          };
        }
      } else {
        const str = typeof raw === "string" ? raw.trim() : "";
        if (!str) {
          return {
            ok: false,
            message: `Lengkapi "${field.label}" pada ${schema.badge} dulu ya.`,
            focusId,
          };
        }
        if (field.minLength && str.length < field.minLength) {
          return {
            ok: false,
            message: `"${field.label}" pada ${schema.badge} minimal ${field.minLength} karakter biar admin paham detailnya.`,
            focusId,
          };
        }
      }
    }
  }
  return { ok: true };
}

/** Compiles structured service briefs + optional extra note into a clean note saved on ShopOrder. */
export function composeOrderNote(
  categories: BriefCategoryId[],
  allValues: AllBriefValues,
  extraNote: string,
  attachmentNames: string[]
): string {
  const blocks: string[] = [];

  for (const cat of categories) {
    const schema = BRIEF_SCHEMAS[cat];
    const values = allValues[cat] ?? {};
    const lines: string[] = [];

    for (const field of schema.fields) {
      const raw = values[field.id];
      if (Array.isArray(raw)) {
        const joined = raw.filter(Boolean).join(", ");
        if (joined) lines.push(`• ${field.label}: ${joined}`);
      } else if (typeof raw === "string" && raw.trim()) {
        lines.push(`• ${field.label}: ${raw.trim()}`);
      }
    }

    if (lines.length > 0) {
      blocks.push(`[${schema.badge}]\n${lines.join("\n")}`);
    }
  }

  const trimmedExtra = extraNote.trim();
  if (trimmedExtra) {
    blocks.push(blocks.length > 0 ? `[Catatan Tambahan]\n${trimmedExtra}` : trimmedExtra);
  }

  if (attachmentNames.length > 0) {
    blocks.push(`[Lampiran Referensi (${attachmentNames.length} file)]\n${attachmentNames.map((n) => `• ${n}`).join("\n")}`);
  }

  return blocks.join("\n\n").slice(0, 4000);
}
