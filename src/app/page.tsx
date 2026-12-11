import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Lock,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { HeroSpotlightStage } from "@/components/HeroSpotlightStage";
import { RandomProductMarquee } from "@/components/RandomProductMarquee";
import { SetupNotice } from "@/components/SetupNotice";
import { STORE_CONFIG } from "@/config/store";
import { getProducts } from "@/lib/products";
import type { ProductDTO } from "@/types/store";

export const dynamic = "force-dynamic";

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickMarqueeAndSpotlight(products: ProductDTO[]) {
  const inStockWithImages = products.filter(
    (p) => p.stock > 0 && p.images.length > 0
  );
  const pool = inStockWithImages.length > 0 ? inStockWithImages : products;

  const marqueeProducts = shuffleArray(pool).slice(0, 16);

  // Pick a balanced rotating spotlight across categories so every category shines
  const spotlightSet: ProductDTO[] = [];
  const usedIds = new Set<string>();
  const shuffledPool = shuffleArray(pool);

  for (const cat of STORE_CONFIG.categories) {
    const match =
      shuffledPool.find(
        (p) => p.category === cat.slug && p.featured && !usedIds.has(p.id)
      ) ??
      shuffledPool.find((p) => p.category === cat.slug && !usedIds.has(p.id));
    if (match) {
      spotlightSet.push(match);
      usedIds.add(match.id);
    }
  }

  for (const item of shuffledPool) {
    if (spotlightSet.length >= 10) break;
    if (!usedIds.has(item.id)) {
      spotlightSet.push(item);
      usedIds.add(item.id);
    }
  }

  return {
    marqueeProducts,
    spotlightProducts: shuffleArray(spotlightSet),
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; model?: string; q?: string }>;
}) {
  const params = await searchParams;
  const { products, dbConnected } = await getProducts();
  const { marqueeProducts, spotlightProducts } =
    pickMarqueeAndSpotlight(products);

  return (
    <div>
      {/* Moving Tier for Random Products at Top */}
      <RandomProductMarquee products={marqueeProducts} />

      {/* Clean Apple-Ecosystem Minimalist Hero Section */}
      <section className="border-b border-black/[0.06] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-apple-surface px-3.5 py-1 text-xs font-medium text-apple-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-apple-blue" />
                <span>Essential Gear for iPhone, iPad &amp; Mac</span>
              </p>

              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-apple-ink sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                Every accessory.{" "}
                <span className="text-apple-secondary">
                  One curated store.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-apple-secondary sm:text-lg">
                {STORE_CONFIG.brandDescription}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 rounded-full bg-apple-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-neutral-800"
                >
                  Shop Collection
                  <ArrowDown className="h-4 w-4" />
                </a>
                <Link
                  href="/products?category=CHARGERS"
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-6 py-3 text-sm font-medium text-apple-ink transition hover:border-black/25 hover:bg-apple-surface"
                >
                  Explore Chargers &amp; Power Banks
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {/* Minimalist Storefront Value Props */}
              <div className="mt-12 grid grid-cols-3 gap-6 border-t border-black/[0.08] pt-8">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-apple-blue" />
                  <div>
                    <p className="text-xs font-semibold text-apple-ink">
                      {products.length > 0 ? `${products.length}+ Essentials` : "7 Categories"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-apple-secondary">
                      iPhone, iPad, Mac &amp; Audio
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-apple-blue" />
                  <div>
                    <p className="text-xs font-semibold text-apple-ink">
                      Free Shipping ($0.00)
                    </p>
                    <p className="mt-0.5 text-[11px] text-apple-secondary">
                      Waived fee + {STORE_CONFIG.returnWindowDays}-day returns
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-apple-blue" />
                  <div>
                    <p className="text-xs font-semibold text-apple-ink">
                      Secure USD Checkout
                    </p>
                    <p className="mt-0.5 text-[11px] text-apple-secondary">
                      PayPal &amp; card protection
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Rotating Hero Spotlight Stage */}
            <div className="lg:col-span-6">
              <HeroSpotlightStage products={spotlightProducts} />
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section with Simultaneous Filter & Sort Bar */}
      <section
        id="catalog"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-apple-blue">
              {STORE_CONFIG.storeName} Lineup
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-apple-ink sm:text-3xl">
              Shop All Accessories
            </h2>
          </div>
          <p className="text-sm text-apple-secondary">
            Filter by category, device model, price, and customer rating.
          </p>
        </div>

        {!dbConnected || products.length === 0 ? (
          <SetupNotice dbConnected={dbConnected} />
        ) : (
          <CatalogBrowser
            initialProducts={products}
            initialCategory={params.category ?? ""}
            initialModel={params.model ?? ""}
            initialQuery={params.q ?? ""}
          />
        )}
      </section>
    </div>
  );
}
