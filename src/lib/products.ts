import { Category, Prisma, Product } from "@prisma/client";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { ProductQueryInput } from "@/lib/validators";
import type { ProductCategory, ProductDTO } from "@/types/store";

export function serializeProduct(product: Product): ProductDTO {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku ?? null,
    barcode: product.barcode ?? null,
    description: product.description,
    highlights: product.highlights,
    price: Number(product.price),
    compareAtPrice: product.compareAtPrice
      ? Number(product.compareAtPrice)
      : null,
    category: product.category as ProductCategory,
    compatibleModels: product.compatibleModels,
    images: product.images,
    stock: product.stock,
    featured: product.featured,
    rating: Number(product.rating ?? 4.7),
    reviewCount: product.reviewCount ?? 0,
    createdAt: product.createdAt.toISOString(),
  };
}

export interface CatalogResult {
  products: ProductDTO[];
  dbConnected: boolean;
}

export async function getProducts(
  query: Partial<ProductQueryInput> = {}
): Promise<CatalogResult> {
  if (!isDatabaseConfigured()) {
    return { products: [], dbConnected: false };
  }

  try {
    const where: Prisma.ProductWhereInput = {};

    if (query.category) {
      where.category = query.category as Category;
    }
    if (query.featured !== undefined) {
      where.featured = query.featured;
    }
    if (query.model) {
      where.compatibleModels = { has: query.model };
    }
    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: "insensitive" } },
        { description: { contains: query.q, mode: "insensitive" } },
        { sku: { contains: query.q, mode: "insensitive" } },
        { barcode: { contains: query.q, mode: "insensitive" } },
      ];
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [
      { featured: "desc" },
      { createdAt: "desc" },
    ];

    switch (query.sort) {
      case "price-asc":
        orderBy = [{ price: "asc" }];
        break;
      case "price-desc":
        orderBy = [{ price: "desc" }];
        break;
      case "rating-desc":
        orderBy = [{ rating: "desc" }, { reviewCount: "desc" }];
        break;
      case "rating-asc":
        orderBy = [{ rating: "asc" }, { reviewCount: "asc" }];
        break;
      case "newest":
        orderBy = [{ createdAt: "desc" }];
        break;
      default:
        orderBy = [{ featured: "desc" }, { createdAt: "desc" }];
        break;
    }

    const rows = await prisma.product.findMany({
      where,
      orderBy,
    });

    return {
      products: rows.map(serializeProduct),
      dbConnected: true,
    };
  } catch (error) {
    console.error("Error fetching products:", error);
    return { products: [], dbConnected: false };
  }
}

export async function getProductBySlug(
  slug: string
): Promise<{ product: ProductDTO | null; dbConnected: boolean }> {
  if (!isDatabaseConfigured()) {
    return { product: null, dbConnected: false };
  }

  try {
    const row = await prisma.product.findUnique({ where: { slug } });
    return {
      product: row ? serializeProduct(row) : null,
      dbConnected: true,
    };
  } catch (error) {
    console.error("Error fetching product by slug:", error);
    return { product: null, dbConnected: false };
  }
}

export async function getRelatedProducts(
  productId: string,
  category: ProductCategory,
  limit = 4
): Promise<ProductDTO[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  try {
    // Prefer complementary categories to help customers complete their iPhone kit
    const rows = await prisma.product.findMany({
      where: {
        id: { not: productId },
        category: { not: category as Category },
      },
      take: limit,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    });

    if (rows.length < limit) {
      const extra = await prisma.product.findMany({
        where: {
          id: { notIn: [productId, ...rows.map((r) => r.id)] },
        },
        take: limit - rows.length,
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      });
      return [...rows, ...extra].map(serializeProduct);
    }

    return rows.map(serializeProduct);
  } catch (error) {
    console.error("Error fetching related products:", error);
    return [];
  }
}
