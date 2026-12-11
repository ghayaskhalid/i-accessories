"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, getCategoryMeta } from "@/config/store";
import type { ProductDTO } from "@/types/store";

export function ProductDetailClient({ product }: { product: ProductDTO }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [activeImage, setActiveImage] = useState(0);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [modelError, setModelError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const categoryMeta = getCategoryMeta(product.category);
  const hasDiscount =
    product.compareAtPrice !== null && product.compareAtPrice > product.price;
  const savingsAmount = hasDiscount
    ? product.compareAtPrice! - product.price
    : 0;

  function validateModelSelection(): boolean {
    if (!selectedModel) {
      setModelError("Please select your iPhone model before adding to cart.");
      return false;
    }
    setModelError(null);
    return true;
  }

  function handleAddToCart() {
    if (product.stock <= 0) return;
    if (!validateModelSelection()) return;
    addItem(product, selectedModel, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  }

  function handleBuyNow() {
    if (product.stock <= 0) return;
    if (!validateModelSelection()) return;
    addItem(product, selectedModel, quantity);
    router.push("/checkout");
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      {/* Left: Multi-Image Gallery Viewer */}
      <div className="lg:col-span-7">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-black/[0.08] bg-apple-surface">
          <ProductImage
            src={product.images[activeImage] ?? product.images[0]}
            alt={product.name}
            category={product.category}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover transition-opacity duration-300"
          />
          {hasDiscount && (
            <div className="absolute left-4 top-4 rounded-full bg-apple-blue px-3.5 py-1 text-xs font-semibold text-white">
              Save {formatPrice(savingsAmount)}
            </div>
          )}
        </div>

        {product.images.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-3">
            {product.images.map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                onClick={() => setActiveImage(idx)}
                aria-label={`View image ${idx + 1} of ${product.name}`}
                className={`relative h-20 w-24 overflow-hidden rounded-2xl border bg-apple-surface transition-all ${
                  activeImage === idx
                    ? "border-apple-ink ring-2 ring-apple-ink/15"
                    : "border-black/[0.08] opacity-70 hover:opacity-100"
                }`}
              >
                <ProductImage
                  src={img}
                  alt={`${product.name} view ${idx + 1}`}
                  category={product.category}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: Specifications & Purchase Panel */}
      <div className="lg:col-span-5">
        <div className="rounded-3xl border border-black/[0.08] bg-white p-6 sm:p-8">
          {/* Category + Stock Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full border border-black/[0.08] bg-apple-surface px-3 py-1 text-[11px] font-medium text-apple-secondary">
              {categoryMeta?.label ?? product.category}
            </span>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
              <span
                className={`h-2 w-2 rounded-full ${
                  product.stock > 10
                    ? "bg-emerald-500"
                    : product.stock > 0
                    ? "bg-amber-500"
                    : "bg-rose-500"
                }`}
              />
              <span
                className={
                  product.stock > 0 ? "text-apple-ink" : "text-rose-600"
                }
              >
                {product.stock > 10
                  ? `In Stock (${product.stock} ready)`
                  : product.stock > 0
                  ? `Low Stock (${product.stock} left)`
                  : "Out of Stock"}
              </span>
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-apple-ink sm:text-3xl">
            {product.name}
          </h1>

          {/* Rating Summary */}
          <div className="mt-2.5 flex items-center gap-2">
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-3.5 w-3.5 ${
                    i < Math.round(product.rating)
                      ? "fill-amber-400 text-amber-400"
                      : "text-black/15"
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-semibold text-apple-ink">
              {product.rating.toFixed(1)}
            </span>
            <span className="text-xs text-apple-secondary">
              ({product.reviewCount} verified reviews)
            </span>
          </div>

          {/* Price */}
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-2xl font-semibold tracking-tight text-apple-ink">
              {formatPrice(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-apple-muted line-through">
                {formatPrice(product.compareAtPrice!)}
              </span>
            )}
          </div>

          {/* SKU & Barcode Metadata */}
          {(product.sku || product.barcode) && (
            <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-apple-secondary">
              {product.sku && (
                <span className="rounded-lg border border-black/[0.08] bg-apple-surface px-2.5 py-1">
                  SKU: <strong className="text-apple-ink">{product.sku}</strong>
                </span>
              )}
              {product.barcode && (
                <span className="rounded-lg border border-black/[0.08] bg-apple-surface px-2.5 py-1">
                  Barcode: <strong className="text-apple-ink">{product.barcode}</strong>
                </span>
              )}
            </div>
          )}

          {/* Full Description */}
          <p className="mt-4 text-sm leading-relaxed text-apple-secondary">
            {product.description}
          </p>

          {/* Required iPhone Model Selector Dropdown */}
          <div className="mt-6 border-t border-black/[0.08] pt-6">
            <label
              htmlFor="iphone-model-select"
              className="flex items-center justify-between text-xs font-semibold text-apple-ink"
            >
              <span>
                iPhone Model <span className="text-apple-blue">*</span>
              </span>
              <span className="font-normal text-apple-secondary">Required</span>
            </label>

            <div className="relative mt-2">
              <select
                id="iphone-model-select"
                required
                value={selectedModel}
                onChange={(e) => {
                  setSelectedModel(e.target.value);
                  if (e.target.value) setModelError(null);
                }}
                className={`w-full appearance-none rounded-xl border bg-apple-surface py-3 pl-4 pr-10 text-sm font-medium outline-none transition focus:bg-white ${
                  modelError
                    ? "border-rose-500 text-apple-ink"
                    : "border-black/10 text-apple-ink focus:border-apple-blue"
                }`}
              >
                <option value="" disabled>
                  Select your iPhone model...
                </option>
                {product.compatibleModels.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-apple-secondary" />
            </div>

            {modelError && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{modelError}</span>
              </p>
            )}
          </div>

          {/* Quantity Stepper + Add to Cart */}
          <div className="mt-5 flex items-center gap-3">
            <div className="inline-flex items-center rounded-full border border-black/10 bg-apple-surface px-1.5 py-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="rounded-full p-2 text-apple-secondary transition hover:bg-white hover:text-apple-ink"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[32px] text-center font-mono text-sm font-semibold text-apple-ink">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))
                }
                className="rounded-full p-2 text-apple-secondary transition hover:bg-white hover:text-apple-ink"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-apple-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Added to Cart</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={handleBuyNow}
            disabled={product.stock <= 0}
            className="mt-3 flex w-full items-center justify-center rounded-full border border-black/10 bg-white px-6 py-2.5 text-sm font-medium text-apple-ink transition hover:border-black/25 hover:bg-apple-surface disabled:cursor-not-allowed disabled:opacity-40"
          >
            Buy Now with Card
          </button>

          {/* Technical Highlights List */}
          <div className="mt-8 border-t border-black/[0.08] pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-apple-secondary">
              Technical Highlights
            </h2>
            <ul className="mt-3.5 space-y-2.5">
              {product.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-apple-ink"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-apple-blue" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Store Guarantees & Return Policy Summary */}
          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-black/[0.08] pt-6 text-[11px] text-apple-secondary">
            <div className="flex flex-col items-center rounded-xl bg-apple-surface p-2.5 text-center">
              <ShieldCheck className="h-4 w-4 text-apple-ink" />
              <span className="mt-1 font-medium text-apple-ink">Card &amp; PayPal</span>
            </div>
            <div className="flex flex-col items-center rounded-xl bg-apple-surface p-2.5 text-center">
              <Truck className="h-4 w-4 text-apple-ink" />
              <span className="mt-1 font-medium text-apple-ink">Free Shipping</span>
            </div>
            <Link
              href="/return-refund-policy"
              className="flex flex-col items-center rounded-xl bg-apple-surface p-2.5 text-center transition hover:bg-neutral-200/70"
            >
              <RotateCcw className="h-4 w-4 text-apple-ink" />
              <span className="mt-1 font-medium text-apple-ink">30-Day Return</span>
            </Link>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-apple-secondary">
            Eligible for a full USD refund or exchange within 30 days on unopened or defective items.{" "}
            <Link
              href="/return-refund-policy"
              className="font-medium text-apple-blue hover:underline"
            >
              Read Return &amp; Refund Policy →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
