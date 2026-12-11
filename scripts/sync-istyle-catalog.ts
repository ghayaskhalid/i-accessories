import fs from "node:fs";
import path from "node:path";
import { Category, PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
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

const prisma = new PrismaClient();

const BUCKET_NAME = "product-images";
const SOURCE_COLLECTION_URL =
  "https://istyle.ae/collections/iphone-accessories/products.json";

interface ShopifyVariant {
  id: number;
  title: string;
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

function extractDescriptionAndHighlights(
  product: ShopifyProduct,
  category: Category
): { description: string; highlights: string[] } {
  const rawHtml = product.body_html ?? "";

  // Extract <li> bullets if present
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
    `${product.title} engineered by ${
      product.vendor || STORE_CONFIG.storeName
    } for reliable everyday iPhone performance.`;

  if (description.length < 30) {
    description = `${product.title} — precision iPhone accessory crafted by ${
      product.vendor || STORE_CONFIG.storeName
    } with full Apple ecosystem compatibility and ${
      STORE_CONFIG.warrantyYears
    }-year warranty.`;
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
        "Precision-molded iPhone chassis fit with tactile button covers",
        "Raised screen and camera bezel guards against surface scratches",
        "Compatible with MagSafe and Qi2 wireless charging pads",
      ],
      SCREEN_PROTECTORS: [
        "9H hardened aluminosilicate glass resists keys and everyday grit",
        "Oleophobic nano-coating reduces fingerprints and smudges",
        "Case-friendly edge profile works seamlessly with iPhone bumpers",
      ],
      CHARGERS: [
        "USB-C Power Delivery optimized for rapid iPhone fast charging",
        "Built-in multi-protect surge, over-voltage, and thermal control",
        "Compact travel-ready housing engineered for daily carry",
      ],
      CABLES: [
        "Reinforced strain-relief collars built for thousands of bend cycles",
        "Supports high-speed iPhone charging and reliable data sync",
        "Tangle-resistant outer jacket for desk, travel, or CarPlay use",
      ],
      MAGSAFE: [
        "Precision magnetic alignment snaps securely to MagSafe iPhones",
        "Delivers efficient wireless power for desk, travel, or bedside",
        "Integrated temperature and foreign-object safety protection",
      ],
      AUDIO: [
        "Balanced acoustic drivers tuned for crisp vocals and deep bass",
        "Built-in remote and microphone for clear calls and Siri access",
        "Seamless plug-and-play or wireless pairing with iPhone",
      ],
      WALLETS_ACCESSORIES: [
        "Precision-engineered everyday carry accessory built for iPhone",
        "Durable premium materials tested for daily pocket and travel wear",
        "Compact lightweight form factor with secure magnetic or mount fit",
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

  // Skip gift bags, AppleCare/insurance plans, flash drives, HDMI adapters, and iPhone 18 unreleased placeholders
  if (
    titleLower.includes("gift bag") ||
    titleLower.includes("istylecare") ||
    typeLower.includes("istylecare") ||
    titleLower.includes("flash drive") ||
    titleLower.includes("dual drive") ||
    titleLower.includes("to hdmi") ||
    titleLower.includes("iphone 18") ||
    titleLower.includes("kids")
  ) {
    return true;
  }

  return false;
}

function mapCategory(product: ShopifyProduct): Category | null {
  const title = product.title.toLowerCase();
  const type = (product.product_type || "").toLowerCase();
  const tags = (product.tags || []).map((t) => t.toLowerCase());
  const hay = `${title} ${type} ${tags.join(" ")}`;

  if (
    title.includes("screen protector") ||
    title.includes("tempered glass") ||
    title.includes("lens protector") ||
    tags.includes("phonecare") ||
    tags.includes("protection")
  ) {
    return Category.SCREEN_PROTECTORS;
  }

  if (
    title.includes("earpods") ||
    title.includes("airpods") ||
    title.includes("headphone") ||
    title.includes("earphone") ||
    title.includes("soundform") ||
    title.includes("audio + charge") ||
    tags.includes("music accessories")
  ) {
    return Category.AUDIO;
  }

  if (
    title.includes("wallet") ||
    title.includes("card holder") ||
    title.includes("airtag") ||
    title.includes("secure holder") ||
    title.includes("telepod") ||
    title.includes("tripod") ||
    title.includes("phone holder") ||
    title.includes("lanyard") ||
    tags.includes("airtag & accessories") ||
    tags.includes("tripods")
  ) {
    return Category.WALLETS_ACCESSORIES;
  }

  if (
    title.includes("case") ||
    title.includes("bumper") ||
    tags.includes("iphone cases")
  ) {
    return Category.CASES;
  }

  if (
    title.includes("powerbank") ||
    title.includes("power bank") ||
    title.includes("wireless") ||
    title.includes("magsafe charger") ||
    title.includes("magnetic charger") ||
    title.includes("3-in-1") ||
    title.includes("2-in-1") ||
    tags.includes("power banks") ||
    tags.includes("wireless car chargers")
  ) {
    return Category.MAGSAFE;
  }

  if (
    title.includes("cable") ||
    /\busb-c to\b|\blightning to\b|\btype c to\b/i.test(title)
  ) {
    return Category.CABLES;
  }

  if (
    title.includes("adapter") ||
    title.includes("charger") ||
    tags.includes("adapters") ||
    tags.includes("wall chargers")
  ) {
    return Category.CHARGERS;
  }

  if (hay.includes("magsafe")) {
    return Category.MAGSAFE;
  }

  return null;
}

function extractCompatibleModels(
  product: ShopifyProduct,
  category: Category
): string[] {
  const text = `${product.title} ${stripHtml(product.body_html ?? "")}`.toLowerCase();
  const matched = STORE_CONFIG.iphoneModels.filter((model) =>
    text.includes(model.toLowerCase())
  );

  if (matched.length > 0) {
    return [...matched];
  }

  // Universal accessories support the full lineup
  if (
    category === Category.CHARGERS ||
    category === Category.CABLES ||
    category === Category.MAGSAFE ||
    category === Category.AUDIO ||
    category === Category.WALLETS_ACCESSORIES
  ) {
    return [...STORE_CONFIG.iphoneModels];
  }

  // Fallback for unspecified case/screen protector titles
  return ["iPhone 17 Pro Max", "iPhone 17 Pro", "iPhone 16 Pro Max", "iPhone 16 Pro"];
}

function convertAedToCleanUsd(aedAmount: number): number {
  const usd = Math.max(9.99, Math.round(aedAmount * 0.2723) - 0.01);
  return Number(usd.toFixed(2));
}

function cleanSlug(handle: string, title: string): string {
  const base = (handle || title)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base.slice(0, 90);
}

async function uploadImageToSupabase(
  supabaseUrl: string,
  serviceRoleKey: string,
  imageUrl: string,
  slug: string
): Promise<string> {
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const normalizedUrl = imageUrl.includes("?")
    ? `${imageUrl}&width=1200`
    : `${imageUrl}?width=1200`;

  const imgRes = await fetch(normalizedUrl, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  if (!imgRes.ok) {
    throw new Error(`Image download failed (${imgRes.status}) for ${slug}`);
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
    throw new Error(`Supabase upload failed for ${slug}: ${uploadError.message}`);
  }

  const { data: publicData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(objectPath);

  return publicData.publicUrl;
}

async function ensurePublicBucket(
  supabaseUrl: string,
  serviceRoleKey: string
) {
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: buckets } = await supabase.storage.listBuckets();
  if (!buckets?.some((b) => b.name === BUCKET_NAME)) {
    await supabase.storage.createBucket(BUCKET_NAME, {
      public: true,
      fileSizeLimit: 5 * 1024 * 1024,
    });
  }
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env"
    );
  }

  await ensurePublicBucket(supabaseUrl, serviceRoleKey);

  // Fetch pages 1..4 so we have ample candidates across all 7 categories
  const fetched: ShopifyProduct[] = [];
  for (const page of [1, 2, 3, 4]) {
    const res = await fetch(`${SOURCE_COLLECTION_URL}?limit=50&page=${page}`, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!res.ok) break;
    const data = (await res.json()) as { products?: ShopifyProduct[] };
    if (!data.products || data.products.length === 0) break;
    fetched.push(...data.products);
  }

  console.log(`Fetched ${fetched.length} products from istyle.ae`);

  // Target balanced selection (~40 products across all 7 categories)
  const categoryCaps: Record<Category, number> = {
    CASES: 9,
    SCREEN_PROTECTORS: 6,
    CHARGERS: 6,
    CABLES: 6,
    MAGSAFE: 6,
    AUDIO: 5,
    WALLETS_ACCESSORIES: 5,
  };
  const selectedCounts: Record<Category, number> = {
    CASES: 0,
    SCREEN_PROTECTORS: 0,
    CHARGERS: 0,
    CABLES: 0,
    MAGSAFE: 0,
    AUDIO: 0,
    WALLETS_ACCESSORIES: 0,
  };

  const seenSlugs = new Set<string>();
  const candidates: Array<{ product: ShopifyProduct; category: Category; slug: string }> = [];

  for (const product of fetched) {
    if (shouldSkipProduct(product)) continue;
    const category = mapCategory(product);
    if (!category) continue;
    if (selectedCounts[category] >= categoryCaps[category]) continue;

    const slug = cleanSlug(product.handle, product.title);
    if (!slug || seenSlugs.has(slug)) continue;

    seenSlugs.add(slug);
    selectedCounts[category] += 1;
    candidates.push({ product, category, slug });
  }

  console.log(
    `Selected ${candidates.length} products for import across categories:`,
    selectedCounts
  );

  let upserted = 0;
  for (let i = 0; i < candidates.length; i++) {
    const { product, category, slug } = candidates[i];
    const primaryVariant =
      product.variants.find((v) => v.available) ?? product.variants[0];
    const aedPrice = parseFloat(primaryVariant.price);
    if (Number.isNaN(aedPrice) || aedPrice <= 0) continue;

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

    const compatibleModels = extractCompatibleModels(product, category);
    const { description, highlights } = extractDescriptionAndHighlights(
      product,
      category
    );

    const supabaseImageUrl = await uploadImageToSupabase(
      supabaseUrl,
      serviceRoleKey,
      product.images[0].src,
      slug
    );

    // Deterministic varied stock (15..65) and mark top 2 per category as featured
    const stock = 18 + ((i * 7) % 45);
    const featured = product.tags.includes("customer-favorite") && i < 16;

    await prisma.product.upsert({
      where: { slug },
      update: {
        name: product.title.trim(),
        description,
        highlights,
        price: priceUsd,
        compareAtPrice: compareAtPriceUsd,
        category,
        compatibleModels,
        images: [supabaseImageUrl],
        stock,
        featured,
      },
      create: {
        name: product.title.trim(),
        slug,
        description,
        highlights,
        price: priceUsd,
        compareAtPrice: compareAtPriceUsd,
        category,
        compatibleModels,
        images: [supabaseImageUrl],
        stock,
        featured,
      },
    });

    upserted += 1;
    console.log(
      `[${upserted}/${candidates.length}] ${category} | $${priceUsd} | ${product.title}`
    );
  }

  const grouped = await prisma.product.groupBy({
    by: ["category"],
    _count: { category: true },
    orderBy: { category: "asc" },
  });

  console.log("\n=== Final Supabase Product Table Breakdown ===");
  let total = 0;
  for (const row of grouped) {
    console.log(`${row.category}: ${row._count.category}`);
    total += row._count.category;
  }
  console.log(`TOTAL PRODUCTS IN DB: ${total}`);
}

main()
  .catch((err) => {
    console.error("Catalog sync failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
