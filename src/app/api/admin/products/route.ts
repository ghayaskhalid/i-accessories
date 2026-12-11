import { Category } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { ensureAdminRequest } from "@/lib/admin-guard";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { serializeProduct } from "@/lib/products";
import { adminProductCreateSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const authError = await ensureAdminRequest(request);
  if (authError) return authError;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  const rows = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ products: rows.map(serializeProduct) });
}

export async function POST(request: NextRequest) {
  const authError = await ensureAdminRequest(request);
  if (authError) return authError;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  try {
    const json = await request.json();
    const parsed = adminProductCreateSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.product.findUnique({
      where: { slug: parsed.data.slug },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Slug "${parsed.data.slug}" is already in use.` },
        { status: 409 }
      );
    }

    const created = await prisma.product.create({
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        sku: parsed.data.sku?.trim() || null,
        barcode: parsed.data.barcode?.trim() || null,
        description: parsed.data.description,
        highlights: parsed.data.highlights,
        price: parsed.data.price,
        compareAtPrice: parsed.data.compareAtPrice ?? null,
        category: parsed.data.category as Category,
        compatibleModels: parsed.data.compatibleModels,
        images: parsed.data.images,
        stock: parsed.data.stock,
        featured: parsed.data.featured,
        rating: parsed.data.rating ?? 4.7,
        reviewCount: parsed.data.reviewCount ?? 24,
      },
    });

    return NextResponse.json(
      { product: serializeProduct(created) },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create product";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
