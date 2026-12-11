import { NextRequest, NextResponse } from "next/server";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { markPayPalOrderPaid } from "@/lib/orders";
import { capturePayPalOrder, PayPalApiError } from "@/lib/paypal";
import { isDatabaseConfigured } from "@/lib/prisma";
import { captureOrderSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  try {
    const json = await request.json();
    const parsed = captureOrderSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid capture payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { orderID } = parsed.data;
    const capture = await capturePayPalOrder(orderID);

    if (capture.status !== "COMPLETED") {
      return NextResponse.json(
        { error: `PayPal payment not completed (status: ${capture.status})` },
        { status: 402 }
      );
    }

    const paidOrder = await markPayPalOrderPaid(orderID);

    // Fail-safe automated confirmation email (never blocks checkout if RESEND_API_KEY is missing)
    await sendOrderConfirmationEmail(paidOrder, capture.transactionId);

    return NextResponse.json({
      internalOrderId: paidOrder.id,
      orderNumber: paidOrder.orderNumber,
      transactionId: capture.transactionId,
      order: paidOrder,
      mode: capture.mode,
    });
  } catch (error) {
    if (error instanceof PayPalApiError) {
      return NextResponse.json(
        {
          error: error.message,
          issue: error.issue,
          recoverable: error.recoverable,
        },
        { status: error.status >= 400 && error.status < 600 ? error.status : 400 }
      );
    }
    const message =
      error instanceof Error ? error.message : "Failed to capture payment";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
