import { NextRequest, NextResponse } from "next/server";
import {
  calculateDiscountAmount,
  serializeDiscountCode,
} from "@/lib/discounts";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { discountValidateSchema } from "@/lib/validators";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ activePromos: [] });
  }

  const activeRows = await prisma.discountCode.findMany({
    where: { active: true },
    orderBy: { value: "asc" },
    take: 5,
  });

  return NextResponse.json({
    activePromos: activeRows.map(serializeDiscountCode),
  });
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  try {
    const json = await request.json();
    const parsed = discountValidateSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid promo code" },
        { status: 400 }
      );
    }

    const normalizedCode = parsed.data.code.toUpperCase().replace(/\s+/g, "");
    const record = await prisma.discountCode.findUnique({
      where: { code: normalizedCode },
    });

    if (!record || !record.active) {
      return NextResponse.json(
        { error: `Code "${normalizedCode}" is invalid or expired.` },
        { status: 404 }
      );
    }

    const dto = serializeDiscountCode(record);
    const calc = calculateDiscountAmount(parsed.data.subtotal, dto);

    if (calc.error) {
      return NextResponse.json({ error: calc.error }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      discount: {
        ...dto,
        discountAmount: calc.amount,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to validate discount code" },
      { status: 400 }
    );
  }
}
