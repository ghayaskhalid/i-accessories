"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AdminNav } from "@/components/AdminNav";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, STORE_CONFIG } from "@/config/store";
import type { ProductCategory, ProductDTO } from "@/types/store";

const PAGE_SIZE = 50;

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatApiError(
  errorMsg: string | undefined,
  details?: {
    formErrors?: string[];
    fieldErrors?: Record<string, string[] | undefined>;
  }
): string {
  const parts: string[] = [];
  if (details?.formErrors?.length) {
    parts.push(...details.formErrors);
  }
  if (details?.fieldErrors) {
    for (const [field, errs] of Object.entries(details.fieldErrors)) {
      if (errs && errs.length > 0) {
        parts.push(`${field}: ${errs.join(", ")}`);
      }
    }
  }
  if (parts.length > 0) {
    return `${errorMsg ?? "Validation failed"} — ${parts.join(" | ")}`;
  }
  return errorMsg ?? "Request failed";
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
  rating: string;
  reviewCount: string;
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
  rating: "4.7",
  reviewCount: "24",
};

type StockFilter = "ALL" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
type AdminSortOption =
  | "newest"
  | "featured"
  | "price-asc"
  | "price-desc"
  | "rating-desc"
  | "rating-asc";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Filters & Pagination
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ProductCategory>(
    "ALL"
  );
  const [stockFilter, setStockFilter] = useState<StockFilter>("ALL");
  const [sortBy, setSortBy] = useState<AdminSortOption>("newest");
  const [page, setPage] = useState(1);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkDiscountPct, setBulkDiscountPct] = useState("15");

  // Inline stock & featured tracking
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [stockSavingId, setStockSavingId] = useState<string | null>(null);
  const [stockSavedId, setStockSavedId] = useState<string | null>(null);
  const [featuredSavingId, setFeaturedSavingId] = useState<string | null>(null);

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [customModelInput, setCustomModelInput] = useState("");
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
      setSelectedIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: products.length };
    for (const c of STORE_CONFIG.categories) {
      counts[c.slug] = 0;
    }
    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoryFilter !== "ALL" && p.category !== categoryFilter) {
        return false;
      }
      if (stockFilter === "IN_STOCK" && p.stock <= 0) return false;
      if (stockFilter === "LOW_STOCK" && (p.stock <= 0 || p.stock > 10)) {
        return false;
      }
      if (stockFilter === "OUT_OF_STOCK" && p.stock > 0) return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.sku?.toLowerCase().includes(q) ?? false) ||
        (p.barcode?.toLowerCase().includes(q) ?? false)
      );
    });

    const sorted = [...list];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating-desc") {
      sorted.sort((a, b) =>
        b.rating !== a.rating ? b.rating - a.rating : b.reviewCount - a.reviewCount
      );
    } else if (sortBy === "rating-asc") {
      sorted.sort((a, b) =>
        a.rating !== b.rating ? a.rating - b.rating : a.reviewCount - b.reviewCount
      );
    } else if (sortBy === "featured") {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [products, query, categoryFilter, stockFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pageProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  useEffect(() => {
    setPage(1);
  }, [query, categoryFilter, stockFilter, sortBy]);

  function openCreateForm() {
    setEditingId(null);
    setSlugLocked(false);
    setForm(EMPTY_FORM);
    setCustomModelInput("");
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
      rating: String(product.rating ?? 4.7),
      reviewCount: String(product.reviewCount ?? 24),
    });
    setCustomModelInput("");
    setManualImageUrl("");
    setFormError(null);
    setFormOpen(true);
  }

  function openDuplicateForm(product: ProductDTO) {
    setEditingId(null);
    setSlugLocked(false);
    setForm({
      name: `${product.name} (Copy)`,
      slug: `${product.slug}-copy-${Date.now().toString().slice(-4)}`,
      sku: "",
      barcode: "",
      description: product.description,
      highlightsText: product.highlights.join("\n"),
      price: String(product.price),
      compareAtPrice:
        product.compareAtPrice !== null ? String(product.compareAtPrice) : "",
      category: product.category,
      compatibleModels: [...product.compatibleModels],
      images: [...product.images],
      stock: String(product.stock),
      featured: false,
      rating: String(product.rating ?? 4.7),
      reviewCount: String(product.reviewCount ?? 0),
    });
    setCustomModelInput("");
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

  async function handleToggleFeatured(product: ProductDTO) {
    setFeaturedSavingId(product.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featured: !product.featured }),
      });
      const json = (await res.json()) as {
        error?: string;
        product?: ProductDTO;
      };
      if (!res.ok || !json.product) {
        throw new Error(json.error ?? "Failed to update featured status");
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? json.product! : p))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update featured status"
      );
    } finally {
      setFeaturedSavingId(null);
    }
  }

  async function handleDeleteProduct(product: ProductDTO) {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return false;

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
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(product.id);
        return next;
      });
      setBannerMsg(`Deleted "${product.name}".`);
      setTimeout(() => setBannerMsg(null), 3000);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete product");
      return false;
    }
  }

  async function handleBulkDelete() {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    if (
      !window.confirm(
        `Delete ${ids.length} selected product(s) permanently? This cannot be undone.`
      )
    ) {
      return;
    }

    setBulkBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/products/bulk", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const json = (await res.json()) as {
        error?: string;
        deletedCount?: number;
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Bulk delete failed");
      }
      const deletedSet = new Set(ids);
      setProducts((prev) => prev.filter((p) => !deletedSet.has(p.id)));
      setSelectedIds(new Set());
      setBannerMsg(`Deleted ${json.deletedCount ?? ids.length} products.`);
      setTimeout(() => setBannerMsg(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk delete failed");
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkDiscount(clear: boolean) {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    const pct = parseFloat(bulkDiscountPct);
    if (!clear && (Number.isNaN(pct) || pct < 1 || pct > 90)) {
      setError("Discount percentage must be between 1 and 90.");
      return;
    }

    setBulkBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/products/bulk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          clear ? { ids, clearDiscount: true } : { ids, discountPercent: pct }
        ),
      });
      const json = (await res.json()) as {
        error?: string;
        updatedCount?: number;
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Bulk discount update failed");
      }
      await loadProducts();
      setBannerMsg(
        clear
          ? `Reset sale discount on ${json.updatedCount ?? ids.length} products.`
          : `Applied ${pct}% sale discount to ${json.updatedCount ?? ids.length} products.`
      );
      setTimeout(() => setBannerMsg(null), 3500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Bulk discount update failed"
      );
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkFeature(featured: boolean) {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    setBulkBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/products/bulk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, featured }),
      });
      const json = (await res.json()) as {
        error?: string;
        updatedCount?: number;
      };
      if (!res.ok) {
        throw new Error(json.error ?? "Bulk update failed");
      }
      const idSet = new Set(ids);
      setProducts((prev) =>
        prev.map((p) => (idSet.has(p.id) ? { ...p, featured } : p))
      );
      setSelectedIds(new Set());
      setBannerMsg(
        `Updated ${json.updatedCount ?? ids.length} products (${
          featured ? "featured" : "unfeatured"
        }).`
      );
      setTimeout(() => setBannerMsg(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk update failed");
    } finally {
      setBulkBusy(false);
    }
  }

  function toggleRowSelection(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  const allPageSelected =
    pageProducts.length > 0 &&
    pageProducts.every((p) => selectedIds.has(p.id));

  function toggleSelectPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        for (const p of pageProducts) next.delete(p.id);
      } else {
        for (const p of pageProducts) next.add(p.id);
      }
      return next;
    });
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

  function handleAddCustomModel() {
    const trimmed = customModelInput.trim();
    if (trimmed.length < 2) return;
    setForm((prev) => {
      if (prev.compatibleModels.includes(trimmed)) return prev;
      return {
        ...prev,
        compatibleModels: [...prev.compatibleModels, trimmed],
      };
    });
    setCustomModelInput("");
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const highlights = form.highlightsText
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length >= 2);

    const price = parseFloat(form.price);
    const compareAtPrice = form.compareAtPrice.trim()
      ? parseFloat(form.compareAtPrice)
      : null;
    const stock = parseInt(form.stock, 10);
    const rating = form.rating.trim() ? parseFloat(form.rating) : 4.7;
    const reviewCount = form.reviewCount.trim()
      ? parseInt(form.reviewCount, 10)
      : 24;

    if (Number.isNaN(price) || price <= 0) {
      setFormError("Price must be a valid positive number.");
      return;
    }
    if (Number.isNaN(rating) || rating < 0 || rating > 5) {
      setFormError("Rating must be between 0 and 5.");
      return;
    }
    if (Number.isNaN(reviewCount) || reviewCount < 0) {
      setFormError("Review count cannot be negative.");
      return;
    }
    if (form.images.length === 0) {
      setFormError("Add at least one product image (upload or paste URL).");
      return;
    }
    if (highlights.length === 0) {
      setFormError("Add at least one technical highlight.");
      return;
    }
    if (form.compatibleModels.length === 0) {
      setFormError("Select or add at least one compatible device/model.");
      return;
    }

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
      stock: Number.isNaN(stock) ? 0 : stock,
      featured: form.featured,
      rating: Number(rating.toFixed(1)),
      reviewCount,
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
        details?: {
          formErrors?: string[];
          fieldErrors?: Record<string, string[] | undefined>;
        };
        product?: ProductDTO;
      };

      if (!res.ok || !json.product) {
        throw new Error(formatApiError(json.error, json.details));
      }

      if (editingId) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? json.product! : p))
        );
        setBannerMsg(`Updated "${json.product.name}".`);
      } else {
        setProducts((prev) => [json.product!, ...prev]);
        setBannerMsg(`Created "${json.product.name}".`);
      }
      setTimeout(() => setBannerMsg(null), 3000);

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

  const customModels = form.compatibleModels.filter(
    (m) =>
      !(STORE_CONFIG.iphoneModels as readonly string[]).includes(m)
  );

  return (
    <div>
      <AdminNav />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-apple-blue">
              Catalog &amp; Media ({products.length} total listings)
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

        {/* Search, Category & Stock Filters */}
        <div className="mt-6 space-y-3 rounded-2xl border border-black/[0.08] bg-apple-surface p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-apple-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, slug, SKU, or barcode..."
                className="w-full rounded-full border border-black/10 bg-white py-2 pl-9 pr-3 text-xs text-apple-ink placeholder:text-apple-muted outline-none focus:border-apple-blue"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-apple-secondary" />
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as AdminSortOption)}
                  className="rounded-full border border-black/10 bg-white py-1.5 pl-8 pr-3.5 text-xs font-medium text-apple-ink outline-none focus:border-apple-blue"
                >
                  <option value="newest">Sort: Newest</option>
                  <option value="featured">Sort: Featured</option>
                  <option value="rating-desc">Rating: High to Low</option>
                  <option value="rating-asc">Rating: Low to High</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>

              <label
                htmlFor="stock-filter"
                className="text-xs font-medium text-apple-secondary"
              >
                Stock:
              </label>
              <select
                id="stock-filter"
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as StockFilter)}
                className="rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-apple-ink outline-none focus:border-apple-blue"
              >
                <option value="ALL">All Stock Levels</option>
                <option value="IN_STOCK">In Stock (&gt; 0)</option>
                <option value="LOW_STOCK">Low Stock (1–10)</option>
                <option value="OUT_OF_STOCK">Out of Stock (0)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter("ALL")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                categoryFilter === "ALL"
                  ? "bg-apple-ink text-white"
                  : "border border-black/[0.08] bg-white text-apple-secondary hover:text-apple-ink"
              }`}
            >
              All ({categoryCounts.ALL ?? 0})
            </button>
            {STORE_CONFIG.categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setCategoryFilter(cat.slug)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  categoryFilter === cat.slug
                    ? "bg-apple-ink text-white"
                    : "border border-black/[0.08] bg-white text-apple-secondary hover:text-apple-ink"
                }`}
              >
                {cat.label} ({categoryCounts[cat.slug] ?? 0})
              </button>
            ))}
          </div>
        </div>

        {/* Bulk Action Toolbar */}
        {selectedIds.size > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-apple-blue/25 bg-apple-blue/5 px-4 py-3">
            <span className="text-xs font-semibold text-apple-ink">
              {selectedIds.size} product(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkFeature(true)}
                className="rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-apple-ink transition hover:bg-apple-surface disabled:opacity-50"
              >
                Mark Featured
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkFeature(false)}
                className="rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-apple-ink transition hover:bg-apple-surface disabled:opacity-50"
              >
                Unfeature
              </button>
              <div className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-2 py-1">
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={bulkDiscountPct}
                  onChange={(e) => setBulkDiscountPct(e.target.value)}
                  aria-label="Bulk discount percent"
                  className="w-12 bg-transparent text-center font-mono text-xs text-apple-ink outline-none"
                />
                <span className="text-[11px] text-apple-secondary">%</span>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkDiscount(false)}
                  className="rounded-full bg-apple-blue px-2.5 py-1 text-[11px] font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  Apply Sale
                </button>
              </div>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkDiscount(true)}
                className="rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-apple-ink transition hover:bg-apple-surface disabled:opacity-50"
              >
                Reset Sale
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Selected
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => setSelectedIds(new Set())}
                className="text-xs font-medium text-apple-secondary hover:text-apple-ink"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {bannerMsg && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-700">
            {bannerMsg}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Products Table */}
        {loading ? (
          <div className="mt-6 rounded-2xl border border-black/[0.08] bg-white p-12 text-center text-sm text-apple-secondary">
            Loading products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-black/[0.08] bg-white p-12 text-center text-sm text-apple-secondary">
            No products match your current search or filters.
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-3xl border border-black/[0.08] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] bg-apple-surface/60 px-5 py-2.5 text-xs text-apple-secondary">
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredProducts.length)} of{" "}
                <strong className="text-apple-ink">
                  {filteredProducts.length}
                </strong>{" "}
                matching products
              </span>
              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-medium text-apple-ink disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <span className="font-mono text-[11px]">
                    Page {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-medium text-apple-ink disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="border-b border-black/[0.06] bg-apple-surface text-[11px] uppercase tracking-wider text-apple-secondary">
                  <tr>
                    <th className="w-10 px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={allPageSelected}
                        onChange={toggleSelectPage}
                        aria-label="Select all products on page"
                        className="h-4 w-4 accent-apple-ink"
                      />
                    </th>
                    <th className="px-4 py-3.5 font-medium">Product</th>
                    <th className="px-4 py-3.5 font-medium">Category</th>
                    <th className="px-4 py-3.5 font-medium">Price</th>
                    <th className="px-4 py-3.5 font-medium">Rating</th>
                    <th className="px-4 py-3.5 font-medium">Inline Stock</th>
                    <th className="px-4 py-3.5 font-medium text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {pageProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-apple-subtle">
                      <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(product.id)}
                          onChange={() => toggleRowSelection(product.id)}
                          aria-label={`Select ${product.name}`}
                          className="h-4 w-4 accent-apple-ink"
                        />
                      </td>

                      <td className="px-4 py-4">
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
                          <div className="min-w-0 max-w-xs">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-semibold text-apple-ink">
                                {product.name}
                              </p>
                              <button
                                type="button"
                                disabled={featuredSavingId === product.id}
                                onClick={() => handleToggleFeatured(product)}
                                title={
                                  product.featured
                                    ? "Remove from featured"
                                    : "Mark as featured"
                                }
                                className={`shrink-0 rounded-full p-1 transition ${
                                  product.featured
                                    ? "text-amber-500 hover:bg-amber-50"
                                    : "text-apple-muted hover:bg-apple-surface hover:text-apple-ink"
                                }`}
                              >
                                <Star
                                  className={`h-3.5 w-3.5 ${
                                    product.featured ? "fill-amber-400" : ""
                                  }`}
                                />
                              </button>
                            </div>
                            <p className="truncate font-mono text-[11px] text-apple-muted">
                              /{product.slug}
                            </p>
                            {(product.sku || product.barcode) && (
                              <p className="mt-0.5 truncate font-mono text-[10px] text-apple-secondary">
                                {product.sku ? `SKU: ${product.sku}` : ""}
                                {product.sku && product.barcode ? " · " : ""}
                                {product.barcode
                                  ? `UPC/EAN: ${product.barcode}`
                                  : ""}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 font-mono text-xs text-apple-secondary">
                        {product.category}
                      </td>

                      <td className="px-4 py-4">
                        <span className="font-semibold text-apple-ink">
                          {formatPrice(product.price)}
                        </span>
                        {product.compareAtPrice && (
                          <span className="ml-2 text-xs text-apple-muted line-through">
                            {formatPrice(product.compareAtPrice)}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-apple-ink">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {product.rating.toFixed(1)}
                        </span>
                        <span className="ml-1 text-[11px] text-apple-muted">
                          ({product.reviewCount})
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            value={
                              stockDrafts[product.id] ?? String(product.stock)
                            }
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

                      <td className="px-4 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/products/${product.slug}`}
                            target="_blank"
                            title="View live product"
                            className="inline-flex items-center rounded-full border border-black/10 bg-white p-2 text-apple-secondary transition hover:bg-apple-surface hover:text-apple-ink"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openDuplicateForm(product)}
                            title="Duplicate product"
                            className="inline-flex items-center rounded-full border border-black/10 bg-white p-2 text-apple-secondary transition hover:bg-apple-surface hover:text-apple-ink"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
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
                  Description * (min 10 characters)
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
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
                  placeholder={
                    "600D aerospace aramid weave\nN52H MagSafe magnet array"
                  }
                  className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    Price (USD) *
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

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    Rating (0.0 – 5.0)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={form.rating}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, rating: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-apple-ink">
                    Review Count
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.reviewCount}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        reviewCount: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  />
                </div>
              </div>

              {/* Compatible Models Checkboxes + Custom Device Input */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-apple-ink">
                    Compatible Models / Devices *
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
                      Select All iPhones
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

                {customModels.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {customModels.map((model) => (
                      <span
                        key={model}
                        className="inline-flex items-center gap-1 rounded-full border border-apple-ink/20 bg-apple-surface px-3 py-1 text-xs font-medium text-apple-ink"
                      >
                        {model}
                        <button
                          type="button"
                          onClick={() => toggleModel(model)}
                          aria-label={`Remove ${model}`}
                          className="text-apple-secondary hover:text-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={customModelInput}
                    onChange={(e) => setCustomModelInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomModel();
                      }
                    }}
                    placeholder="Add custom device (e.g., iPad Pro M4, MacBook Air, Universal USB-C)..."
                    className="flex-1 rounded-full border border-black/10 bg-apple-surface px-3.5 py-1.5 text-xs text-apple-ink outline-none focus:border-apple-blue focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomModel}
                    className="rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-medium text-apple-ink hover:bg-apple-surface"
                  >
                    Add Device
                  </button>
                </div>
              </div>

              {/* Image Upload (Supabase Storage) + Manual URL */}
              <div>
                <span className="block text-xs font-medium text-apple-ink">
                  Product Images (Supabase Bucket:{" "}
                  <code className="font-mono">product-images</code>) *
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

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.08] pt-5">
                <div>
                  {editingId && (
                    <button
                      type="button"
                      disabled={savingForm}
                      onClick={async () => {
                        const target = products.find((p) => p.id === editingId);
                        if (!target) return;
                        const ok = await handleDeleteProduct(target);
                        if (ok) setFormOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 py-2.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Product
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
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
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
