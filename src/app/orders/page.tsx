"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { PackageSearch, Search } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";

export default function OrdersLookupPage() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!orderNumber.trim() || !email.trim()) {
      setError("Enter both your order number (e.g., ORD-1001) and email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders?orderNumber=${encodeURIComponent(
          orderNumber.trim()
        )}&email=${encodeURIComponent(email.trim())}`
      );
      const data = (await res.json()) as {
        error?: string;
        order?: { orderNumber: string };
      };
      if (!res.ok || !data.order) {
        throw new Error(data.error ?? "Order not found");
      }
      router.push(`/orders/${data.order.orderNumber}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order lookup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-black/[0.08] bg-white p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-black/[0.08] bg-apple-surface text-apple-ink">
          <PackageSearch className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-apple-ink">
          Track Your Order
        </h1>
        <p className="mt-2 text-sm text-apple-secondary">
          Enter your {STORE_CONFIG.storeName} order number and checkout email to view real-time status and receipt details.
        </p>

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleLookup} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-apple-ink">
              Order Number
            </label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="ORD-1001"
              className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 font-mono text-sm text-apple-ink placeholder:text-apple-muted outline-none transition focus:border-apple-blue focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-apple-ink">
              Email Address
            </label>
            <input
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
            <span>{loading ? "Locating..." : "Look Up Order"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
