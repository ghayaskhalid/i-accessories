import { Order, OrderStatus, Prisma } from "@prisma/client";
import { STORE_CONFIG } from "@/config/store";
import { resolveAndApplyDiscountCode } from "@/lib/discounts";
import { createPayPalOrder } from "@/lib/paypal";
import { prisma } from "@/lib/prisma";
import type { CreateOrderInput } from "@/lib/validators";
import type {
  OrderDTO,
  OrderItemSnapshot,
  OrderStatusType,
  ShippingAddress,
} from "@/types/store";

export function serializeOrder(order: Order): OrderDTO {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    paypalOrderId: order.paypalOrderId,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    shippingAddress: order.shippingAddress as unknown as ShippingAddress,
    items: order.items as unknown as OrderItemSnapshot[],
    subtotal: Number(order.subtotal),
    discountCode: order.discountCode ?? null,
    discountAmount: Number(order.discountAmount ?? 0),
    shippingFee: Number(order.shippingFee),
    totalAmount: Number(order.totalAmount),
    status: order.status as OrderStatusType,
    trackingNumber: order.trackingNumber ?? null,
    createdAt: order.createdAt.toISOString(),
  };
}

export async function generateNextOrderNumber(
  tx: Prisma.TransactionClient | typeof prisma = prisma
): Promise<string> {
  const latest = await tx.order.findFirst({
    orderBy: { createdAt: "desc" },
    select: { orderNumber: true },
  });

  if (!latest) {
    return `${STORE_CONFIG.orderPrefix}-1001`;
  }

  const match = latest.orderNumber.match(/(\d+)$/);
  const nextNumeric = match ? parseInt(match[1], 10) + 1 : 1001;
  return `${STORE_CONFIG.orderPrefix}-${nextNumeric}`;
}

export async function priceAndValidateOrderItems(
  items: CreateOrderInput["items"],
  tx: Prisma.TransactionClient | typeof prisma = prisma,
  discountCodeInput?: string | null
): Promise<{
  snapshots: OrderItemSnapshot[];
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
}> {
  const productIds = Array.from(new Set(items.map((item) => item.productId)));
  const dbProducts = await tx.product.findMany({
    where: { id: { in: productIds } },
  });

  const productMap = new Map(dbProducts.map((p) => [p.id, p]));
  const aggregatedQty = new Map<string, number>();

  for (const item of items) {
    aggregatedQty.set(
      item.productId,
      (aggregatedQty.get(item.productId) ?? 0) + item.quantity
    );
  }

  const snapshots: OrderItemSnapshot[] = [];
  let subtotal = 0;

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product) {
      throw new Error(`Product not found: ${item.productId}`);
    }

    if (!product.compatibleModels.includes(item.selectedModel)) {
      throw new Error(
        `${product.name} is not compatible with ${item.selectedModel}`
      );
    }

    const totalRequested = aggregatedQty.get(item.productId) ?? item.quantity;
    if (product.stock < totalRequested) {
      throw new Error(
        `Insufficient stock for ${product.name} (${product.stock} remaining)`
      );
    }

    const unitPrice = Number(product.price);
    const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
    subtotal = Number((subtotal + lineTotal).toFixed(2));

    snapshots.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      selectedModel: item.selectedModel,
      unitPrice,
      quantity: item.quantity,
      lineTotal,
      image: product.images[0] ?? "",
    });
  }

  const { appliedCode, discountAmount } = await resolveAndApplyDiscountCode(
    discountCodeInput,
    subtotal
  );

  const threshold = STORE_CONFIG.shipping.freeShippingThreshold;
  const shippingFee =
    threshold <= 0 || subtotal >= threshold
      ? 0
      : STORE_CONFIG.shipping.standardFee;

  const totalAmount = Number(
    Math.max(0.01, subtotal - discountAmount + shippingFee).toFixed(2)
  );

  return {
    snapshots,
    subtotal,
    discountCode: appliedCode,
    discountAmount,
    shippingFee,
    totalAmount,
  };
}

export async function decrementStockForSnapshots(
  tx: Prisma.TransactionClient,
  snapshots: OrderItemSnapshot[]
): Promise<void> {
  const qtyByProduct = new Map<string, number>();
  for (const snap of snapshots) {
    qtyByProduct.set(
      snap.productId,
      (qtyByProduct.get(snap.productId) ?? 0) + snap.quantity
    );
  }

  for (const [productId, qty] of qtyByProduct.entries()) {
    const updated = await tx.product.updateMany({
      where: {
        id: productId,
        stock: { gte: qty },
      },
      data: {
        stock: { decrement: qty },
      },
    });

    if (updated.count === 0) {
      throw new Error("One or more items went out of stock during checkout");
    }
  }
}

export async function getOrderByNumber(
  orderNumber: string
): Promise<OrderDTO | null> {
  const row = await prisma.order.findUnique({
    where: { orderNumber },
  });
  return row ? serializeOrder(row) : null;
}

export async function getOrderByIdOrNumber(
  idOrNumber: string
): Promise<OrderDTO | null> {
  const row = await prisma.order.findFirst({
    where: {
      OR: [{ id: idOrNumber }, { orderNumber: idOrNumber }],
    },
  });
  return row ? serializeOrder(row) : null;
}

export async function createPendingCheckoutOrder(
  input: CreateOrderInput
): Promise<{
  order: OrderDTO;
  orderID: string;
  paypalOrderId: string;
  mode: "paypal" | "demo";
}> {
  const { shippingAddress, items, discountCode, paymentMethod } = input;
  const priced = await priceAndValidateOrderItems(items, prisma, discountCode);
  const orderNumber = await generateNextOrderNumber();
  const paypal = await createPayPalOrder({
    orderNumber,
    subtotal: priced.subtotal,
    discountAmount: priced.discountAmount,
    shippingFee: priced.shippingFee,
    totalAmount: priced.totalAmount,
    items: priced.snapshots,
    shippingAddress,
    paymentMethod,
  });

  const created = await prisma.order.create({
    data: {
      orderNumber,
      paypalOrderId: paypal.id,
      customerName: shippingAddress.fullName,
      customerEmail: shippingAddress.email,
      shippingAddress: shippingAddress as unknown as Prisma.InputJsonValue,
      items: priced.snapshots as unknown as Prisma.InputJsonValue,
      subtotal: priced.subtotal,
      discountCode: priced.discountCode,
      discountAmount: priced.discountAmount,
      shippingFee: priced.shippingFee,
      totalAmount: priced.totalAmount,
      status: OrderStatus.PENDING,
    },
  });

  return {
    order: serializeOrder(created),
    orderID: paypal.id,
    paypalOrderId: paypal.id,
    mode: paypal.mode,
  };
}

export async function markPayPalOrderPaid(
  paypalOrderId: string
): Promise<OrderDTO> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { paypalOrderId },
    });

    if (!existing) {
      throw new Error(`Order not found for PayPal order ${paypalOrderId}`);
    }

    if (existing.status === OrderStatus.PAID) {
      return serializeOrder(existing);
    }

    if (existing.status === OrderStatus.CANCELLED) {
      throw new Error(`Order ${existing.orderNumber} was cancelled`);
    }

    const snapshots = existing.items as unknown as OrderItemSnapshot[];
    await decrementStockForSnapshots(tx, snapshots);

    const updated = await tx.order.update({
      where: { id: existing.id },
      data: { status: OrderStatus.PAID },
    });

    return serializeOrder(updated);
  });
}
