import { Category } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { ensureAdminRequest } from "@/lib/admin-guard";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { serializeProduct } from "@/lib/products";
import { adminProductUpdateSchema } from "@/lib/validators";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await ensureAdminRequest(request);
  if (authError) return authError;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  try {
    const { id } = await context.params;
    const json = await request.json();
    const parsed = adminProductUpdateSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.slug) {
      const conflict = await prisma.product.findFirst({
        where: { slug: parsed.data.slug, id: { not: id } },
        select: { id: true },
      });
      if (conflict) {
        return NextResponse.json(
          { error: `Slug "${parsed.data.slug}" is already in use.` },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined && { name: parsed.data.name }),
        ...(parsed.data.slug !== undefined && { slug: parsed.data.slug }),
        ...(parsed.data.sku !== undefined && {
          sku: parsed.data.sku?.trim() || null,
        }),
        ...(parsed.data.barcode !== undefined && {
          barcode: parsed.data.barcode?.trim() || null,
        }),
        ...(parsed.data.description !== undefined && {
          description: parsed.data.description,
        }),
        ...(parsed.data.highlights !== undefined && {
          highlights: parsed.data.highlights,
        }),
        ...(parsed.data.price !== undefined && { price: parsed.data.price }),
        ...(parsed.data.compareAtPrice !== undefined && {
          compareAtPrice: parsed.data.compareAtPrice,
        }),
        ...(parsed.data.category !== undefined && {
          category: parsed.data.category as Category,
        }),
        ...(parsed.data.compatibleModels !== undefined && {
          compatibleModels: parsed.data.compatibleModels,
        }),
        ...(parsed.data.images !== undefined && { images: parsed.data.images }),
        ...(parsed.data.stock !== undefined && { stock: parsed.data.stock }),
        ...(parsed.data.featured !== undefined && {
          featured: parsed.data.featured,
        }),
        ...(parsed.data.rating !== undefined && {
          rating: parsed.data.rating,
        }),
        ...(parsed.data.reviewCount !== undefined && {
          reviewCount: parsed.data.reviewCount,
        }),
      },
    });

    return NextResponse.json({ product: serializeProduct(updated) });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update product";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await ensureAdminRequest(request);
  if (authError) return authError;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  try {
    const { id } = await context.params;
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete product";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
