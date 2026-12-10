import { NextRequest, NextResponse } from "next/server";
import { createPendingCheckoutOrder, serializeOrder } from "@/lib/orders";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { createOrderSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  const orderNumber = request.nextUrl.searchParams.get("orderNumber")?.trim();
  const email = request.nextUrl.searchParams.get("email")?.trim().toLowerCase();

  if (!orderNumber || !email) {
    return NextResponse.json(
      { error: "Both orderNumber and email are required" },
      { status: 400 }
    );
  }

  const order = await prisma.order.findFirst({
    where: {
      orderNumber: { equals: orderNumber, mode: "insensitive" },
      customerEmail: { equals: email, mode: "insensitive" },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ order: serializeOrder(order) });
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured. Add DATABASE_URL to .env first." },
      { status: 503 }
    );
  }

  try {
    const json = await request.json();
    const parsed = createOrderSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await createPendingCheckoutOrder(parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
