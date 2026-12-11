export type ProductCategory =
  | "CASES"
  | "IPAD_ACCESSORIES"
  | "MAC_ACCESSORIES"
  | "CHARGERS"
  | "CABLES"
  | "SCREEN_PROTECTORS"
  | "AUDIO";

export type OrderStatusType = "PENDING" | "PAID" | "SHIPPED" | "CANCELLED";

export interface ProductDTO {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  barcode: string | null;
  description: string;
  highlights: string[];
  price: number;
  compareAtPrice: number | null;
  category: ProductCategory;
  compatibleModels: string[];
  images: string[];
  stock: number;
  featured: boolean;
  rating: number;
  reviewCount: number;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  category: ProductCategory;
  selectedModel: string;
  quantity: number;
  stock: number;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode?: string;
  country: string;
}

export interface OrderItemSnapshot {
  productId: string;
  slug: string;
  name: string;
  selectedModel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  image: string;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  paypalOrderId: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: ShippingAddress;
  items: OrderItemSnapshot[];
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  status: OrderStatusType;
  trackingNumber: string | null;
  createdAt: string;
}

export type DiscountTypeValue = "PERCENT" | "FIXED";

export interface DiscountCodeDTO {
  id: string;
  code: string;
  description: string | null;
  type: DiscountTypeValue;
  value: number;
  minSubtotal: number | null;
  active: boolean;
  createdAt: string;
}
