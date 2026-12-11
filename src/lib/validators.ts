import { z } from "zod";

export const categoryEnum = z.enum([
  "CASES",
  "IPAD_ACCESSORIES",
  "MAC_ACCESSORIES",
  "CHARGERS",
  "CABLES",
  "SCREEN_PROTECTORS",
  "AUDIO",
]);

export const productQuerySchema = z.object({
  category: categoryEnum.optional(),
  model: z.string().trim().min(1).max(60).optional(),
  q: z.string().trim().max(100).optional(),
  sort: z
    .enum([
      "featured",
      "price-asc",
      "price-desc",
      "rating-desc",
      "rating-asc",
      "newest",
    ])
    .optional()
    .default("featured"),
  featured: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === "true" ? true : v === "false" ? false : undefined)),
});

export const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  email: z.string().trim().email("Valid email address is required").max(160),
  phone: z
    .string()
    .trim()
    .min(7, "Valid phone number is required")
    .max(24, "Phone number is too long")
    .regex(/^[+\d\s\-().]+$/, "Enter a valid phone number"),
  line1: z.string().trim().min(4, "Street address is required").max(200),
  line2: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().min(2, "City is required").max(100),
  state: z
    .string()
    .trim()
    .min(2, "State / Province / Emirate is required")
    .max(80),
  postalCode: z.string().trim().max(24).optional().or(z.literal("")),
  country: z.string().trim().min(2, "Country is required").max(80),
});

export const cartLineInputSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required"),
  selectedModel: z.string().trim().min(2, "Select an iPhone model").max(60),
  quantity: z.number().int().min(1).max(20),
});

export const createOrderSchema = z.object({
  shippingAddress: shippingAddressSchema,
  items: z
    .array(cartLineInputSchema)
    .min(1, "Your cart must contain at least one item")
    .max(25),
  discountCode: z.string().trim().max(40).optional().nullable(),
  paymentMethod: z.enum(["card", "paypal"]).optional().default("card"),
});

export const discountValidateSchema = z.object({
  code: z.string().trim().min(2, "Enter a promo code").max(40),
  subtotal: z.number().min(0),
});

export const adminDiscountCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Code must be at least 2 characters")
    .max(40)
    .transform((v) => v.toUpperCase().replace(/\s+/g, "")),
  description: z.string().trim().max(160).optional().nullable(),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.number().positive("Discount value must be greater than 0"),
  minSubtotal: z.number().min(0).optional().nullable(),
  active: z.boolean().default(true),
});

export const adminDiscountUpdateSchema = adminDiscountCreateSchema.partial();

export const captureOrderSchema = z.object({
  orderID: z.string().trim().min(4, "PayPal orderID is required"),
});

export const orderStatusEnum = z.enum([
  "PENDING",
  "PAID",
  "SHIPPED",
  "CANCELLED",
]);

export const adminOrderStatusSchema = z.object({
  status: orderStatusEnum,
  trackingNumber: z.string().trim().max(120).optional().nullable(),
});

export const adminProductCreateSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(160),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .max(180)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  sku: z.string().trim().max(80).nullable().optional(),
  barcode: z.string().trim().max(64).nullable().optional(),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  highlights: z
    .array(z.string().trim().min(2))
    .min(1, "Add at least one highlight"),
  price: z.number().positive("Price must be greater than 0"),
  compareAtPrice: z.number().positive().nullable().optional(),
  category: categoryEnum,
  compatibleModels: z
    .array(z.string().trim().min(2))
    .min(1, "Select at least one compatible iPhone model"),
  images: z
    .array(z.string().trim().url("Each image must be a valid URL"))
    .min(1, "Add at least one product image"),
  stock: z.number().int().min(0, "Stock cannot be negative"),
  featured: z.boolean().default(false),
  rating: z
    .number()
    .min(0, "Rating must be between 0 and 5")
    .max(5, "Rating must be between 0 and 5")
    .optional(),
  reviewCount: z
    .number()
    .int()
    .min(0, "Review count cannot be negative")
    .optional(),
});

export const adminProductUpdateSchema = adminProductCreateSchema.partial();

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CaptureOrderInput = z.infer<typeof captureOrderSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;
export type AdminProductCreateInput = z.infer<typeof adminProductCreateSchema>;
export type AdminProductUpdateInput = z.infer<typeof adminProductUpdateSchema>;
