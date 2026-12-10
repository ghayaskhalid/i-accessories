"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent } from "react";
import { Search, ShoppingBag, Smartphone, X } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { useCatalogFilter } from "@/components/CatalogFilterProvider";
import { formatPrice, STORE_CONFIG } from "@/config/store";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems, openCart } = useCart();
  const { category, query, setCategory, setQuery } = useCatalogFilter();

  const isCatalogPage = pathname === "/" || pathname === "/products";

  function handleCategoryClick(slug: string) {
    setCategory(slug);
    if (pathname === "/") {
      const el = document.getElementById("catalog");
      el?.scrollIntoView({ behavior: "smooth" });
    } else if (pathname === "/products") {
      // Already filtering live on /products
    } else {
      const target = slug ? `/?category=${encodeURIComponent(slug)}#catalog` : "/#catalog";
      router.push(target);
    }
  }

  function handleSearchChange(value: string) {
    setQuery(value);
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    if (pathname === "/") {
      const el = document.getElementById("catalog");
      el?.scrollIntoView({ behavior: "smooth" });
    } else if (pathname !== "/products") {
      const qParam = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
      router.push(`/${qParam}#catalog`);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.08] bg-white/85 backdrop-blur-xl">
      {/* Subtle Apple-style top bar */}
      <div className="border-b border-black/[0.05] bg-apple-surface px-4 py-1.5 text-center text-[11px] font-medium text-apple-secondary">
        <span>
          Free tracked shipping on orders over{" "}
          <strong className="font-semibold text-apple-ink">
            {formatPrice(STORE_CONFIG.shipping.freeShippingThreshold)}
          </strong>{" "}
          · {STORE_CONFIG.returnWindowDays}-day returns · Built exclusively for iPhone
        </span>
      </div>

      {/* Main Sticky Header */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href="/"
          onClick={() => {
            setCategory("");
            setQuery("");
          }}
          className="flex shrink-0 items-center gap-2 text-apple-ink transition-opacity hover:opacity-80"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 bg-apple-surface text-apple-ink">
            <Smartphone className="h-4 w-4" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-apple-ink">
            {STORE_CONFIG.storeName}
          </span>
        </Link>

        {/* Category Filter Links */}
        <nav
          aria-label="Category filters"
          className="hidden items-center gap-1 lg:flex"
        >
          <button
            type="button"
            onClick={() => handleCategoryClick("")}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              isCatalogPage && category === ""
                ? "bg-apple-ink text-white"
                : "text-apple-secondary hover:bg-apple-surface hover:text-apple-ink"
            }`}
          >
            All
          </button>
          {STORE_CONFIG.categories.map((cat) => {
            const active = isCatalogPage && category === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => handleCategoryClick(cat.slug)}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-apple-ink text-white"
                    : "text-apple-secondary hover:bg-apple-surface hover:text-apple-ink"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </nav>

        {/* Live Search + Actions */}
        <div className="flex flex-1 items-center justify-end gap-2.5 sm:gap-3 lg:flex-initial">
          <form
            onSubmit={handleSearchSubmit}
            className="relative w-full max-w-[200px] sm:max-w-[240px]"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-apple-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search accessories..."
              aria-label="Search accessories"
              className="w-full rounded-full border border-black/10 bg-apple-surface py-1.5 pl-8 pr-7 text-xs text-apple-ink placeholder:text-apple-muted outline-none transition focus:border-apple-blue focus:bg-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-apple-muted hover:text-apple-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          <Link
            href="/track-order"
            className="hidden rounded-full px-3 py-1.5 text-xs font-medium text-apple-secondary transition hover:bg-apple-surface hover:text-apple-ink sm:inline-flex"
          >
            Track Order
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-apple-ink transition hover:border-black/25 hover:bg-apple-surface"
            aria-label="Open shopping cart"
          >
            <ShoppingBag className="h-4 w-4 text-apple-ink" />
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-apple-ink px-1.5 font-mono text-[11px] font-semibold text-white">
              {totalItems}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Category Scroll Row */}
      <div className="border-t border-black/[0.05] bg-white/95 px-4 py-2 lg:hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => handleCategoryClick("")}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              isCatalogPage && category === ""
                ? "bg-apple-ink text-white"
                : "bg-apple-surface text-apple-secondary"
            }`}
          >
            All
          </button>
          {STORE_CONFIG.categories.map((cat) => {
            const active = isCatalogPage && category === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => handleCategoryClick(cat.slug)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-apple-ink text-white"
                    : "bg-apple-surface text-apple-secondary"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
