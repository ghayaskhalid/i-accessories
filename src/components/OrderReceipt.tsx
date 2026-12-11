import Link from "next/link";
import { ArrowRight, CheckCircle2, MapPin, Package } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, STORE_CONFIG } from "@/config/store";
import type { OrderDTO } from "@/types/store";

const STATUS_BADGE: Record<string, string> = {
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-700",
  SHIPPED: "border-sky-200 bg-sky-50 text-sky-700",
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  CANCELLED: "border-rose-200 bg-rose-50 text-rose-700",
};

export function OrderReceipt({
  order,
  transactionId,
}: {
  order: OrderDTO;
  transactionId?: string;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-black/[0.08] bg-white p-6 sm:p-10">
        <div className="flex flex-col justify-between gap-4 border-b border-black/[0.08] pb-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <span className="font-mono text-xs tracking-wider text-apple-secondary">
                {STORE_CONFIG.storeName} Order Confirmation
              </span>
              <h1 className="mt-1 font-mono text-2xl font-semibold text-apple-ink">
                {order.orderNumber}
              </h1>
              <p className="mt-1 text-sm text-apple-secondary">
                Receipt for{" "}
                <span className="font-medium text-apple-ink">
                  {order.customerEmail}
                </span>
              </p>
            </div>
          </div>

          <span
            className={`inline-flex self-start rounded-full border px-3.5 py-1 font-mono text-xs font-semibold ${
              STATUS_BADGE[order.status] ?? STATUS_BADGE.PENDING
            }`}
          >
            {order.status}
          </span>
        </div>

        {/* Metadata Grid */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/[0.06] bg-apple-surface p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-apple-secondary">
              <MapPin className="h-3.5 w-3.5 text-apple-blue" />
              <span>Shipping To</span>
            </div>
            <div className="mt-2 text-sm text-apple-secondary">
              <p className="font-semibold text-apple-ink">
                {order.shippingAddress.fullName}
              </p>
              {order.shippingAddress.phone && (
                <p className="font-mono text-xs text-apple-secondary">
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
              <Package className="h-3.5 w-3.5 text-apple-blue" />
              <span>PayPal Transaction Details</span>
            </div>
            <div className="mt-2 space-y-1.5 text-sm text-apple-secondary">
              <p>
                PayPal Order ID:{" "}
                <span className="font-mono text-xs text-apple-ink">
                  {order.paypalOrderId}
                </span>
              </p>
              {transactionId && (
                <p>
                  Capture Transaction ID:{" "}
                  <span className="font-mono text-xs text-apple-ink">
                    {transactionId}
                  </span>
                </p>
              )}
              {order.trackingNumber && (
                <p>
                  Carrier Tracking:{" "}
                  <span className="font-mono text-xs font-semibold text-apple-ink">
                    {order.trackingNumber}
                  </span>
                </p>
              )}
              <p>
                Placed:{" "}
                <span className="font-mono text-xs text-apple-ink">
                  {new Date(order.createdAt).toLocaleString()}
                </span>
              </p>
              <p>
                Estimated Delivery:{" "}
                <span className="font-medium text-apple-ink">
                  {STORE_CONFIG.shipping.estimatedDays}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-apple-secondary">
            Itemized Receipt
          </h2>
          <ul className="mt-4 divide-y divide-black/[0.06] rounded-2xl border border-black/[0.08] bg-white">
            {order.items.map((item, idx) => (
              <li
                key={`${item.productId}-${item.selectedModel}-${idx}`}
                className="flex items-center gap-4 p-4"
              >
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-black/[0.06] bg-apple-surface">
                  <ProductImage
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="64px"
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
                  <p className="mt-0.5 text-xs text-apple-secondary">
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

        {/* Totals */}
        <div className="mt-6 space-y-2 border-t border-black/[0.08] pt-5 text-sm">
          <div className="flex justify-between text-apple-secondary">
            <span>Subtotal</span>
            <span className="font-medium text-apple-ink">
              {formatPrice(order.subtotal)}
            </span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>
                Discount{order.discountCode ? ` (${order.discountCode})` : ""}
              </span>
              <span className="font-medium">
                -{formatPrice(order.discountAmount)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-apple-secondary">
            <span>Shipping</span>
            <span className="font-medium text-apple-ink">
              {order.shippingFee === 0 ? "FREE" : formatPrice(order.shippingFee)}
            </span>
          </div>
          <div className="flex justify-between border-t border-black/[0.08] pt-3 text-base font-semibold text-apple-ink">
            <span>Total Paid</span>
            <span>{formatPrice(order.totalAmount)}</span>
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <Link
            href="/#catalog"
            className="inline-flex items-center gap-2 rounded-full bg-apple-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-neutral-800"
          >
            Continue Shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
