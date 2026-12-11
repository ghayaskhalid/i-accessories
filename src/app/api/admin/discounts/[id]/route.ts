import { DiscountType } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { ensureAdminRequest } from "@/lib/admin-guard";
import { serializeDiscountCode } from "@/lib/discounts";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { adminDiscountUpdateSchema } from "@/lib/validators";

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
    const parsed = adminDiscountUpdateSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.discountCode.update({
      where: { id },
      data: {
        ...(parsed.data.code !== undefined && { code: parsed.data.code }),
        ...(parsed.data.description !== undefined && {
          description: parsed.data.description?.trim() || null,
        }),
        ...(parsed.data.type !== undefined && {
          type: parsed.data.type as DiscountType,
        }),
        ...(parsed.data.value !== undefined && { value: parsed.data.value }),
        ...(parsed.data.minSubtotal !== undefined && {
          minSubtotal: parsed.data.minSubtotal ?? null,
        }),
        ...(parsed.data.active !== undefined && { active: parsed.data.active }),
      },
    });

    return NextResponse.json({ discount: serializeDiscountCode(updated) });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update discount";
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
    await prisma.discountCode.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete discount";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
