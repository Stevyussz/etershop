import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "Hosting", slug: "hosting" },
  { name: "Skin", slug: "skin" },
  { name: "Realms", slug: "realms" },
  { name: "Addon", slug: "addon" },
  { name: "Website", slug: "website" },
  { name: "Desain", slug: "desain" },
  { name: "Intro 3D", slug: "intro-3d" },
];

const PRODUCTS = [
  {
    categorySlug: "hosting",
    title: "Minecraft Hosting Realm Mabar (EterHost · Pre-Order)",
    slug: "minecraft-hosting-realm-mabar",
    description:
      "Pre-Order Batch 1 (Waitlist Gratis tanpa bayar di awal, bayar nanti saat server siap jalan!). Cocok buat mabar santai, bangun SMP survival, sampai pasang plugin & modpack ringan dengan performa mulus dan harga ramah pelajar. Tersedia pilihan 1 GB sampai 6 GB.",
    price: 12000,
    originalPrice: 16000,
    imageUrl: "/covers/hosting-minecraft.png",
    isFeatured: true,
    isActive: true,
    stock: -1,
    paymentMode: "CONSULT",
    processTime: "Pre-Order Batch 1 (Waitlist Gratis)",
    soldCount: 112,
    features: [
      "Waitlist GRATIS tanpa bayar di awal, bayar nanti saat server siap aktif",
      "Harga perdana Batch 1 Hemat 25%: mulai Rp 12.000/bulan (1 GB - 6 GB)",
      "Mendukung Java (PaperMC, Purpur, Forge, Fabric) & Bedrock Edition",
      "Panel kontrol modern 1-klik + Auto-Backup world otomatis",
      "Prioritas aktivasi perdana + GRATIS bantu pindah world lama & setup plugin dasar",
      "Garansi 24 jam + bonus voucher belanja EterShop",
    ].join("\n"),
    variants: [
      { name: "Copper 1 GB (100% CPU · 10 GB SSD · Mabar 2-5 Pemain)", price: 12000, originalPrice: 16000 },
      { name: "Iron 2 GB (150% CPU · 15 GB SSD · SMP 5-10 Pemain)", price: 22000, originalPrice: 30000 },
      { name: "Gold 4 GB (Populer · 250% CPU · 25 GB SSD · 10-20 Pemain)", price: 42000, originalPrice: 56000 },
      { name: "Diamond 6 GB (300% CPU · 35 GB SSD · Modpack & 25+ Pemain)", price: 62000, originalPrice: 82000 },
    ],
  },
  {
    categorySlug: "hosting",
    title: "Minecraft Hosting Realm Pro 6 GB (EterHost · Pre-Order)",
    slug: "minecraft-hosting-realm-pro",
    description:
      "Pre-Order Batch 1 (Waitlist Gratis tanpa bayar di awal!). Varian tenaga penuh untuk petualangan skala besar, modpack berat (Create, Cobblemon, RLCraft), world luas, dan komunitas ramai 30+ pemain. Slot Batch 1 sangat terbatas agar performa tetap maksimal.",
    price: 85000,
    originalPrice: 115000,
    imageUrl: "/covers/hosting-minecraft.png",
    isFeatured: true,
    isActive: true,
    stock: -1,
    paymentMode: "CONSULT",
    processTime: "Pre-Order Batch 1 (Waitlist Gratis)",
    soldCount: 44,
    features: [
      "Waitlist GRATIS tanpa bayar di awal, bayar nanti saat server siap aktif",
      "6 GB RAM + 400% CPU prioritas penuh untuk modpack berat & komunitas 30+ pemain",
      "Penyimpanan 50 GB SSD lega + 8 slot Auto-Backup world",
      "Panel kontrol modern 1-klik, bebas ganti Java (Paper/Forge/Fabric) & Bedrock",
      "Prioritas aktivasi perdana + GRATIS bantu pindah world lama & setup plugin/mod",
      "Garansi 24 jam & support prioritas langsung via Discord/WhatsApp",
    ].join("\n"),
    variants: [
      { name: "Pro 6 GB (400% CPU Penuh · 50 GB SSD · Modpack Berat & 30+ Pemain)", price: 85000, originalPrice: 115000 },
    ],
  },
  {
    categorySlug: "skin",
    title: "Skin MC Epic Custom & Remake Skin MC",
    slug: "skin-mc-epic-custom",
    description:
      "Buat skin Minecraft impianmu dan tampil berbeda di server maupun kontenmu! Tersedia paket Basic, Epic, hingga Pro Skin 3D eksklusif beresolusi tinggi, termasuk jasa remake atau modifikasi skin lama sesuai imajinasimu.",
    price: 15000,
    originalPrice: 20000,
    imageUrl: "/covers/skin-minecraft.png",
    isFeatured: true,
    isActive: true,
    stock: -1,
    paymentMode: "DP",
    processTime: "1-3 hari kerja",
    soldCount: 138,
    features: [
      "Basic Skin (Rp 15rb): Custom jaket/baju/celana, 64x64, 2x revisi",
      "Epic Skin (Rp 20rb): Full custom topi/masker/material premium, 64x64 atau 128x128, 4x revisi",
      "Pro Skin (Rp 45rb): Detail tinggi, armor/efek glow, 128x128 atau 256x256, unlimited revisi sesuai konsep awal",
      "Bisa juga untuk Remake / Edit skin lama milikmu",
      "File PNG siap pakai untuk Minecraft Java & Bedrock Edition",
      "Bisa bayar DP 50% dulu atau langsung lunas via QRIS",
    ].join("\n"),
    variants: [
      { name: "Basic Skin (64x64 · 2x Revisi)", price: 15000, originalPrice: 20000 },
      { name: "Epic Skin (64x64 / 128x128 · 4x Revisi)", price: 20000, originalPrice: 28000 },
      { name: "Pro Skin (128x128 / 256x256 · Unlimited Revisi)", price: 45000, originalPrice: 60000 },
    ],
  },
  {
    categorySlug: "realms",
    title: "Minecraft Realms Basic / Plus (30 Hari)",
    slug: "minecraft-realms",
    description:
      "Main bareng jadi lebih mudah dengan Minecraft Realms resmi! Dunia selalu online 24/7, aman, stabil, dan siap dimainkan kapan saja tanpa ribet setting server. Cocok untuk survival, creative, dan komunitas kecil. Catatan: tanyakan stok terlebih dahulu sebelum membeli.",
    price: 25000,
    originalPrice: 35000,
    imageUrl: "/covers/realms.png",
    isFeatured: true,
    isActive: true,
    stock: -1,
    paymentMode: "FULL",
    processTime: "5-30 menit (jam operasional)",
    soldCount: 94,
    features: [
      "Server resmi dari Minecraft, aman & online 24/7",
      "Garansi penuh selama 30 hari masa aktif",
      "Proses cepat & praktis, dibantu sampai siap digunakan",
      "Tidak perlu menyiapkan akun, nomor, atau setting tambahan",
      "Stabil & nyaman untuk survival, creative, dan mabar circle",
      "Catatan: tanyakan ketersediaan stok dulu lewat tombol Tanya dulu",
    ].join("\n"),
    variants: [
      { name: "Minecraft Realms 30 Hari (Garansi Penuh)", price: 25000, originalPrice: 35000 },
    ],
  },
  {
    categorySlug: "addon",
    title: "Jasa Bikin Addon Minecraft (Full Custom)",
    slug: "jasa-addon-minecraft-custom",
    description:
      "Punya ide fitur Minecraft sendiri tapi tidak bisa coding? EterShop siap bantu wujudkan idemu menjadi Addon Minecraft Bedrock Edition full custom, mulai dari item, senjata, mob, armor, efek, hingga custom mechanic untuk Realm/server. Harga awal adalah starting price dan harga final ditentukan setelah diskusi brief.",
    price: 10000,
    originalPrice: 15000,
    imageUrl: "/covers/addon-minecraft.png",
    isFeatured: true,
    isActive: true,
    stock: -1,
    paymentMode: "CONSULT",
    processTime: "2-7 hari (sesuai kompleksitas)",
    soldCount: 52,
    features: [
      "Khusus Minecraft Bedrock Edition, kamu tidak perlu coding sama sekali",
      "Bisa buat item/senjata, mob/entity, armor, efek, recipe, hingga custom mechanic",
      "Addon Basic (mulai 10rb): 1 fitur sederhana, maks. 2x revisi",
      "Addon Custom (mulai 50rb · Best Seller): multi fitur & gameplay sederhana, maks. 3x revisi",
      "Addon Premium (mulai 100rb): fitur kompleks & eksklusif, konsultasi konsep penuh",
      "File addon siap pasang + testing sebelum dikirim",
    ].join("\n"),
    variants: [
      { name: "Addon Basic (Mulai 10rb · 1 Fitur Sederhana)", price: 10000, originalPrice: 15000 },
      { name: "Addon Custom (Best Seller · Mulai 50rb)", price: 50000, originalPrice: 65000 },
      { name: "Addon Premium (Mulai 100rb · Proyek Kompleks)", price: 100000, originalPrice: 135000 },
    ],
  },
  {
    categorySlug: "website",
    title: "Jasa Bikin Website (Komunitas, Server & Toko)",
    slug: "jasa-bikin-website",
    description:
      "Ingin website profesional, modern, dan siap pakai tanpa ribet coding? Cocok untuk Website Server Minecraft, Komunitas, Toko Online, UMKM, Landing Page, maupun Personal Website. Harga ramah kualitas serius, lengkap dengan konsultasi GRATIS sebelum order.",
    price: 30000,
    originalPrice: 50000,
    imageUrl: "/covers/jasa-website.png",
    isFeatured: true,
    isActive: true,
    stock: -1,
    paymentMode: "CONSULT",
    processTime: "3-10 hari kerja",
    soldCount: 38,
    features: [
      "Desain modern, eye-catching, dan 100% responsif (HP, tablet, laptop)",
      "Loading cepat, ringan, dan pakai teknologi web terbaru (bisa request)",
      "Starter Website (Rp 30rb-150rb): 1 halaman utama, mobile friendly, 2x revisi",
      "Pro Website (Best Seller · Rp 350rb-750rb): hingga 3 halaman, integrasi WA/sosmed, 4x revisi, support after project",
      "Premium Website (Disesuaikan): hingga 5 halaman, desain eksklusif, SEO basic, revisi fleksibel & support prioritas",
      "Konsultasi GRATIS sebelum pengerjaan dimulai",
    ].join("\n"),
    variants: [
      { name: "Starter Website (1 Halaman · Mulai 30rb)", price: 30000, originalPrice: 50000 },
      { name: "Pro Website (Best Seller · Hingga 3 Halaman)", price: 350000, originalPrice: 450000 },
      { name: "Premium Website (Hingga 5 Halaman · Custom)", price: 750000, originalPrice: 950000 },
    ],
  },
  {
    categorySlug: "desain",
    title: "Desain Logo & Banner (YT, Art, Server & Toko)",
    slug: "desain-logo-banner",
    description:
      "Tingkatkan identitas visual channel YouTube, server Minecraft, komunitas Discord, atau toko digitalmu dengan desain logo dan banner custom yang tajam, bersih, dan siap pakai di semua platform.",
    price: 20000,
    originalPrice: 28000,
    imageUrl: "/covers/desain-logo-banner.png",
    isFeatured: false,
    isActive: true,
    stock: -1,
    paymentMode: "DP",
    processTime: "1-3 hari kerja",
    soldCount: 41,
    features: [
      "Cocok untuk channel YouTube, server Minecraft, Discord, dan toko",
      "Desain original sesuai konsep warna dan tema pilihanmu",
      "Hasil resolusi tinggi (PNG transparan + versi background)",
      "Termasuk revisi konsep & warna sampai cocok",
      "Bisa bayar DP 50% dulu atau konsultasi konsep terlebih dahulu",
    ].join("\n"),
    variants: [
      { name: "Logo Simpel / Monogram", price: 20000, originalPrice: 28000 },
      { name: "Logo + Banner YT / Server", price: 45000, originalPrice: 60000 },
      { name: "Paket Branding Lengkap (Logo + Banner + Avatar)", price: 75000, originalPrice: 100000 },
    ],
  },
  {
    categorySlug: "intro-3d",
    title: "Intro Animasi 3D Minecraft Custom",
    slug: "intro-animasi-3d-minecraft",
    description:
      "Bikin opening video YouTube, TikTok, atau trailer server Minecraft kamu makin standout dengan intro animasi 3D menggunakan skin karaktermu sendiri. Gerakan mulus, pencahayaan sinematik, dan kualitas Full HD.",
    price: 25000,
    originalPrice: 35000,
    imageUrl: "/covers/intro-animasi-3d.png",
    isFeatured: false,
    isActive: true,
    stock: -1,
    paymentMode: "DP",
    processTime: "2-5 hari kerja",
    soldCount: 24,
    features: [
      "Animasi 3D memakai skin Minecraft milikmu sendiri",
      "Resolusi tajam Full HD 1080p 60fps siap upload YT/TikTok/Reels",
      "Bebas request teks nama channel, warna tema, dan vibe musik",
      "Tersedia opsi efek khusus & sound effect (SFX) di paket Epic/Full Custom",
      "Bisa bayar DP 50% dulu dan cek preview sebelum render final",
    ].join("\n"),
    variants: [
      { name: "Intro Standard (5-8 Detik · Full HD)", price: 25000, originalPrice: 35000 },
      { name: "Intro Epic (10-15 Detik · Efek & Transisi)", price: 45000, originalPrice: 60000 },
      { name: "Intro Full Custom + SFX (15+ Detik)", price: 75000, originalPrice: 100000 },
    ],
  },
];

async function main() {
  // 1. Remove old dummy test product & category if present
  const dummyProd = await prisma.product.findFirst({ where: { slug: "minecraft-skin-design" } });
  if (dummyProd) {
    await prisma.product.delete({ where: { id: dummyProd.id } });
    console.log("Removed old dummy product: minecraft-skin-design");
  }
  const dummyCat = await prisma.category.findUnique({ where: { slug: "minecraft-skin-design" } });
  if (dummyCat) {
    const remaining = await prisma.product.count({ where: { categoryId: dummyCat.id } });
    if (remaining === 0) {
      await prisma.category.delete({ where: { id: dummyCat.id } });
      console.log("Removed old dummy category: minecraft-skin-design");
    }
  }

  // 2. Upsert all 7 official categories
  const catMap = new Map();
  for (const c of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name },
      create: c,
    });
    catMap.set(c.slug, row.id);
  }

  // 3. Upsert all 8 official catalog products by slug
  for (const item of PRODUCTS) {
    const categoryId = catMap.get(item.categorySlug);
    const data = {
      title: item.title,
      slug: item.slug,
      description: item.description,
      price: item.price,
      originalPrice: item.originalPrice,
      imageUrl: item.imageUrl,
      isFeatured: item.isFeatured,
      isActive: item.isActive,
      stock: item.stock,
      images: [],
      variantsJson: JSON.stringify(item.variants),
      features: item.features,
      processTime: item.processTime,
      soldCount: item.soldCount,
      paymentMode: item.paymentMode,
      categoryId,
    };

    const existing = await prisma.product.findFirst({ where: { slug: item.slug } });
    if (existing) {
      await prisma.product.update({ where: { id: existing.id }, data });
      console.log("Updated:", item.title);
    } else {
      await prisma.product.create({ data });
      console.log("Created:", item.title);
    }
  }

  const totalCats = await prisma.category.count();
  const totalProds = await prisma.product.count({ where: { isActive: true } });
  const totalSold = (await prisma.product.findMany({ select: { soldCount: true } })).reduce((a, b) => a + b.soldCount, 0);
  console.log(`\nDONE -> Categories: ${totalCats}, Active Products: ${totalProds}, Total Sold Count: ${totalSold}`);
}

main()
  .catch((e) => {
    console.error("SEED ERROR:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
