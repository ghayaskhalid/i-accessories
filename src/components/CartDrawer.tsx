"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, STORE_CONFIG } from "@/config/store";

export function CartDrawer() {
  const {
    items,
    isOpen,
    totalItems,
    subtotal,
    shippingFee,
    total,
    amountToFreeShipping,
    freeShippingProgress,
    closeCart,
    updateQuantity,
    removeItem,
  } = useCart();

  if (!isOpen) return null;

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

        {/* Dynamic Free Shipping Progress Bar */}
        <div className="border-b border-black/[0.06] bg-apple-surface px-6 py-3.5">
          <div className="flex items-center gap-2 text-xs text-apple-secondary">
            <Truck className="h-4 w-4 shrink-0 text-apple-blue" />
            {items.length === 0 ? (
              <span>
                Free shipping on orders over{" "}
                <strong className="font-semibold text-apple-ink">
                  {formatPrice(STORE_CONFIG.shipping.freeShippingThreshold)}
                </strong>{" "}
                (otherwise {formatPrice(STORE_CONFIG.shipping.standardFee)} flat rate)
              </span>
            ) : amountToFreeShipping > 0 ? (
              <span>
                Add{" "}
                <strong className="font-semibold text-apple-ink">
                  {formatPrice(amountToFreeShipping)}
                </strong>{" "}
                more to unlock free shipping (flat{" "}
                {formatPrice(STORE_CONFIG.shipping.standardFee)})
              </span>
            ) : (
              <span className="font-medium text-emerald-700">
                Free tracked shipping unlocked ({STORE_CONFIG.shipping.estimatedDays})
              </span>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                amountToFreeShipping === 0 && items.length > 0
                  ? "bg-emerald-600"
                  : "bg-apple-blue"
              }`}
              style={{ width: `${freeShippingProgress}%` }}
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

        {/* Live Subtotal & Checkout Footer */}
        {items.length > 0 && (
          <div className="border-t border-black/[0.08] bg-apple-surface px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-apple-secondary">
                <span>Subtotal</span>
                <span className="font-semibold text-apple-ink">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-apple-secondary">
                <span>Shipping</span>
                <span className="font-medium text-apple-ink">
                  {shippingFee === 0 ? "FREE" : formatPrice(shippingFee)}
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
