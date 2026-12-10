import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Box,
  DollarSign,
  PackageCheck,
  ShoppingCart,
} from "lucide-react";
import { AdminNav } from "@/components/AdminNav";
import { SetupNotice } from "@/components/SetupNotice";
import { formatPrice, STORE_CONFIG } from "@/config/store";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div>
        <AdminNav />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <SetupNotice dbConnected={false} />
        </div>
      </div>
    );
  }

  const [orders, products] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.product.findMany({
      orderBy: { stock: "asc" },
    }),
  ]);

  const paidRevenue = orders
    .filter((o) => o.status === "PAID" || o.status === "SHIPPED")
    .reduce((sum, o) => sum + Number(o.totalAmount), 0);

  const readyToShipCount = orders.filter((o) => o.status === "PAID").length;
  const lowStockProducts = products.filter((p) => p.stock <= 10);

  return (
    <div>
      <AdminNav />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-apple-blue">
              {STORE_CONFIG.storeName} Operations
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-apple-ink">
              Store Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-apple-ink transition hover:bg-apple-surface"
            >
              Manage Orders
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1.5 rounded-full bg-apple-ink px-4 py-2 text-xs font-medium text-white transition hover:bg-neutral-800"
            >
              Manage Products
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between text-apple-secondary">
              <span className="text-xs font-medium">Paid Revenue</span>
              <DollarSign className="h-4 w-4 text-apple-blue" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-apple-ink">
              {formatPrice(paidRevenue)}
            </p>
            <p className="mt-1 text-[11px] text-apple-secondary">
              Across PAID &amp; SHIPPED orders
            </p>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between text-apple-secondary">
              <span className="text-xs font-medium">Ready to Ship</span>
              <PackageCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-apple-ink">
              {readyToShipCount}
            </p>
            <p className="mt-1 text-[11px] text-apple-secondary">
              {orders.length} total orders recorded
            </p>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between text-apple-secondary">
              <span className="text-xs font-medium">Active Catalog</span>
              <Box className="h-4 w-4 text-apple-ink" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-apple-ink">
              {products.length}
            </p>
            <p className="mt-1 text-[11px] text-apple-secondary">
              {products.filter((p) => p.featured).length} featured items
            </p>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between text-apple-secondary">
              <span className="text-xs font-medium">Low Stock Alerts</span>
              <AlertTriangle
                className={`h-4 w-4 ${
                  lowStockProducts.length > 0
                    ? "text-amber-600"
                    : "text-emerald-600"
                }`}
              />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-apple-ink">
              {lowStockProducts.length}
            </p>
            <p className="mt-1 text-[11px] text-apple-secondary">
              Products with ≤ 10 units left
            </p>
          </div>
        </div>

        {/* Two Column Summary */}
        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          {/* Recent Orders */}
          <div className="rounded-3xl border border-black/[0.08] bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-apple-ink">
                <ShoppingCart className="h-4 w-4 text-apple-blue" />
                Recent Orders
              </h2>
              <Link
                href="/admin/orders"
                className="text-xs font-medium text-apple-blue hover:underline"
              >
                View all →
              </Link>
            </div>

            {orders.length === 0 ? (
              <p className="mt-6 text-sm text-apple-secondary">
                No orders placed yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-black/[0.06]">
                {orders.slice(0, 5).map((order) => (
                  <li
                    key={order.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold text-apple-ink">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-apple-secondary">
                        {order.customerName} · {order.customerEmail}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-apple-ink">
                        {formatPrice(Number(order.totalAmount))}
                      </p>
                      <span className="font-mono text-[10px] font-medium text-apple-secondary">
                        {order.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Low Stock Watchlist */}
          <div className="rounded-3xl border border-black/[0.08] bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-apple-ink">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Inventory Watchlist
              </h2>
              <Link
                href="/admin/products"
                className="text-xs font-medium text-apple-blue hover:underline"
              >
                Adjust stock →
              </Link>
            </div>

            {products.length === 0 ? (
              <p className="mt-6 text-sm text-apple-secondary">
                No products in catalog.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-black/[0.06]">
                {products.slice(0, 5).map((product) => (
                  <li
                    key={product.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <p className="line-clamp-1 font-medium text-apple-ink">
                      {product.name}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                        product.stock <= 10
                          ? "bg-amber-50 text-amber-700"
                          : "bg-apple-surface text-apple-ink"
                      }`}
                    >
                      {product.stock} in stock
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
