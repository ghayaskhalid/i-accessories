import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { SetupNotice } from "@/components/SetupNotice";
import { getCategoryMeta, STORE_CONFIG } from "@/config/store";
import { getProductBySlug, getRelatedProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found" };
  }
  return {
    title: product.name,
    description: product.description.slice(0, 155),
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { product, dbConnected } = await getProductBySlug(slug);

  if (!dbConnected) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <SetupNotice dbConnected={false} />
      </div>
    );
  }

  if (!product) {
    notFound();
  }

  const related = await getRelatedProducts(product.id, product.category, 4);
  const categoryMeta = getCategoryMeta(product.category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="mb-8 flex flex-wrap items-center gap-1.5 text-xs text-apple-secondary"
      >
        <Link href="/" className="transition hover:text-apple-ink">
          {STORE_CONFIG.storeName}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/?category=${product.category}#catalog`}
          className="transition hover:text-apple-ink"
        >
          {categoryMeta?.label ?? product.category}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-apple-ink">{product.name}</span>
      </nav>

      <ProductDetailClient product={product} />

      {/* Related Accessories (4 items from complementary categories) */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-black/[0.08] pt-14">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-apple-blue">
                Complete Your Setup
              </p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-apple-ink">
                Related Accessories
              </h2>
            </div>
            <Link
              href="/#catalog"
              className="text-sm font-medium text-apple-blue hover:underline"
            >
              Browse full catalog →
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
