import { DiscountType } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { ensureAdminRequest } from "@/lib/admin-guard";
import { serializeDiscountCode } from "@/lib/discounts";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { adminDiscountCreateSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const authError = await ensureAdminRequest(request);
  if (authError) return authError;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  const rows = await prisma.discountCode.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ discounts: rows.map(serializeDiscountCode) });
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
    const parsed = adminDiscountCreateSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.type === "PERCENT" && parsed.data.value > 95) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 95%" },
        { status: 400 }
      );
    }

    const existing = await prisma.discountCode.findUnique({
      where: { code: parsed.data.code },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Code "${parsed.data.code}" already exists.` },
        { status: 409 }
      );
    }

    const created = await prisma.discountCode.create({
      data: {
        code: parsed.data.code,
        description: parsed.data.description?.trim() || null,
        type: parsed.data.type as DiscountType,
        value: parsed.data.value,
        minSubtotal: parsed.data.minSubtotal ?? null,
        active: parsed.data.active,
      },
    });

    return NextResponse.json(
      { discount: serializeDiscountCode(created) },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create discount code";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
