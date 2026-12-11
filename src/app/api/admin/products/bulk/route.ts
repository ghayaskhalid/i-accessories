import { Category } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureAdminRequest } from "@/lib/admin-guard";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { categoryEnum } from "@/lib/validators";

const bulkDeleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "Select at least one product").max(500),
});

const bulkPatchSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "Select at least one product").max(500),
  featured: z.boolean().optional(),
  stock: z.number().int().min(0).optional(),
  category: categoryEnum.optional(),
});

export async function PATCH(request: NextRequest) {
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
    const parsed = bulkPatchSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid bulk update payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data: {
      featured?: boolean;
      stock?: number;
      category?: Category;
    } = {};

    if (parsed.data.featured !== undefined) data.featured = parsed.data.featured;
    if (parsed.data.stock !== undefined) data.stock = parsed.data.stock;
    if (parsed.data.category !== undefined) {
      data.category = parsed.data.category as Category;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "No update fields provided" },
        { status: 400 }
      );
    }

    const result = await prisma.product.updateMany({
      where: { id: { in: parsed.data.ids } },
      data,
    });

    return NextResponse.json({ updatedCount: result.count });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Bulk update failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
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
    const parsed = bulkDeleteSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid bulk delete payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await prisma.product.deleteMany({
      where: { id: { in: parsed.data.ids } },
    });

    return NextResponse.json({ deletedCount: result.count });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Bulk delete failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
