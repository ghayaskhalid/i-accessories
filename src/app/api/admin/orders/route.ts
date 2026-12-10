import { OrderStatus, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { ensureAdminRequest } from "@/lib/admin-guard";
import { serializeOrder } from "@/lib/orders";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const authError = await ensureAdminRequest(request);
  if (authError) return authError;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  const statusParam = request.nextUrl.searchParams.get("status")?.trim();
  const q = request.nextUrl.searchParams.get("q")?.trim();

  const where: Prisma.OrderWhereInput = {};
  if (
    statusParam &&
    statusParam !== "ALL" &&
    ["PENDING", "PAID", "SHIPPED", "CANCELLED"].includes(statusParam)
  ) {
    where.status = statusParam as OrderStatus;
  }

  if (q) {
    where.OR = [
      { orderNumber: { contains: q, mode: "insensitive" } },
      { customerName: { contains: q, mode: "insensitive" } },
      { customerEmail: { contains: q, mode: "insensitive" } },
      { paypalOrderId: { contains: q, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders: rows.map(serializeOrder) });
}
