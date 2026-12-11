"use client";

import Link from "next/link";
import { Check, Plus, Star } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, getCategoryMeta } from "@/config/store";
import type { ProductDTO } from "@/types/store";

function formatCompatibleSummary(models: string[], activeModel?: string): string {
  if (models.length === 0) return "Universal iPhone";
  if (activeModel && models.includes(activeModel)) {
    const others = models.length - 1;
    return others > 0
      ? `Fits ${activeModel} + ${others} more`
      : `Fits ${activeModel}`;
  }
  const preview = models.slice(0, 2).map((m) => m.replace("iPhone ", "")).join(", ");
  const remaining = models.length - 2;
  return remaining > 0
    ? `iPhone ${preview} +${remaining} more`
    : `iPhone ${preview}`;
}

export function ProductCard({
  product,
  activeModelFilter,
}: {
  product: ProductDTO;
  activeModelFilter?: string;
}) {
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const categoryMeta = getCategoryMeta(product.category);
  const hasDiscount =
    product.compareAtPrice !== null && product.compareAtPrice > product.price;
  const savingsPct = hasDiscount
    ? Math.round(
        ((product.compareAtPrice! - product.price) / product.compareAtPrice!) *
          100
      )
    : 0;

  const defaultModel =
    activeModelFilter && product.compatibleModels.includes(activeModelFilter)
      ? activeModelFilter
      : product.compatibleModels[0] ?? "iPhone 17 Pro";

  function handleQuickAdd() {
    if (product.stock <= 0) return;
    addItem(product, defaultModel, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-white transition-all duration-300 hover:border-black/20 hover:shadow-[0_12px_30px_-12px_rgba(0,0,0,0.12)]">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-apple-surface"
      >
        <ProductImage
          src={product.images[0]}
          alt={product.name}
          category={product.category}
          fill
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-black/10 bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-apple-ink backdrop-blur-sm">
            {categoryMeta?.label ?? product.category}
          </span>
          {hasDiscount && (
            <span className="rounded-full bg-apple-blue px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
              Save {savingsPct}%
            </span>
          )}
        </div>

        {product.stock <= 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-xs">
            <span className="rounded-full border border-black/10 bg-white px-3.5 py-1 text-xs font-medium text-apple-secondary">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link href={`/products/${product.slug}`} className="block">
          <h3 className="line-clamp-2 text-[15px] font-semibold tracking-tight text-apple-ink transition-colors group-hover:text-apple-blue">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1.5 text-xs text-apple-secondary">
          {formatCompatibleSummary(product.compatibleModels, activeModelFilter)}
        </p>

        <div className="mt-2 flex items-center gap-1.5 text-xs">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-apple-ink">
            {product.rating.toFixed(1)}
          </span>
          <span className="text-[11px] text-apple-muted">
            ({product.reviewCount})
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold tracking-tight text-apple-ink">
              {formatPrice(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-apple-muted line-through">
                {formatPrice(product.compareAtPrice!)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={product.stock <= 0}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-apple-ink px-3.5 py-2 text-xs font-medium text-white transition-all hover:bg-neutral-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
