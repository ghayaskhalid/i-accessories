"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Percent, Plus, Tag, Trash2 } from "lucide-react";
import { AdminNav } from "@/components/AdminNav";
import { formatPrice, STORE_CONFIG } from "@/config/store";
import type { DiscountCodeDTO, DiscountTypeValue } from "@/types/store";

export default function AdminDiscountsPage() {
  const [discounts, setDiscounts] = useState<DiscountCodeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  // Create form state
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<DiscountTypeValue>("PERCENT");
  const [value, setValue] = useState("10");
  const [minSubtotal, setMinSubtotal] = useState("");
  const [creating, setCreating] = useState(false);

  const loadDiscounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/discounts", { cache: "no-store" });
      const json = (await res.json()) as {
        error?: string;
        discounts?: DiscountCodeDTO[];
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to load discount codes");
      }
      setDiscounts(json.discounts ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load discounts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDiscounts();
  }, [loadDiscounts]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBanner(null);

    const parsedValue = parseFloat(value);
    const parsedMin = minSubtotal.trim() ? parseFloat(minSubtotal) : null;
    if (Number.isNaN(parsedValue) || parsedValue <= 0) {
      setError("Discount value must be positive.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admin/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          description: description.trim() || null,
          type,
          value: parsedValue,
          minSubtotal: parsedMin,
          active: true,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        discount?: DiscountCodeDTO;
      };
      if (!res.ok || !json.discount) {
        throw new Error(json.error ?? "Unable to create discount code");
      }
      setDiscounts((prev) => [json.discount!, ...prev]);
      setCode("");
      setDescription("");
      setValue("10");
      setMinSubtotal("");
      setBanner(`Created discount code ${json.discount.code}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create code");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(item: DiscountCodeDTO) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/discounts/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !item.active }),
      });
      const json = (await res.json()) as {
        error?: string;
        discount?: DiscountCodeDTO;
      };
      if (!res.ok || !json.discount) {
        throw new Error(json.error ?? "Failed to update status");
      }
      setDiscounts((prev) =>
        prev.map((d) => (d.id === item.id ? json.discount! : d))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function handleDelete(item: DiscountCodeDTO) {
    if (!window.confirm(`Delete discount code "${item.code}" permanently?`)) {
      return;
    }
    setError(null);
    try {
      const res = await fetch(`/api/admin/discounts/${item.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Delete failed");
      }
      setDiscounts((prev) => prev.filter((d) => d.id !== item.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  return (
    <div>
      <AdminNav />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-apple-blue">
              Promotions &amp; Shipping
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-apple-ink">
              Discounts &amp; Promo Codes
            </h1>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-700">
            Free Shipping Active Storewide ({formatPrice(STORE_CONFIG.shipping.standardFee)} fee)
          </div>
        </div>

        {/* Create New Promo Code Form */}
        <form
          onSubmit={handleCreate}
          className="mt-8 rounded-3xl border border-black/[0.08] bg-white p-6"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold text-apple-ink">
            <Plus className="h-4 w-4 text-apple-blue" />
            Create Customer Discount Code
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="block text-xs font-medium text-apple-ink">
                Promo Code *
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="SUMMER20"
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2 font-mono text-xs uppercase text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-apple-ink">
                Type *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as DiscountTypeValue)}
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2 text-xs font-medium text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
              >
                <option value="PERCENT">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (USD)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-apple-ink">
                {type === "PERCENT" ? "Percent Off (%) *" : "Amount Off ($) *"}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={type === "PERCENT" ? "95" : undefined}
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2 text-xs text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-apple-ink">
                Min Order Subtotal ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={minSubtotal}
                onChange={(e) => setMinSubtotal(e.target.value)}
                placeholder="Optional (e.g. 30)"
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2 text-xs text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-apple-ink">
                Note / Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Storewide promo"
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2 text-xs text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1.5 rounded-full bg-apple-ink px-5 py-2 text-xs font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
            >
              <Tag className="h-3.5 w-3.5" />
              <span>{creating ? "Saving..." : "Create Discount Code"}</span>
            </button>
          </div>
        </form>

        {banner && (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-700">
            {banner}
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Active & Inactive Promo Codes List */}
        {loading ? (
          <div className="mt-6 rounded-2xl border border-black/[0.08] bg-white p-12 text-center text-sm text-apple-secondary">
            Loading discount codes...
          </div>
        ) : discounts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-black/[0.08] bg-white p-12 text-center">
            <Percent className="mx-auto h-8 w-8 text-apple-muted" />
            <p className="mt-3 text-base font-semibold text-apple-ink">
              No discount codes yet
            </p>
            <p className="mt-1 text-xs text-apple-secondary">
              Create your first promo code above to offer instant customer discounts at checkout.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-3xl border border-black/[0.08] bg-white">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-black/[0.06] bg-apple-surface text-[11px] uppercase tracking-wider text-apple-secondary">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Code</th>
                  <th className="px-5 py-3.5 font-medium">Discount</th>
                  <th className="px-5 py-3.5 font-medium">Minimum</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {discounts.map((d) => (
                  <tr key={d.id} className="hover:bg-apple-subtle">
                    <td className="px-5 py-4">
                      <span className="rounded-lg border border-black/10 bg-apple-surface px-2.5 py-1 font-mono text-xs font-semibold text-apple-ink">
                        {d.code}
                      </span>
                      {d.description && (
                        <p className="mt-1 text-xs text-apple-secondary">
                          {d.description}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 font-semibold text-apple-ink">
                      {d.type === "PERCENT"
                        ? `${d.value}% OFF`
                        : `${formatPrice(d.value)} OFF`}
                    </td>
                    <td className="px-5 py-4 text-xs text-apple-secondary">
                      {d.minSubtotal !== null
                        ? formatPrice(d.minSubtotal)
                        : "No minimum"}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(d)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          d.active
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-black/5 text-apple-secondary hover:bg-black/10"
                        }`}
                      >
                        {d.active ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(d)}
                        className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
