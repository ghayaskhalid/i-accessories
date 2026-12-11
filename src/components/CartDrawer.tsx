"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, STORE_CONFIG } from "@/config/store";

export function CartDrawer() {
  const {
    items,
    isOpen,
    totalItems,
    subtotal,
    appliedDiscount,
    discountAmount,
    promoError,
    applyingPromo,
    shippingFee,
    total,
    closeCart,
    updateQuantity,
    removeItem,
    applyPromoCode,
    removePromoCode,
  } = useCart();

  const [promoInput, setPromoInput] = useState("");

  if (!isOpen) return null;

  async function handleApplyPromo(e: FormEvent) {
    e.preventDefault();
    const ok = await applyPromoCode(promoInput);
    if (ok) {
      setPromoInput("");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
    >
      <div className="absolute inset-0" onClick={closeCart} />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-black/10 bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-black/[0.08] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-apple-ink" />
            <h2 className="text-base font-semibold tracking-tight text-apple-ink">
              Your Cart
            </h2>
            <span className="rounded-full bg-apple-surface px-2 py-0.5 font-mono text-xs text-apple-secondary">
              {totalItems}
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="rounded-full p-1.5 text-apple-secondary transition hover:bg-apple-surface hover:text-apple-ink"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Waived Banner */}
        <div className="border-b border-black/[0.06] bg-apple-surface px-6 py-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
            <Truck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Shipping fee waived — Free tracked shipping ({STORE_CONFIG.shipping.estimatedDays}) on every order
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: items.length > 0 ? "100%" : "0%" }}
            />
          </div>
        </div>

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-black/[0.08] bg-apple-surface">
                <ShoppingBag className="h-6 w-6 text-apple-secondary" />
              </div>
              <p className="mt-4 text-base font-semibold text-apple-ink">
                Your cart is empty
              </p>
              <p className="mt-1 max-w-xs text-xs text-apple-secondary">
                Explore precision iPhone cases, sapphire glass, Qi2 stands, and GaN chargers.
              </p>
              <Link
                href="/#catalog"
                onClick={closeCart}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-apple-ink px-5 py-2.5 text-xs font-medium text-white transition hover:bg-neutral-800"
              >
                Shop Accessories
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="space-y-3.5">
              {items.map((item) => {
                const atStockLimit = item.quantity >= item.stock;
                return (
                  <li
                    key={`${item.productId}-${item.selectedModel}`}
                    className="flex gap-4 rounded-2xl border border-black/[0.08] bg-white p-3.5"
                  >
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-black/[0.06] bg-apple-surface">
                      <ProductImage
                        src={item.image}
                        alt={item.name}
                        category={item.category}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={closeCart}
                            className="line-clamp-1 text-sm font-semibold text-apple-ink hover:text-apple-blue"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              removeItem(item.productId, item.selectedModel)
                            }
                            className="text-apple-muted transition hover:text-rose-600"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-0.5 text-xs text-apple-secondary">
                          {item.selectedModel}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-apple-muted">
                          {formatPrice(item.price)} each
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center rounded-full border border-black/10 bg-apple-surface">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  item.selectedModel,
                                  item.quantity - 1
                                )
                              }
                              className="rounded-full p-1.5 text-apple-secondary transition hover:bg-white hover:text-apple-ink"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[24px] text-center font-mono text-xs font-medium text-apple-ink">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={atStockLimit}
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  item.selectedModel,
                                  item.quantity + 1
                                )
                              }
                              className="rounded-full p-1.5 text-apple-secondary transition hover:bg-white hover:text-apple-ink disabled:cursor-not-allowed disabled:opacity-35"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          {atStockLimit && (
                            <span className="text-[10px] font-medium text-amber-700">
                              Max stock
                            </span>
                          )}
                        </div>

                        <span className="text-sm font-semibold text-apple-ink">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Live Subtotal, Promo Code & Checkout Footer */}
        {items.length > 0 && (
          <div className="border-t border-black/[0.08] bg-apple-surface px-6 py-5">
            {/* Promo Code Form */}
            {!appliedDiscount ? (
              <form onSubmit={handleApplyPromo} className="mb-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-apple-muted" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Discount code (e.g. WELCOME10)"
                      className="w-full rounded-full border border-black/10 bg-white py-2 pl-8 pr-3 font-mono text-xs uppercase text-apple-ink placeholder:normal-case placeholder:font-sans placeholder:text-apple-muted outline-none focus:border-apple-blue"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={applyingPromo}
                    className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-medium text-apple-ink transition hover:bg-apple-subtle disabled:opacity-50"
                  >
                    {applyingPromo ? "..." : "Apply"}
                  </button>
                </div>
                {promoError && (
                  <p className="mt-1.5 text-[11px] text-rose-600">
                    {promoError}
                  </p>
                )}
              </form>
            ) : (
              <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                <div className="flex items-center gap-1.5 font-medium text-emerald-800">
                  <Tag className="h-3.5 w-3.5" />
                  <span className="font-mono font-semibold">
                    {appliedDiscount.code}
                  </span>
                  <span>applied</span>
                </div>
                <button
                  type="button"
                  onClick={removePromoCode}
                  className="text-[11px] font-medium text-emerald-700 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-apple-secondary">
                <span>Subtotal</span>
                <span className="font-semibold text-apple-ink">
                  {formatPrice(subtotal)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    Discount
                    {appliedDiscount ? ` (${appliedDiscount.code})` : ""}
                  </span>
                  <span className="font-semibold">
                    -{formatPrice(discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-apple-secondary">
                <span>Shipping</span>
                <span className="font-medium text-emerald-700">
                  {shippingFee === 0 ? "FREE ($0.00)" : formatPrice(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-black/[0.08] pt-2.5 text-base font-semibold text-apple-ink">
                <span>Estimated Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={closeCart}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-apple-ink px-5 py-3 text-sm font-medium text-white transition hover:bg-neutral-800"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
