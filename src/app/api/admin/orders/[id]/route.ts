import { OrderStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { ensureAdminRequest } from "@/lib/admin-guard";
import { sendShippingUpdateEmail } from "@/lib/email";
import { serializeOrder } from "@/lib/orders";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { adminOrderStatusSchema } from "@/lib/validators";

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
    const parsed = adminOrderStatusSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order status", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.order.findUnique({
      where: { id },
      select: { status: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status: parsed.data.status as OrderStatus,
        ...(parsed.data.trackingNumber !== undefined && {
          trackingNumber: parsed.data.trackingNumber?.trim() || null,
        }),
      },
    });

    const serialized = serializeOrder(updated);

    if (parsed.data.status === "SHIPPED") {
      await sendShippingUpdateEmail(serialized);
    }

    return NextResponse.json({ order: serialized });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update order";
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
    await prisma.order.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
