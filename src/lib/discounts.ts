import { DiscountCode } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { DiscountCodeDTO, DiscountTypeValue } from "@/types/store";

export function serializeDiscountCode(row: DiscountCode): DiscountCodeDTO {
  return {
    id: row.id,
    code: row.code,
    description: row.description ?? null,
    type: row.type as DiscountTypeValue,
    value: Number(row.value),
    minSubtotal: row.minSubtotal !== null ? Number(row.minSubtotal) : null,
    active: row.active,
    createdAt: row.createdAt.toISOString(),
  };
}

export function calculateDiscountAmount(
  subtotal: number,
  discount: {
    type: DiscountTypeValue;
    value: number;
    minSubtotal?: number | null;
  }
): { amount: number; error?: string } {
  if (subtotal <= 0) {
    return { amount: 0, error: "Add items to your cart before applying a code" };
  }

  if (
    discount.minSubtotal !== null &&
    discount.minSubtotal !== undefined &&
    subtotal < discount.minSubtotal
  ) {
    return {
      amount: 0,
      error: `Minimum order of $${discount.minSubtotal.toFixed(2)} required for this code`,
    };
  }

  const raw =
    discount.type === "PERCENT"
      ? (subtotal * Math.min(100, Math.max(0, discount.value))) / 100
      : Math.max(0, discount.value);

  // Keep payable total at least $0.01 for PayPal REST API v2 compatibility
  const maxAllowed = Math.max(0, Number((subtotal - 0.01).toFixed(2)));
  const amount = Math.min(maxAllowed, Number(raw.toFixed(2)));

  return { amount };
}

export async function resolveAndApplyDiscountCode(
  codeInput: string | null | undefined,
  subtotal: number
): Promise<{
  appliedCode: string | null;
  discountAmount: number;
  discountRecord: DiscountCodeDTO | null;
}> {
  const normalized = codeInput?.trim().toUpperCase();
  if (!normalized) {
    return { appliedCode: null, discountAmount: 0, discountRecord: null };
  }

  const record = await prisma.discountCode.findUnique({
    where: { code: normalized },
  });

  if (!record || !record.active) {
    throw new Error(`Discount code "${normalized}" is invalid or inactive`);
  }

  const dto = serializeDiscountCode(record);
  const calc = calculateDiscountAmount(subtotal, dto);
  if (calc.error) {
    throw new Error(calc.error);
  }

  return {
    appliedCode: dto.code,
    discountAmount: calc.amount,
    discountRecord: dto,
  };
}
