import { NextRequest, NextResponse } from "next/server";
import { markPayPalOrderPaid } from "@/lib/orders";
import { verifyPayPalWebhookSignature } from "@/lib/paypal";
import { isDatabaseConfigured } from "@/lib/prisma";

interface PayPalWebhookEvent {
  id?: string;
  event_type?: string;
  resource?: {
    id?: string;
    supplementary_data?: {
      related_ids?: {
        order_id?: string;
      };
    };
  };
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  try {
    const event = (await request.json()) as PayPalWebhookEvent;

    const isVerified = await verifyPayPalWebhookSignature({
      headers: request.headers,
      webhookEvent: event,
    });

    if (!isVerified) {
      return NextResponse.json(
        { error: "Invalid PayPal webhook signature" },
        { status: 401 }
      );
    }

    if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
      const paypalOrderId =
        event.resource?.supplementary_data?.related_ids?.order_id ??
        event.resource?.id;

      if (!paypalOrderId) {
        return NextResponse.json(
          { error: "Missing PayPal order reference in webhook payload" },
          { status: 400 }
        );
      }

      const order = await markPayPalOrderPaid(paypalOrderId);
      return NextResponse.json({
        received: true,
        processed: true,
        internalOrderId: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
      });
    }

    return NextResponse.json({
      received: true,
      processed: false,
      eventType: event.event_type ?? "unknown",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Webhook processing error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
