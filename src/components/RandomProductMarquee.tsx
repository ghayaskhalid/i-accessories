"use client";

import Link from "next/link";
import { Sparkles, Star } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, getCategoryMeta } from "@/config/store";
import type { ProductDTO } from "@/types/store";

export function RandomProductMarquee({
  products,
}: {
  products: ProductDTO[];
}) {
  if (products.length === 0) return null;

  // Duplicate list twice for seamless -50% infinite loop
  const loopItems = [...products, ...products];

  return (
    <section
      aria-label="Trending accessories ticker"
      className="marquee-tier-wrap overflow-hidden border-b border-black/[0.06] bg-apple-surface/80"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 pt-2.5 sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-apple-blue">
          <Sparkles className="h-3 w-3" />
          Live Catalog Spotlight
        </span>
        <span className="text-[11px] text-apple-muted">
          Hover any item to pause · Click to view specs
        </span>
      </div>

      <div className="py-2.5">
        <div className="animate-marquee-tier gap-3 px-3">
          {loopItems.map((product, idx) => {
            const cat = getCategoryMeta(product.category);
            return (
              <Link
                key={`${product.id}-${idx}`}
                href={`/products/${product.slug}`}
                className="group flex w-64 shrink-0 items-center gap-3 rounded-2xl border border-black/[0.08] bg-white p-2.5 transition hover:border-black/25 hover:shadow-sm"
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-black/[0.06] bg-apple-surface">
                  <ProductImage
                    src={product.images[0]}
                    alt={product.name}
                    category={product.category}
                    fill
                    sizes="48px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-medium uppercase tracking-wide text-apple-secondary">
                    {cat?.shortLabel ?? product.category}
                  </p>
                  <p className="truncate text-xs font-semibold text-apple-ink group-hover:text-apple-blue">
                    {product.name}
                  </p>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-apple-ink">
                      {formatPrice(product.price)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[11px] text-apple-secondary">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {product.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
