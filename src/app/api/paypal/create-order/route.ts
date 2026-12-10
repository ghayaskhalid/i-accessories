import { NextRequest, NextResponse } from "next/server";
import { createPendingCheckoutOrder } from "@/lib/orders";
import { isDatabaseConfigured } from "@/lib/prisma";
import { createOrderSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured. Configure .env and push Prisma schema." },
      { status: 503 }
    );
  }

  try {
    const json = await request.json();
    const parsed = createOrderSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await createPendingCheckoutOrder(parsed.data);
    return NextResponse.json(
      {
        orderID: result.orderID,
        orderNumber: result.order.orderNumber,
        internalOrderId: result.order.id,
        mode: result.mode,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to initialize PayPal order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
