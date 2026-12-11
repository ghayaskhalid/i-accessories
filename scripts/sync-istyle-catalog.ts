import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Category, PrismaClient } from "@prisma/client";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { STORE_CONFIG } from "../src/config/store";

function loadEnvFiles() {
  for (const fileName of [".env", ".env.local"]) {
    const fullPath = path.join(process.cwd(), fileName);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

loadEnvFiles();

const prisma = new PrismaClient({
  datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL,
});
const BUCKET_NAME = "product-images";

const ENDPOINTS = [
  "https://istyle.ae/collections/accessories/products.json",
  "https://istyle.ae/collections/all/products.json",
];

interface ShopifyVariant {
  id: number;
  title: string;
  sku: string | null;
  barcode?: string | null;
  price: string;
  compare_at_price: string | null;
  available: boolean;
}

interface ShopifyImage {
  src: string;
}

interface ShopifyProduct {
  id: number;
  title: string;
  handle: string;
  body_html: string | null;
  vendor: string;
  product_type: string;
  tags: string[];
  variants: ShopifyVariant[];
  images: ShopifyImage[];
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripHtml(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, " "));
}

function generateFallbackSku(slug: string, category: Category): string {
  const prefixMap: Record<Category, string> = {
    CASES: "CAS",
    IPAD_ACCESSORIES: "IPD",
    MAC_ACCESSORIES: "MAC",
    CHARGERS: "CHG",
    CABLES: "CBL",
    SCREEN_PROTECTORS: "SCR",
    AUDIO: "AUD",
  };
  const hash = crypto
    .createHash("sha1")
    .update(slug)
    .digest("hex")
    .slice(0, 6)
    .toUpperCase();
  return `IACC-${prefixMap[category]}-${hash}`;
}

function generateEan13Barcode(seedStr: string): string {
  const hashHex = crypto.createHash("sha256").update(seedStr).digest("hex");
  // Convert hex characters into 9 deterministic digits prefixed with '890'
  let digits = "890";
  for (let i = 0; i < 9; i++) {
    const code = parseInt(hashHex.slice(i * 2, i * 2 + 2), 16) % 10;
    digits += String(code);
  }
  // Compute EAN-13 check digit
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const d = parseInt(digits[i], 10);
    sum += i % 2 === 0 ? d : d * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return `${digits}${check}`;
}

function resolveSkuAndBarcode(
  variant: ShopifyVariant,
  slug: string,
  category: Category
): { sku: string; barcode: string } {
  const rawSku = variant.sku?.trim();
  const sku = rawSku && rawSku.length >= 2 ? rawSku : generateFallbackSku(slug, category);

  const rawBarcode = variant.barcode?.trim();
  const barcode =
    rawBarcode && /^\d{8,14}$/.test(rawBarcode)
      ? rawBarcode
      : generateEan13Barcode(`${slug}:${sku}`);

  return { sku, barcode };
}

function getHighResImageUrl(src: string): string {
  // Strip Shopify dimension suffixes like _100x100, _compact, _small, _medium, _large, _grande, _thumb
  let cleaned = src.replace(
    /_(pico|icon|thumb|small|compact|medium|large|grande|100x100|240x240|480x480)(\.[a-zA-Z0-9]+)(\?|$)/i,
    "$2$3"
  );
  try {
    const url = new URL(cleaned);
    url.searchParams.set("width", "1200");
    cleaned = url.toString();
  } catch {
    // Keep cleaned string if URL parsing fails
  }
  return cleaned;
}

function extractDescriptionAndHighlights(
  product: ShopifyProduct,
  category: Category
): { description: string; highlights: string[] } {
  const rawHtml = product.body_html ?? "";

  const liMatches = Array.from(rawHtml.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi))
    .map((m) => stripHtml(m[1]))
    .filter((line) => line.length >= 12 && line.length <= 160);

  const plainText = stripHtml(rawHtml);
  const sentences = plainText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 18);

  let description =
    sentences.slice(0, 3).join(" ").slice(0, 480) ||
    `${product.title} crafted by ${
      product.vendor || STORE_CONFIG.storeName
    } for reliable Apple ecosystem performance.`;

  if (description.length < 30) {
    description = `${product.title} — precision Apple accessory by ${
      product.vendor || STORE_CONFIG.storeName
    }, backed by our ${STORE_CONFIG.warrantyYears}-year warranty and ${
      STORE_CONFIG.returnWindowDays
    }-day return guarantee.`;
  }

  const highlights = [...liMatches];
  if (highlights.length < 3) {
    for (const s of sentences) {
      if (s.length <= 140 && !highlights.includes(s)) {
        highlights.push(s);
      }
      if (highlights.length >= 4) break;
    }
  }

  if (highlights.length < 3) {
    const defaultsByCategory: Record<Category, string[]> = {
      CASES: [
        "Precision-molded chassis fit with responsive tactile button covers",
        "Raised bezel lip guards screen and camera array against scratches",
        "Supports MagSafe and Qi2 wireless charging alignment",
      ],
      IPAD_ACCESSORIES: [
        "Engineered specifically for iPad ergonomics and daily protection",
        "Supports Apple Pencil magnetic pairing and versatile viewing angles",
        "Lightweight durable construction ideal for studio, school, or travel",
      ],
      MAC_ACCESSORIES: [
        "Designed for seamless MacBook and desktop USB-C workflows",
        "Precision aluminum and protective materials built for daily carry",
        "Plug-and-play compatibility across macOS and iPadOS devices",
      ],
      CHARGERS: [
        "High-efficiency USB-C Power Delivery / MagSafe wireless output",
        "Multi-protect surge, over-current, and thermal safety regulation",
        "Compact travel-ready footprint built for Apple devices",
      ],
      CABLES: [
        "Reinforced strain-relief collars tested for thousands of bends",
        "Supports fast Power Delivery charging and stable data sync",
        "Tangle-resistant outer jacket for desk, travel, or CarPlay",
      ],
      SCREEN_PROTECTORS: [
        "Hardened optical glass or lens shield resists scratches and grit",
        "Oleophobic coating minimizes smudges while preserving clarity",
        "Case-friendly precision cut fits standard protective bumpers",
      ],
      AUDIO: [
        "Precision-engineered Apple audio, Watch band, or daily carry gear",
        "Comfortable ergonomic fit tested for all-day wear and transit",
        "Seamless compatibility across iPhone, iPad, Mac, and Apple Watch",
      ],
    };
    for (const fallback of defaultsByCategory[category]) {
      if (!highlights.includes(fallback)) highlights.push(fallback);
      if (highlights.length >= 4) break;
    }
  }

  return {
    description,
    highlights: highlights.slice(0, 5),
  };
}

function shouldSkipProduct(product: ShopifyProduct): boolean {
  const titleLower = product.title.toLowerCase();
  const typeLower = (product.product_type || "").toLowerCase();

  if (!product.variants?.some((v) => v.available)) return true;
  if (!product.images?.[0]?.src) return true;

  // Skip gift bags, gift cards, insurance plans, and core hardware devices
  if (
    titleLower.includes("gift bag") ||
    titleLower.includes("gift card") ||
    titleLower.includes("applecare") ||
    titleLower.includes("istylecare") ||
    typeLower.includes("applecare") ||
    typeLower.includes("istylecare")
  ) {
    return true;
  }

  const deviceTypes = new Set([
    "iphone",
    "ipad",
    "mac",
    "macbook",
    "imac",
    "apple watch",
    "watch",
    "apple tv",
    "airpods",
    "homepod",
  ]);
  if (deviceTypes.has(typeLower)) return true;

  return false;
}

function mapCategory(product: ShopifyProduct): Category | null {
  const title = product.title.toLowerCase();
  const tags = (product.tags || []).map((t) => t.toLowerCase());

  // 1. Screen Protectors
  if (
    title.includes("screen protector") ||
    title.includes("tempered glass") ||
    title.includes("lens protector") ||
    title.includes("protection film") ||
    title.includes("paperlike") ||
    (title.includes("privacy") && title.includes("glass")) ||
    tags.includes("protection")
  ) {
    return Category.SCREEN_PROTECTORS;
  }

  // 2. Cables & Cords
  if (
    title.includes("cable") ||
    /\busb-c to\b|\blightning to\b|\btype c to\b|\bthunderbolt\b.*\bcable\b/i.test(
      title
    )
  ) {
    return Category.CABLES;
  }

  // 3. Chargers & Power Banks
  if (
    title.includes("powerbank") ||
    title.includes("power bank") ||
    title.includes("charger") ||
    title.includes("adapter") ||
    title.includes("charging") ||
    tags.includes("power banks") ||
    tags.includes("wall chargers") ||
    tags.includes("adapters") ||
    tags.includes("wireless car chargers")
  ) {
    return Category.CHARGERS;
  }

  // 4. Audio & Straps (EarPods, headphones, Watch bands/straps, AirTag straps/holders, MagSafe wallets)
  if (
    title.includes("earpods") ||
    title.includes("headphone") ||
    title.includes("earbud") ||
    title.includes("earphone") ||
    title.includes("speaker") ||
    title.includes("soundform") ||
    title.includes("audio + charge") ||
    title.includes("sport band") ||
    title.includes("sport loop") ||
    title.includes("magnetic link") ||
    title.includes("modern buckle") ||
    title.includes("milanese") ||
    title.includes("ocean band") ||
    title.includes("alpine loop") ||
    title.includes("trail loop") ||
    title.includes("watch band") ||
    title.includes("watch strap") ||
    title.includes("strap") ||
    title.includes("airtag") ||
    title.includes("wallet") ||
    title.includes("card holder") ||
    tags.includes("music accessories") ||
    tags.includes("apple watch accessories") ||
    tags.includes("apple watch band") ||
    tags.includes("airtag & accessories")
  ) {
    return Category.AUDIO;
  }

  // 5. iPad Accessories
  if (
    tags.includes("ipad accessories") ||
    title.includes("ipad") ||
    title.includes("pencil") ||
    title.includes("folio")
  ) {
    return Category.IPAD_ACCESSORIES;
  }

  // 6. Mac Accessories
  if (
    tags.includes("mac accessories") ||
    title.includes("macbook") ||
    title.includes("mac ") ||
    title.includes("imac") ||
    title.includes("laptop") ||
    title.includes("sleeve") ||
    title.includes("multiport") ||
    title.includes("hub") ||
    title.includes("dock") ||
    title.includes("mouse") ||
    title.includes("trackpad") ||
    title.includes("keyboard") ||
    title.includes("ssd") ||
    title.includes("drive") ||
    title.includes("telepod") ||
    title.includes("tripod") ||
    tags.includes("drives") ||
    tags.includes("tripods")
  ) {
    return Category.MAC_ACCESSORIES;
  }

  // 7. iPhone Cases
  if (
    title.includes("case") ||
    title.includes("bumper") ||
    title.includes("phone holder") ||
    tags.includes("iphone cases") ||
    tags.includes("iphone accessories")
  ) {
    // Exclude non-Apple camera lens caps / handheld fans
    if (title.includes("fan") || title.includes("insta360")) return null;
    return Category.CASES;
  }

  return null;
}

function extractCompatibleModels(
  product: ShopifyProduct,
  category: Category
): string[] {
  const text = `${product.title} ${stripHtml(product.body_html ?? "")}`.toLowerCase();
  const matchedIphone = STORE_CONFIG.iphoneModels.filter((model) =>
    text.includes(model.toLowerCase())
  );

  if (matchedIphone.length > 0) {
    return [...matchedIphone];
  }

  if (category === Category.IPAD_ACCESSORIES) {
    return ["iPad Pro (M4)", "iPad Air (M2/M3)", "iPad (10th/11th Gen)", "iPad mini"];
  }
  if (category === Category.MAC_ACCESSORIES) {
    return ["MacBook Air (M2/M3/M4)", "MacBook Pro 14\" & 16\"", "iMac / Mac Studio"];
  }
  if (category === Category.AUDIO) {
    return [...STORE_CONFIG.iphoneModels, "Apple Watch / Universal"];
  }
  if (category === Category.CHARGERS || category === Category.CABLES) {
    return [...STORE_CONFIG.iphoneModels];
  }

  return ["iPhone 17 Pro Max", "iPhone 17 Pro", "iPhone 16 Pro Max", "iPhone 16 Pro"];
}

function convertAedToCleanUsd(aedAmount: number): number {
  const usd = Math.max(9.99, Math.round(aedAmount * 0.2723) - 0.01);
  return Number(usd.toFixed(2));
}

function cleanSlug(handle: string, title: string): string {
  return (handle || title)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);
}

async function ensurePublicBucket(supabase: SupabaseClient) {
  const { data: buckets } = await supabase.storage.listBuckets();
  if (!buckets?.some((b) => b.name === BUCKET_NAME)) {
    await supabase.storage.createBucket(BUCKET_NAME, {
      public: true,
      fileSizeLimit: 5 * 1024 * 1024,
    });
  }
}

async function uploadImageToSupabase(
  supabase: SupabaseClient,
  imageUrl: string,
  slug: string
): Promise<string> {
  const highResUrl = getHighResImageUrl(imageUrl);

  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const imgRes = await fetch(highResUrl, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(15000),
      });
      if (!imgRes.ok) {
        throw new Error(`HTTP ${imgRes.status}`);
      }

      const contentType =
        imgRes.headers.get("content-type")?.split(";")[0].trim() || "image/jpeg";
      const extMap: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/jpg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/avif": "avif",
      };
      const ext = extMap[contentType] || "jpg";
      const uploadMime = extMap[contentType] ? contentType : "image/jpeg";
      const objectPath = `catalog/${slug}.${ext}`;

      const arrayBuffer = await imgRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(objectPath, buffer, {
          contentType: uploadMime,
          cacheControl: "31536000",
          upsert: true,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data: publicData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(objectPath);

      return publicData.publicUrl;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }

  throw new Error(
    `Failed uploading image for ${slug} (${highResUrl}): ${lastError?.message}`
  );
}

async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>
) {
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const current = cursor++;
      await worker(items[current], current);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => next())
  );
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env"
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  await ensurePublicBucket(supabase);

  // Fetch all pages across both endpoints until exhausted
  const uniqueByHandle = new Map<string, ShopifyProduct>();
  for (const endpoint of ENDPOINTS) {
    for (let page = 1; page <= 20; page++) {
      const res = await fetch(`${endpoint}?limit=250&page=${page}`, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) break;
      const data = (await res.json()) as { products?: ShopifyProduct[] };
      const list = data.products ?? [];
      if (list.length === 0) break;

      for (const p of list) {
        if (!uniqueByHandle.has(p.handle)) {
          uniqueByHandle.set(p.handle, p);
        }
      }

      if (list.length < 250) break;
    }
  }

  console.log(`Fetched ${uniqueByHandle.size} unique products across istyle.ae`);

  const candidates: Array<{
    product: ShopifyProduct;
    category: Category;
    slug: string;
  }> = [];
  const seenSlugs = new Set<string>();

  for (const product of uniqueByHandle.values()) {
    if (shouldSkipProduct(product)) continue;
    const category = mapCategory(product);
    if (!category) continue;
    const slug = cleanSlug(product.handle, product.title);
    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);
    candidates.push({ product, category, slug });
  }

  console.log(`Filtered ${candidates.length} matching accessory products to import`);

  // Preload existing products and Supabase Storage objects so already-hosted images skip redundant uploads
  const existingRows = await prisma.product.findMany({
    select: { slug: true, images: true },
  });
  const existingImageBySlug = new Map(
    existingRows.map((r) => [r.slug, r.images[0] ?? ""])
  );

  const storageUrlBySlug = new Map<string, string>();
  const { data: storageFiles } = await supabase.storage
    .from(BUCKET_NAME)
    .list("catalog", { limit: 1000 });
  if (storageFiles) {
    for (const file of storageFiles) {
      if (!file.name) continue;
      const slugKey = file.name.replace(/\.[^.]+$/, "");
      const { data: publicData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(`catalog/${file.name}`);
      storageUrlBySlug.set(slugKey, publicData.publicUrl);
    }
  }

  let processed = 0;
  let failed = 0;
  const featuredBudget: Record<Category, number> = {
    CASES: 2,
    IPAD_ACCESSORIES: 2,
    MAC_ACCESSORIES: 2,
    CHARGERS: 2,
    CABLES: 2,
    SCREEN_PROTECTORS: 2,
    AUDIO: 2,
  };

  interface PreparedProduct {
    slug: string;
    data: {
      name: string;
      sku: string;
      barcode: string;
      description: string;
      highlights: string[];
      price: number;
      compareAtPrice: number | null;
      category: Category;
      compatibleModels: string[];
      images: string[];
      stock: number;
      featured: boolean;
      rating: number;
      reviewCount: number;
    };
  }

  const preparedItems: PreparedProduct[] = [];

  await runPool(candidates, 8, async ({ product, category, slug }, index) => {
    try {
      const primaryVariant =
        product.variants.find((v) => v.available) ?? product.variants[0];
      const aedPrice = parseFloat(primaryVariant.price);
      if (Number.isNaN(aedPrice) || aedPrice <= 0) return;

      const priceUsd = convertAedToCleanUsd(aedPrice);
      let compareAtPriceUsd: number | null = null;
      if (primaryVariant.compare_at_price) {
        const compareAed = parseFloat(primaryVariant.compare_at_price);
        if (!Number.isNaN(compareAed) && compareAed > aedPrice) {
          const candidateCompare = convertAedToCleanUsd(compareAed);
          if (candidateCompare > priceUsd) {
            compareAtPriceUsd = candidateCompare;
          }
        }
      }

      const { sku, barcode } = resolveSkuAndBarcode(
        primaryVariant,
        slug,
        category
      );
      const compatibleModels = extractCompatibleModels(product, category);
      const { description, highlights } = extractDescriptionAndHighlights(
        product,
        category
      );

      let supabaseImageUrl =
        existingImageBySlug.get(slug) || storageUrlBySlug.get(slug) || "";
      if (
        !supabaseImageUrl ||
        !supabaseImageUrl.includes(".supabase.co/storage/")
      ) {
        supabaseImageUrl = await uploadImageToSupabase(
          supabase,
          product.images[0].src,
          slug
        );
      }

      const stock = 15 + ((index * 7) % 50);
      let featured = false;
      if (
        product.tags.includes("customer-favorite") &&
        featuredBudget[category] > 0
      ) {
        featured = true;
        featuredBudget[category] -= 1;
      }

      let hash = 0;
      for (let c = 0; c < slug.length; c++) {
        hash = (hash * 31 + slug.charCodeAt(c)) >>> 0;
      }
      const ratingChoices = [4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9];
      const rating = featured
        ? hash % 2 === 0
          ? 4.9
          : 4.8
        : ratingChoices[hash % ratingChoices.length];
      const reviewCount = 14 + (hash % 167);

      preparedItems.push({
        slug,
        data: {
          name: product.title.trim(),
          sku,
          barcode,
          description,
          highlights,
          price: priceUsd,
          compareAtPrice: compareAtPriceUsd,
          category,
          compatibleModels,
          images: [supabaseImageUrl],
          stock,
          featured,
          rating,
          reviewCount,
        },
      });
    } catch (err) {
      failed += 1;
      console.error(`Failed preparing ${slug}:`, err);
    }
  });

  console.log(
    `Prepared ${preparedItems.length} products (${failed} image prep failures). Upserting into Supabase PostgreSQL...`
  );

  for (const item of preparedItems) {
    try {
      await prisma.product.upsert({
        where: { slug: item.slug },
        update: item.data,
        create: {
          slug: item.slug,
          ...item.data,
        },
      });
      processed += 1;
      if (processed % 50 === 0 || processed === preparedItems.length) {
        console.log(`Progress: ${processed}/${preparedItems.length} upserted...`);
      }
    } catch (err) {
      failed += 1;
      console.error(`Failed upserting ${item.slug}:`, err);
    }
  }

  const grouped = await prisma.product.groupBy({
    by: ["category"],
    _count: { category: true },
    orderBy: { category: "asc" },
  });

  const [missingSku, missingBarcode, nonSupabaseImgs] = await Promise.all([
    prisma.product.count({ where: { OR: [{ sku: null }, { sku: "" }] } }),
    prisma.product.count({
      where: { OR: [{ barcode: null }, { barcode: "" }] },
    }),
    prisma.product.count({
      where: { NOT: { images: { isEmpty: true } } },
    }),
  ]);

  const allImagesCheck = await prisma.product.findMany({
    select: { images: true },
  });
  const supabaseImgCount = allImagesCheck.filter((p) =>
    p.images[0]?.includes(".supabase.co/storage/")
  ).length;

  console.log("\n=== Import Summary ===");
  console.log(`Processed: ${processed} | Failed: ${failed}`);
  let total = 0;
  for (const row of grouped) {
    console.log(`${row.category}: ${row._count.category}`);
    total += row._count.category;
  }
  console.log(`TOTAL PRODUCTS IN DB: ${total}`);
  console.log(
    `Verification -> Missing SKU: ${missingSku} | Missing Barcode: ${missingBarcode} | Non-empty images: ${nonSupabaseImgs} | Supabase Storage hosted: ${supabaseImgCount}`
  );
}

main()
  .catch((err) => {
    console.error("Catalog sync failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
