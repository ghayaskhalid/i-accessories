import Link from "next/link";
import { ArrowDown, ArrowRight, Magnet, ShieldCheck, Zap } from "lucide-react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { ProductImage } from "@/components/ProductImage";
import { SetupNotice } from "@/components/SetupNotice";
import { formatPrice, STORE_CONFIG } from "@/config/store";
import { getProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; model?: string; q?: string }>;
}) {
  const params = await searchParams;
  const { products, dbConnected } = await getProducts();
  const heroProduct = products.find((p) => p.featured) ?? products[0];

  return (
    <div>
      {/* Clean Apple-Inspired Hero Section */}
      <section className="border-b border-black/[0.06] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-apple-surface px-3.5 py-1 text-xs font-medium text-apple-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-apple-blue" />
                <span>Designed for iPhone 17, 16, 15 &amp; 14 Series</span>
              </p>

              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-apple-ink sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                Precision protection.{" "}
                <span className="text-apple-secondary">
                  Effortless Qi2 power.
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

              {/* Minimalist Hardware Highlights */}
              <div className="mt-12 grid grid-cols-3 gap-6 border-t border-black/[0.08] pt-8">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-apple-blue" />
                  <div>
                    <p className="text-xs font-semibold text-apple-ink">
                      600D Aramid &amp; Sapphire
                    </p>
                    <p className="mt-0.5 text-[11px] text-apple-secondary">
                      Drop &amp; scratch armor
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Magnet className="mt-0.5 h-4 w-4 shrink-0 text-apple-blue" />
                  <div>
                    <p className="text-xs font-semibold text-apple-ink">
                      15W Qi2 MagSafe
                    </p>
                    <p className="mt-0.5 text-[11px] text-apple-secondary">
                      N52H magnetic lock
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Zap className="mt-0.5 h-4 w-4 shrink-0 text-apple-blue" />
                  <div>
                    <p className="text-xs font-semibold text-apple-ink">
                      GaN Fast Charge
                    </p>
                    <p className="mt-0.5 text-[11px] text-apple-secondary">
                      Cooler, compact PD
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Feature Stage */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-black/[0.08] bg-apple-surface p-4 sm:p-6">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-white">
                  <ProductImage
                    src={
                      heroProduct?.images[0] ??
                      "https://images.unsplash.com/photo-1615790166084-59ace2ae5ba2?auto=format&fit=crop&w=1200&q=85"
                    }
                    alt={
                      heroProduct?.name ??
                      `${STORE_CONFIG.storeName} Flagship Series`
                    }
                    category={heroProduct?.category ?? "CASES"}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
                <div className="mt-4 flex items-center justify-between gap-4 px-1">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-apple-secondary">
                      Flagship Pick
                    </p>
                    <p className="truncate text-sm font-semibold text-apple-ink">
                      {heroProduct?.name ??
                        "Apex 600D Kevlar Aramid MagSafe Case"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-sm font-semibold text-apple-ink">
                      {heroProduct ? formatPrice(heroProduct.price) : "$69.00"}
                    </span>
                    <Link
                      href={
                        heroProduct
                          ? `/products/${heroProduct.slug}`
                          : "#catalog"
                      }
                      className="rounded-full bg-apple-ink px-4 py-1.5 text-xs font-medium text-white transition hover:bg-neutral-800"
                    >
                      View
                    </Link>
                  </div>
                </div>
              </div>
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
              Shop iPhone Accessories
            </h2>
          </div>
          <p className="text-sm text-apple-secondary">
            Filter by category and iPhone model for guaranteed fit.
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
