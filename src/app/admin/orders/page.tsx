"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Check,
  MapPin,
  RefreshCw,
  Search,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { AdminNav } from "@/components/AdminNav";
import { formatPrice } from "@/config/store";
import type { OrderDTO, OrderStatusType } from "@/types/store";

const STATUS_FILTERS: Array<"ALL" | OrderStatusType> = [
  "ALL",
  "PENDING",
  "PAID",
  "SHIPPED",
  "CANCELLED",
];

const STATUS_BADGE: Record<OrderStatusType, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-700",
  SHIPPED: "border-sky-200 bg-sky-50 text-sky-700",
  CANCELLED: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatusType>(
    "ALL"
  );
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  // Modal state for marking an order SHIPPED with optional trackingNumber
  const [shipModalOrder, setShipModalOrder] = useState<OrderDTO | null>(null);
  const [trackingDraft, setTrackingDraft] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (query.trim()) params.set("q", query.trim());

      const res = await fetch(`/api/admin/orders?${params.toString()}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as {
        error?: string;
        orders?: OrderDTO[];
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to load orders");
      }
      setOrders(json.orders ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, query]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function applyStatusUpdate(
    orderId: string,
    newStatus: OrderStatusType,
    trackingNumber?: string
  ) {
    setSavingId(orderId);
    setSavedId(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          ...(trackingNumber !== undefined ? { trackingNumber } : {}),
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        order?: OrderDTO;
      };
      if (!res.ok || !json.order) {
        throw new Error(json.error ?? "Failed to update order status");
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? json.order! : o))
      );
      setSavedId(orderId);
      setTimeout(() => setSavedId(null), 1800);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update order status"
      );
    } finally {
      setSavingId(null);
    }
  }

  function handleStatusSelect(order: OrderDTO, newStatus: OrderStatusType) {
    if (newStatus === "SHIPPED") {
      setShipModalOrder(order);
      setTrackingDraft(order.trackingNumber ?? "");
      return;
    }
    applyStatusUpdate(order.id, newStatus);
  }

  async function handleConfirmShip(e: FormEvent) {
    e.preventDefault();
    if (!shipModalOrder) return;
    const targetOrder = shipModalOrder;
    setShipModalOrder(null);
    await applyStatusUpdate(targetOrder.id, "SHIPPED", trackingDraft);
  }

  async function handleDeleteOrder(order: OrderDTO) {
    if (
      !window.confirm(
        `Delete order ${order.orderNumber} permanently? This cannot be undone.`
      )
    ) {
      return;
    }

    setError(null);
    setSavingId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to delete order");
      }
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete order");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <AdminNav />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-apple-blue">
              Fulfillment
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-apple-ink">
              Orders Management
            </h1>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            className="inline-flex items-center gap-1.5 self-start rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-apple-ink transition hover:bg-apple-surface"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        {/* Search & Status Filter Bar */}
        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-black/[0.08] bg-apple-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  statusFilter === st
                    ? "bg-apple-ink text-white"
                    : "border border-black/[0.08] bg-white text-apple-secondary hover:text-apple-ink"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-apple-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order #, email, PayPal ID..."
              className="w-full rounded-full border border-black/10 bg-white py-2 pl-9 pr-3 text-xs text-apple-ink placeholder:text-apple-muted outline-none focus:border-apple-blue"
            />
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Orders List */}
        {loading ? (
          <div className="mt-8 rounded-2xl border border-black/[0.08] bg-white p-12 text-center text-sm text-apple-secondary">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-black/[0.08] bg-white p-12 text-center">
            <ShoppingCart className="mx-auto h-8 w-8 text-apple-muted" />
            <p className="mt-3 text-base font-semibold text-apple-ink">
              No matching orders
            </p>
            <p className="mt-1 text-xs text-apple-secondary">
              Try changing your status filter or search query.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-3xl border border-black/[0.08] bg-white p-6"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-black/[0.06] pb-4 lg:flex-row lg:items-center">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-base font-semibold text-apple-ink">
                      {order.orderNumber}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                        STATUS_BADGE[order.status]
                      }`}
                    >
                      {order.status}
                    </span>
                    <span className="font-mono text-xs text-apple-secondary">
                      PayPal: {order.paypalOrderId}
                    </span>
                    {order.trackingNumber && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 font-mono text-[11px] text-sky-700">
                        <Truck className="h-3 w-3" />
                        {order.trackingNumber}
                      </span>
                    )}
                    <span className="text-xs text-apple-muted">
                      {new Date(order.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <label
                      htmlFor={`status-${order.id}`}
                      className="text-xs font-medium text-apple-secondary"
                    >
                      Status:
                    </label>
                    <select
                      id={`status-${order.id}`}
                      value={order.status}
                      disabled={savingId === order.id}
                      onChange={(e) =>
                        handleStatusSelect(
                          order,
                          e.target.value as OrderStatusType
                        )
                      }
                      className="rounded-full border border-black/15 bg-apple-surface px-3.5 py-1.5 font-mono text-xs font-medium text-apple-ink outline-none focus:border-apple-blue"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="PAID">PAID</option>
                      <option value="SHIPPED">SHIPPED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                    {savedId === order.id && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <Check className="h-3.5 w-3.5" />
                        Saved
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={savingId === order.id}
                      onClick={() => handleDeleteOrder(order)}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-6 lg:grid-cols-12">
                  {/* Customer & Shipping */}
                  <div className="rounded-2xl bg-apple-surface p-4 lg:col-span-4">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-apple-secondary">
                      <MapPin className="h-3.5 w-3.5 text-apple-blue" />
                      Customer &amp; Shipping
                    </p>
                    <div className="mt-2 text-xs leading-relaxed text-apple-secondary">
                      <p className="font-semibold text-apple-ink">
                        {order.customerName}
                      </p>
                      <p>{order.customerEmail}</p>
                      {order.shippingAddress.phone && (
                        <p className="font-mono">
                          {order.shippingAddress.phone}
                        </p>
                      )}
                      <p className="mt-1.5">{order.shippingAddress.line1}</p>
                      {order.shippingAddress.line2 && (
                        <p>{order.shippingAddress.line2}</p>
                      )}
                      <p>
                        {order.shippingAddress.city},{" "}
                        {order.shippingAddress.state}{" "}
                        {order.shippingAddress.postalCode}
                      </p>
                      <p>{order.shippingAddress.country}</p>
                    </div>
                  </div>

                  {/* Itemized Products */}
                  <div className="lg:col-span-8">
                    <div className="overflow-hidden rounded-2xl border border-black/[0.06]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-apple-surface text-[11px] uppercase tracking-wider text-apple-secondary">
                          <tr>
                            <th className="px-4 py-2.5 font-medium">Product</th>
                            <th className="px-4 py-2.5 font-medium">Model</th>
                            <th className="px-4 py-2.5 font-medium text-right">
                              Qty
                            </th>
                            <th className="px-4 py-2.5 font-medium text-right">
                              Total
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.06]">
                          {order.items.map((item, idx) => (
                            <tr key={`${item.productId}-${idx}`}>
                              <td className="px-4 py-2.5 font-medium text-apple-ink">
                                {item.name}
                              </td>
                              <td className="px-4 py-2.5 text-apple-secondary">
                                {item.selectedModel}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-apple-ink">
                                {item.quantity}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono font-semibold text-apple-ink">
                                {formatPrice(item.lineTotal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-end gap-6 text-xs text-apple-secondary">
                      <span>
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
                      <span>
                        Shipping:{" "}
                        <strong className="text-apple-ink">
                          {order.shippingFee === 0
                            ? "FREE"
                            : formatPrice(order.shippingFee)}
                        </strong>
                      </span>
                      <span className="text-sm font-semibold text-apple-ink">
                        Total Paid: {formatPrice(order.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mark Shipped Modal with Optional Tracking Number */}
      {shipModalOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-black/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/[0.08] pb-3.5">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-apple-blue" />
                <h2 className="text-base font-semibold text-apple-ink">
                  Mark {shipModalOrder.orderNumber} as Shipped
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShipModalOrder(null)}
                className="rounded-full p-1 text-apple-secondary hover:bg-apple-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmShip} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="modal-tracking-number"
                  className="block text-xs font-medium text-apple-ink"
                >
                  Carrier Tracking Number (Optional)
                </label>
                <input
                  id="modal-tracking-number"
                  type="text"
                  autoFocus
                  value={trackingDraft}
                  onChange={(e) => setTrackingDraft(e.target.value)}
                  placeholder="e.g., 1Z999AA10123456784"
                  className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 font-mono text-sm text-apple-ink placeholder:text-apple-muted outline-none focus:border-apple-blue focus:bg-white"
                />
                <p className="mt-1.5 text-[11px] text-apple-secondary">
                  An automated Shipping Update email will be sent to{" "}
                  <strong className="text-apple-ink">
                    {shipModalOrder.customerEmail}
                  </strong>{" "}
                  if Resend is configured.
                </p>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShipModalOrder(null)}
                  className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-apple-ink hover:bg-apple-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-apple-ink px-5 py-2 text-xs font-medium text-white transition hover:bg-neutral-800"
                >
                  Confirm Shipped
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
