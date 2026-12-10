import type { Metadata } from "next";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { SetupNotice } from "@/components/SetupNotice";
import { STORE_CONFIG } from "@/config/store";
import { getProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All iPhone Accessories",
  description: `Shop ${STORE_CONFIG.storeName} cases, sapphire glass, GaN chargers, braided cables, and Qi2 MagSafe stands.`,
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; model?: string; q?: string }>;
}) {
  const params = await searchParams;
  const { products, dbConnected } = await getProducts();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-medium uppercase tracking-wider text-apple-blue">
          {STORE_CONFIG.storeName} Catalog
        </p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-apple-ink sm:text-4xl">
          iPhone Accessories
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-apple-secondary">
          Filter simultaneously by category and your exact iPhone model.
        </p>
      </div>

      {!dbConnected || products.length === 0 ? (
        <SetupNotice dbConnected={dbConnected} />
      ) : (
        <CatalogBrowser
          initialProducts={products}
          initialCategory={params.category ?? ""}
          initialModel={params.model ?? ""}
          initialQuery={params.q ?? ""}
        />
      )}
    </div>
  );
}
