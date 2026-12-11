"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Check,
  Edit3,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AdminNav } from "@/components/AdminNav";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, STORE_CONFIG } from "@/config/store";
import type { ProductCategory, ProductDTO } from "@/types/store";

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

interface ProductFormState {
  name: string;
  slug: string;
  sku: string;
  barcode: string;
  description: string;
  highlightsText: string;
  price: string;
  compareAtPrice: string;
  category: ProductCategory;
  compatibleModels: string[];
  images: string[];
  stock: string;
  featured: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  slug: "",
  sku: "",
  barcode: "",
  description: "",
  highlightsText: "",
  price: "",
  compareAtPrice: "",
  category: "CASES",
  compatibleModels: [...STORE_CONFIG.iphoneModels],
  images: [],
  stock: "25",
  featured: false,
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Inline stock tracking
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [stockSavingId, setStockSavingId] = useState<string | null>(null);
  const [stockSavedId, setStockSavedId] = useState<string | null>(null);

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      const json = (await res.json()) as {
        error?: string;
        products?: ProductDTO[];
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to load products");
      }
      const list = json.products ?? [];
      setProducts(list);
      const drafts: Record<string, string> = {};
      for (const p of list) {
        drafts[p.id] = String(p.stock);
      }
      setStockDrafts(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function openCreateForm() {
    setEditingId(null);
    setSlugLocked(false);
    setForm(EMPTY_FORM);
    setManualImageUrl("");
    setFormError(null);
    setFormOpen(true);
  }

  function openEditForm(product: ProductDTO) {
    setEditingId(product.id);
    setSlugLocked(true);
    setForm({
      name: product.name,
      slug: product.slug,
      sku: product.sku ?? "",
      barcode: product.barcode ?? "",
      description: product.description,
      highlightsText: product.highlights.join("\n"),
      price: String(product.price),
      compareAtPrice:
        product.compareAtPrice !== null ? String(product.compareAtPrice) : "",
      category: product.category,
      compatibleModels: product.compatibleModels,
      images: product.images,
      stock: String(product.stock),
      featured: product.featured,
    });
    setManualImageUrl("");
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSaveStock(productId: string) {
    const raw = stockDrafts[productId];
    const parsedStock = parseInt(raw ?? "0", 10);
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      setError("Stock must be 0 or greater.");
      return;
    }

    setStockSavingId(productId);
    setStockSavedId(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: parsedStock }),
      });
      const json = (await res.json()) as {
        error?: string;
        product?: ProductDTO;
      };
      if (!res.ok || !json.product) {
        throw new Error(json.error ?? "Failed to update stock");
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? json.product! : p))
      );
      setStockSavedId(productId);
      setTimeout(() => setStockSavedId(null), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update stock");
    } finally {
      setStockSavingId(null);
    }
  }

  async function handleDeleteProduct(product: ProductDTO) {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return;

    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to delete product");
      }
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete product");
    }
  }

  async function handleFileUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setFormError(null);
    setUploading(true);

    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const json = (await res.json()) as { error?: string; url?: string };
        if (!res.ok || !json.url) {
          throw new Error(json.error ?? "Image upload failed");
        }
        uploadedUrls.push(json.url);
      }

      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls],
      }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function handleAddManualUrl() {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, trimmed],
    }));
    setManualImageUrl("");
  }

  function toggleModel(modelName: string) {
    setForm((prev) => {
      const exists = prev.compatibleModels.includes(modelName);
      return {
        ...prev,
        compatibleModels: exists
          ? prev.compatibleModels.filter((m) => m !== modelName)
          : [...prev.compatibleModels, modelName],
      };
    });
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const highlights = form.highlightsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const price = parseFloat(form.price);
    const compareAtPrice = form.compareAtPrice.trim()
      ? parseFloat(form.compareAtPrice)
      : null;
    const stock = parseInt(form.stock, 10);

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      sku: form.sku.trim() || null,
      barcode: form.barcode.trim() || null,
      description: form.description.trim(),
      highlights,
      price,
      compareAtPrice,
      category: form.category,
      compatibleModels: form.compatibleModels,
      images: form.images,
      stock,
      featured: form.featured,
    };

    setSavingForm(true);
    try {
      const endpoint = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await res.json()) as {
        error?: string;
        product?: ProductDTO;
      };

      if (!res.ok || !json.product) {
        throw new Error(json.error ?? "Failed to save product");
      }

      if (editingId) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? json.product! : p))
        );
      } else {
        setProducts((prev) => [json.product!, ...prev]);
      }

      setStockDrafts((prev) => ({
        ...prev,
        [json.product!.id]: String(json.product!.stock),
      }));
      setFormOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save product"
      );
    } finally {
      setSavingForm(false);
    }
  }

  return (
    <div>
      <AdminNav />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-apple-blue">
              Catalog &amp; Media
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-apple-ink">
              Products Management
            </h1>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 self-start rounded-full bg-apple-ink px-5 py-2.5 text-xs font-medium text-white transition hover:bg-neutral-800"
          >
            <Plus className="h-4 w-4" />
            <span>New Product</span>
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Products Table */}
        {loading ? (
          <div className="mt-8 rounded-2xl border border-black/[0.08] bg-white p-12 text-center text-sm text-apple-secondary">
            Loading products...
          </div>
        ) : (
          <div className="mt-8 overflow-x-auto rounded-3xl border border-black/[0.08] bg-white">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-black/[0.06] bg-apple-surface text-[11px] uppercase tracking-wider text-apple-secondary">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Product</th>
                  <th className="px-5 py-3.5 font-medium">Category</th>
                  <th className="px-5 py-3.5 font-medium">Price</th>
                  <th className="px-5 py-3.5 font-medium">Inline Stock</th>
                  <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-apple-subtle">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-black/[0.06] bg-apple-surface">
                          <ProductImage
                            src={product.images[0]}
                            alt={product.name}
                            category={product.category}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-semibold text-apple-ink">
                              {product.name}
                            </p>
                            {product.featured && (
                              <span className="rounded-full bg-apple-blue/10 px-2 py-0.5 text-[10px] font-semibold text-apple-blue">
                                Featured
                              </span>
                            )}
                          </div>
                          <p className="font-mono text-[11px] text-apple-muted">
                            /{product.slug}
                          </p>
                          {(product.sku || product.barcode) && (
                            <p className="mt-0.5 font-mono text-[10px] text-apple-secondary">
                              {product.sku ? `SKU: ${product.sku}` : ""}
                              {product.sku && product.barcode ? " · " : ""}
                              {product.barcode ? `UPC/EAN: ${product.barcode}` : ""}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 font-mono text-xs text-apple-secondary">
                      {product.category}
                    </td>

                    <td className="px-5 py-4">
                      <span className="font-semibold text-apple-ink">
                        {formatPrice(product.price)}
                      </span>
                      {product.compareAtPrice && (
                        <span className="ml-2 text-xs text-apple-muted line-through">
                          {formatPrice(product.compareAtPrice)}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          value={stockDrafts[product.id] ?? String(product.stock)}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          aria-label={`Stock for ${product.name}`}
                          className="w-20 rounded-xl border border-black/10 bg-apple-surface px-2.5 py-1.5 font-mono text-xs text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                        />
                        <button
                          type="button"
                          disabled={stockSavingId === product.id}
                          onClick={() => handleSaveStock(product.id)}
                          className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-apple-ink transition hover:bg-apple-surface disabled:opacity-50"
                        >
                          {stockSavingId === product.id ? "..." : "Save"}
                        </button>
                        {stockSavedId === product.id && (
                          <Check className="h-4 w-4 text-emerald-600" />
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(product)}
                          className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-apple-ink transition hover:bg-apple-surface"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product)}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-black/10 bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between border-b border-black/[0.08] pb-4">
              <h2 className="text-xl font-semibold text-apple-ink">
                {editingId ? "Edit Product" : "Create Product"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-full p-1.5 text-apple-secondary hover:bg-apple-surface hover:text-apple-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name: val,
                        slug: slugLocked ? prev.slug : toSlug(val),
                      }));
                    }}
                    placeholder="Apex 600D Aramid Case"
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) => {
                      setSlugLocked(true);
                      setForm((prev) => ({
                        ...prev,
                        slug: toSlug(e.target.value),
                      }));
                    }}
                    placeholder="apex-600d-aramid-case"
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 font-mono text-xs text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, sku: e.target.value }))
                    }
                    placeholder="IACC-CASES-001"
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 font-mono text-xs text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    Barcode (EAN-13 / UPC)
                  </label>
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, barcode: e.target.value }))
                    }
                    placeholder="8901234567890"
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 font-mono text-xs text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-apple-ink">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-apple-ink">
                  Technical Highlights (one bullet per line) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.highlightsText}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      highlightsText: e.target.value,
                    }))
                  }
                  placeholder={"600D aerospace aramid weave\nN52H MagSafe magnet array"}
                  className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    Price *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    Compare-At Price
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={form.compareAtPrice}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        compareAtPrice: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    Stock *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.stock}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, stock: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        category: e.target.value as ProductCategory,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3 py-2.5 text-sm text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  >
                    {STORE_CONFIG.categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Compatible Models Checkboxes */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-apple-ink">
                    Compatible iPhone Models *
                  </span>
                  <div className="flex gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          compatibleModels: [...STORE_CONFIG.iphoneModels],
                        }))
                      }
                      className="text-apple-blue hover:underline"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, compatibleModels: [] }))
                      }
                      className="text-apple-secondary hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {STORE_CONFIG.iphoneModels.map((model) => {
                    const checked = form.compatibleModels.includes(model);
                    return (
                      <label
                        key={model}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                          checked
                            ? "border-apple-ink bg-apple-surface font-medium text-apple-ink"
                            : "border-black/10 bg-white text-apple-secondary"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModel(model)}
                          className="accent-apple-ink"
                        />
                        <span>{model}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Image Upload (Supabase Storage) + Manual URL */}
              <div>
                <span className="block text-xs font-medium text-apple-ink">
                  Product Images (Supabase Bucket: <code className="font-mono">product-images</code>) *
                </span>

                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-black/15 bg-apple-surface px-4 py-2 text-xs font-medium text-apple-ink transition hover:bg-white">
                    <Upload className="h-3.5 w-3.5 text-apple-blue" />
                    <span>
                      {uploading ? "Uploading to Supabase..." : "Upload Image"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      multiple
                      disabled={uploading}
                      onChange={(e) => handleFileUpload(e.target.files)}
                      className="hidden"
                    />
                  </label>

                  <div className="flex flex-1 gap-2">
                    <input
                      type="url"
                      value={manualImageUrl}
                      onChange={(e) => setManualImageUrl(e.target.value)}
                      placeholder="Or paste HTTPS image URL..."
                      className="flex-1 rounded-full border border-black/10 bg-apple-surface px-3.5 py-2 text-xs text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddManualUrl}
                      className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-apple-ink hover:bg-apple-surface"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {form.images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {form.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="group relative h-20 w-24 overflow-hidden rounded-xl border border-black/10 bg-apple-surface"
                      >
                        <ProductImage
                          src={url}
                          alt={`Preview ${idx + 1}`}
                          category={form.category}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remove image"
                          className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-rose-600 shadow hover:bg-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2.5 text-xs font-medium text-apple-ink">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, featured: e.target.checked }))
                  }
                  className="h-4 w-4 accent-apple-ink"
                />
                <span>Feature this product on the storefront</span>
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-black/[0.08] pt-5">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-full border border-black/10 bg-white px-5 py-2.5 text-xs font-medium text-apple-ink hover:bg-apple-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm || uploading}
                  className="rounded-full bg-apple-ink px-6 py-2.5 text-xs font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
                >
                  {savingForm
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
