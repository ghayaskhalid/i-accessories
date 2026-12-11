"use client";

import { useEffect, useMemo } from "react";
import { ArrowUpDown, Search, Smartphone, X } from "lucide-react";
import {
  SortOption,
  useCatalogFilter,
} from "@/components/CatalogFilterProvider";
import { ProductCard } from "@/components/ProductCard";
import { STORE_CONFIG } from "@/config/store";
import type { ProductDTO } from "@/types/store";

interface CatalogBrowserProps {
  initialProducts: ProductDTO[];
  initialCategory?: string;
  initialModel?: string;
  initialQuery?: string;
}

export function CatalogBrowser({
  initialProducts,
  initialCategory = "",
  initialModel = "",
  initialQuery = "",
}: CatalogBrowserProps) {
  const {
    category,
    model,
    query,
    sort,
    setCategory,
    setModel,
    setQuery,
    setSort,
    resetFilters,
  } = useCatalogFilter();

  // Sync URL query parameters on initial mount or deep link navigation
  useEffect(() => {
    if (initialCategory) setCategory(initialCategory);
  }, [initialCategory, setCategory]);

  useEffect(() => {
    if (initialModel) setModel(initialModel);
  }, [initialModel, setModel]);

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery, setQuery]);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    const list = initialProducts.filter((product) => {
      if (category && product.category !== category) return false;
      if (model && !product.compatibleModels.includes(model)) return false;
      if (qLower) {
        const hay = `${product.name} ${product.description} ${product.highlights.join(
          " "
        )} ${product.compatibleModels.join(" ")}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sort === "price-asc") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sort === "price-desc") {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sort === "rating-desc") {
      sorted.sort((a, b) => {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return b.reviewCount - a.reviewCount;
      });
    } else if (sort === "rating-asc") {
      sorted.sort((a, b) => {
        if (a.rating !== b.rating) return a.rating - b.rating;
        return a.reviewCount - b.reviewCount;
      });
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return sorted;
  }, [initialProducts, category, model, query, sort]);

  const hasFilters = Boolean(category || model || query);

  return (
    <div>
      {/* Interactive Filter & Sort Bar */}
      <div className="rounded-2xl border border-black/[0.08] bg-apple-surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategory("")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                category === ""
                  ? "bg-apple-ink text-white"
                  : "border border-black/[0.08] bg-white text-apple-secondary hover:border-black/20 hover:text-apple-ink"
              }`}
            >
              All ({initialProducts.length})
            </button>
            {STORE_CONFIG.categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() =>
                  setCategory(category === cat.slug ? "" : cat.slug)
                }
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  category === cat.slug
                    ? "bg-apple-ink text-white"
                    : "border border-black/[0.08] bg-white text-apple-secondary hover:border-black/20 hover:text-apple-ink"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Model Filter + Sort Controls */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative">
              <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-apple-secondary" />
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                aria-label="Filter by iPhone model"
                className="w-full appearance-none rounded-full border border-black/10 bg-white py-1.5 pl-8 pr-8 text-xs font-medium text-apple-ink outline-none transition focus:border-apple-blue sm:w-48"
              >
                <option value="">All iPhone Models</option>
                {STORE_CONFIG.iphoneModels.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-apple-secondary" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                aria-label="Sort products"
                className="w-full appearance-none rounded-full border border-black/10 bg-white py-1.5 pl-8 pr-8 text-xs font-medium text-apple-ink outline-none transition focus:border-apple-blue sm:w-48"
              >
                <option value="featured">Sort: Featured</option>
                <option value="rating-desc">Rating: High to Low</option>
                <option value="rating-asc">Rating: Low to High</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Status Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-apple-secondary">
            <span>
              Showing <strong className="font-semibold text-apple-ink">{filtered.length}</strong>{" "}
              {filtered.length === 1 ? "accessory" : "accessories"}
            </span>
            {query && (
              <span className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-2.5 py-0.5 text-[11px] text-apple-ink">
                <Search className="h-3 w-3 text-apple-muted" />
                &ldquo;{query}&rdquo;
              </span>
            )}
            {model && (
              <span className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-2.5 py-0.5 text-[11px] text-apple-ink">
                {model}
              </span>
            )}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-apple-blue transition hover:bg-white"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-black/[0.08] bg-apple-surface p-12 text-center">
          <p className="text-base font-semibold text-apple-ink">
            No matching accessories found
          </p>
          <p className="mt-1.5 text-sm text-apple-secondary">
            Try selecting a different iPhone model, category, or clearing your search query.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-full bg-apple-ink px-5 py-2 text-xs font-medium text-white transition hover:bg-neutral-800"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              activeModelFilter={model || undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
