"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import {
  CheckCircle2,
  MapPin,
  Package,
  PackageSearch,
  Search,
  Truck,
} from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, STORE_CONFIG } from "@/config/store";
import type { OrderDTO, OrderStatusType } from "@/types/store";

const STATUS_BADGE: Record<OrderStatusType, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-700",
  SHIPPED: "border-sky-200 bg-sky-50 text-sky-700",
  CANCELLED: "border-rose-200 bg-rose-50 text-rose-700",
};

const STATUS_STEPS: OrderStatusType[] = ["PENDING", "PAID", "SHIPPED"];

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!orderNumber.trim() || !email.trim()) {
      setError(
        "Enter both your order number (e.g., ORD-1001) and checkout email."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders?orderNumber=${encodeURIComponent(
          orderNumber.trim()
        )}&email=${encodeURIComponent(email.trim())}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        error?: string;
        order?: OrderDTO;
      };
      if (!res.ok || !data.order) {
        setOrder(null);
        throw new Error(
          data.error ?? "No order matched that order number and email."
        );
      }
      setOrder(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order lookup failed");
    } finally {
      setLoading(false);
    }
  }

  const activeStepIndex =
    order && order.status !== "CANCELLED"
      ? STATUS_STEPS.indexOf(order.status)
      : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      {/* Lookup Card */}
      <div className="mx-auto max-w-xl rounded-3xl border border-black/[0.08] bg-white p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-black/[0.08] bg-apple-surface text-apple-ink">
          <PackageSearch className="h-6 w-6" />
        </div>

        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-apple-ink">
          Track Your Order
        </h1>
        <p className="mt-2 text-sm text-apple-secondary">
          Enter your {STORE_CONFIG.storeName} order number and checkout email to check live fulfillment status—no account required.
        </p>

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleLookup} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="track-order-number"
              className="block text-xs font-medium text-apple-ink"
            >
              Order Number
            </label>
            <input
              id="track-order-number"
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="ORD-1001"
              className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 font-mono text-sm text-apple-ink placeholder:text-apple-muted outline-none transition focus:border-apple-blue focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="track-email"
              className="block text-xs font-medium text-apple-ink"
            >
              Email Address
            </label>
            <input
              id="track-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink placeholder:text-apple-muted outline-none transition focus:border-apple-blue focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-apple-ink px-5 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? "Checking Status..." : "Track Order"}</span>
          </button>
        </form>
      </div>

      {/* Live Order Result */}
      {order && (
        <div className="mt-10 rounded-3xl border border-black/[0.08] bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-black/[0.08] pb-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono text-xs text-apple-secondary">
                Placed {new Date(order.createdAt).toLocaleString()}
              </p>
              <h2 className="mt-1 font-mono text-2xl font-semibold text-apple-ink">
                {order.orderNumber}
              </h2>
            </div>

            <span
              className={`inline-flex self-start rounded-full border px-3.5 py-1 font-mono text-xs font-semibold ${
                STATUS_BADGE[order.status]
              }`}
            >
              {order.status}
            </span>
          </div>

          {/* Fulfillment Progress Bar */}
          {order.status !== "CANCELLED" ? (
            <div className="mt-6 grid grid-cols-3 gap-3">
              {STATUS_STEPS.map((step, idx) => {
                const completed = idx <= activeStepIndex;
                return (
                  <div
                    key={step}
                    className={`rounded-2xl border p-3.5 transition ${
                      completed
                        ? "border-apple-blue/30 bg-apple-surface"
                        : "border-black/[0.06] bg-white opacity-60"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className={`h-4 w-4 ${
                          completed ? "text-apple-blue" : "text-apple-muted"
                        }`}
                      />
                      <span className="font-mono text-xs font-semibold text-apple-ink">
                        {step}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
              This order was cancelled. Contact{" "}
              <a
                href={`mailto:${STORE_CONFIG.supportEmail}`}
                className="font-medium underline"
              >
                {STORE_CONFIG.supportEmail}
              </a>{" "}
              if you need assistance.
            </div>
          )}

          {/* Tracking & Shipping Info */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-black/[0.06] bg-apple-surface p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-apple-secondary">
                <MapPin className="h-3.5 w-3.5 text-apple-blue" />
                <span>Shipping Address</span>
              </div>
              <div className="mt-2 text-sm text-apple-secondary">
                <p className="font-semibold text-apple-ink">
                  {order.shippingAddress.fullName}
                </p>
                {order.shippingAddress.phone && (
                  <p className="font-mono text-xs">
                    {order.shippingAddress.phone}
                  </p>
                )}
                <p>{order.shippingAddress.line1}</p>
                {order.shippingAddress.line2 && (
                  <p>{order.shippingAddress.line2}</p>
                )}
                <p>
                  {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                  {order.shippingAddress.postalCode}
                </p>
                <p>{order.shippingAddress.country}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-black/[0.06] bg-apple-surface p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-apple-secondary">
                <Truck className="h-3.5 w-3.5 text-apple-blue" />
                <span>Shipment &amp; Payment</span>
              </div>
              <div className="mt-2 space-y-1.5 text-sm text-apple-secondary">
                <p>
                  PayPal ID:{" "}
                  <span className="font-mono text-xs text-apple-ink">
                    {order.paypalOrderId}
                  </span>
                </p>
                <p>
                  Carrier Tracking:{" "}
                  <span className="font-mono text-xs font-semibold text-apple-ink">
                    {order.trackingNumber || "Assigned when shipped"}
                  </span>
                </p>
                <p>
                  Delivery Window:{" "}
                  <span className="text-apple-ink">
                    {STORE_CONFIG.shipping.estimatedDays}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Itemized Products */}
          <div className="mt-8">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-apple-secondary">
              <Package className="h-3.5 w-3.5 text-apple-blue" />
              <span>Items in This Order</span>
            </h3>
            <ul className="mt-3 divide-y divide-black/[0.06] rounded-2xl border border-black/[0.08]">
              {order.items.map((item, idx) => (
                <li
                  key={`${item.productId}-${item.selectedModel}-${idx}`}
                  className="flex items-center gap-4 p-4"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-black/[0.06] bg-apple-surface">
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.slug}`}
                      className="text-sm font-semibold text-apple-ink hover:text-apple-blue"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-apple-secondary">
                      {item.selectedModel} · Qty {item.quantity} ×{" "}
                      {formatPrice(item.unitPrice)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-apple-ink">
                    {formatPrice(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-6 border-t border-black/[0.08] pt-4 text-sm">
            <span className="text-apple-secondary">
              Subtotal:{" "}
              <strong className="text-apple-ink">
                {formatPrice(order.subtotal)}
              </strong>
            </span>
            {order.discountAmount > 0 && (
              <span className="text-emerald-700">
                Discount
                {order.discountCode ? ` (${order.discountCode})` : ""}:{" "}
                <strong>-{formatPrice(order.discountAmount)}</strong>
              </span>
            )}
            <span className="text-apple-secondary">
              Shipping:{" "}
              <strong className="text-apple-ink">
                {order.shippingFee === 0 ? "FREE" : formatPrice(order.shippingFee)}
              </strong>
            </span>
            <span className="text-base font-semibold text-apple-ink">
              Total: {formatPrice(order.totalAmount)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
