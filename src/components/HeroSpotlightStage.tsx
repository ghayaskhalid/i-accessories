"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Star,
} from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, getCategoryMeta } from "@/config/store";
import type { ProductDTO } from "@/types/store";

const ROTATION_INTERVAL_MS = 4500;

export function HeroSpotlightStage({
  products,
}: {
  products: ProductDTO[];
}) {
  const { addItem } = useCart();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const count = products.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;
  const current = count > 0 ? products[safeIndex] : null;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, ROTATION_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (!current) return null;

  const categoryMeta = getCategoryMeta(current.category);
  const hasDiscount =
    current.compareAtPrice !== null && current.compareAtPrice > current.price;
  const defaultModel = current.compatibleModels[0] ?? "Universal Fit";

  function handleQuickAdd() {
    if (!current || current.stock <= 0) return;
    addItem(current, defaultModel, 1);
    setJustAddedId(current.id);
    window.setTimeout(() => setJustAddedId(null), 1400);
  }

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="overflow-hidden rounded-3xl border border-black/[0.08] bg-apple-surface p-4 sm:p-6"
    >
      {/* Top Stage Header */}
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-apple-blue animate-pulse" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-apple-secondary">
            {categoryMeta?.label ?? "Spotlight Pick"}
          </span>
        </div>

        {count > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev - 1 + count) % count)
              }
              aria-label="Previous spotlight product"
              className="rounded-full border border-black/10 bg-white p-1.5 text-apple-ink transition hover:bg-apple-subtle"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[36px] text-center font-mono text-[11px] text-apple-secondary">
              {safeIndex + 1}/{count}
            </span>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % count)}
              aria-label="Next spotlight product"
              className="rounded-full border border-black/10 bg-white p-1.5 text-apple-ink transition hover:bg-apple-subtle"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Stage Image */}
      <Link
        href={`/products/${current.slug}`}
        className="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-white"
      >
        <ProductImage
          key={current.id}
          src={current.images[0]}
          alt={current.name}
          category={current.category}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        {hasDiscount && (
          <span className="absolute left-3 top-3 rounded-full bg-apple-blue px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
            Save{" "}
            {Math.round(
              ((current.compareAtPrice! - current.price) /
                current.compareAtPrice!) *
                100
            )}
            %
          </span>
        )}
      </Link>

      {/* Stage Details & Quick Actions */}
      <div className="mt-4 flex flex-col justify-between gap-4 px-1 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-apple-ink">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {current.rating.toFixed(1)}
            </span>
            <span className="text-[11px] text-apple-secondary">
              ({current.reviewCount} reviews)
            </span>
            <span className="text-[11px] text-apple-muted">·</span>
            <span className="truncate font-mono text-[11px] text-apple-secondary">
              {defaultModel}
            </span>
          </div>

          <Link
            href={`/products/${current.slug}`}
            className="mt-1 block truncate text-sm font-semibold text-apple-ink transition-colors hover:text-apple-blue sm:text-base"
          >
            {current.name}
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <div className="text-right">
            <span className="block text-base font-semibold text-apple-ink">
              {formatPrice(current.price)}
            </span>
            {hasDiscount && (
              <span className="block text-[11px] text-apple-muted line-through">
                {formatPrice(current.compareAtPrice!)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={current.stock <= 0}
            className="inline-flex items-center gap-1 rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-medium text-apple-ink transition hover:bg-apple-subtle disabled:opacity-40"
          >
            {justAddedId === current.id ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </>
            )}
          </button>

          <Link
            href={`/products/${current.slug}`}
            className="rounded-full bg-apple-ink px-4 py-2 text-xs font-medium text-white transition hover:bg-neutral-800"
          >
            View
          </Link>
        </div>
      </div>

      {/* Dot Indicators */}
      {count > 1 && (
        <div className="mt-4 flex items-center justify-center gap-1.5">
          {products.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Show ${p.name}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeIndex
                  ? "w-5 bg-apple-ink"
                  : "w-1.5 bg-black/15 hover:bg-black/30"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
