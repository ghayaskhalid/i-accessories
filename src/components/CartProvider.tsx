"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { STORE_CONFIG } from "@/config/store";
import type { CartItem, DiscountTypeValue, ProductDTO } from "@/types/store";

export interface AppliedDiscount {
  code: string;
  description: string | null;
  type: DiscountTypeValue;
  value: number;
  minSubtotal: number | null;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  isHydrated: boolean;
  totalItems: number;
  subtotal: number;
  appliedDiscount: AppliedDiscount | null;
  discountAmount: number;
  promoError: string | null;
  applyingPromo: boolean;
  shippingFee: number;
  total: number;
  freeShippingProgress: number;
  amountToFreeShipping: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: ProductDTO, selectedModel: string, quantity?: number) => void;
  updateQuantity: (productId: string, selectedModel: string, quantity: number) => void;
  removeItem: (productId: string, selectedModel: string) => void;
  clearCart: () => void;
  applyPromoCode: (code: string) => Promise<boolean>;
  removePromoCode: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "i_accessories_cart_v1";
const PROMO_STORAGE_KEY = "i_accessories_promo_v1";

function computeDiscount(
  subtotal: number,
  discount: AppliedDiscount | null
): { amount: number; invalidReason: string | null } {
  if (!discount || subtotal <= 0) {
    return { amount: 0, invalidReason: null };
  }
  if (
    discount.minSubtotal !== null &&
    subtotal < discount.minSubtotal
  ) {
    return {
      amount: 0,
      invalidReason: `Code ${discount.code} requires at least $${discount.minSubtotal.toFixed(
        2
      )} subtotal`,
    };
  }
  const raw =
    discount.type === "PERCENT"
      ? (subtotal * Math.min(100, Math.max(0, discount.value))) / 100
      : Math.max(0, discount.value);
  const maxAllowed = Math.max(0, Number((subtotal - 0.01).toFixed(2)));
  return {
    amount: Math.min(maxAllowed, Number(raw.toFixed(2))),
    invalidReason: null,
  };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [appliedDiscount, setAppliedDiscount] =
    useState<AppliedDiscount | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
      const rawPromo = window.localStorage.getItem(PROMO_STORAGE_KEY);
      if (rawPromo) {
        const parsedPromo = JSON.parse(rawPromo) as AppliedDiscount;
        if (parsedPromo && typeof parsedPromo.code === "string") {
          setAppliedDiscount(parsedPromo);
        }
      }
    } catch {
      // Ignore invalid localStorage payload
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      if (appliedDiscount) {
        window.localStorage.setItem(
          PROMO_STORAGE_KEY,
          JSON.stringify(appliedDiscount)
        );
      } else {
        window.localStorage.removeItem(PROMO_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [appliedDiscount, isHydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (product: ProductDTO, selectedModel: string, quantity = 1) => {
      setItems((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.selectedModel === selectedModel
        );
        if (idx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(
            product.stock,
            updated[idx].quantity + quantity
          );
          updated[idx] = {
            ...updated[idx],
            stock: product.stock,
            quantity: nextQty,
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            image: product.images[0] ?? "",
            category: product.category,
            selectedModel,
            quantity: Math.min(product.stock, Math.max(1, quantity)),
            stock: product.stock,
          },
        ];
      });
      setIsOpen(true);
    },
    []
  );

  const updateQuantity = useCallback(
    (productId: string, selectedModel: string, quantity: number) => {
      setItems((prev) => {
        if (quantity <= 0) {
          return prev.filter(
            (i) => !(i.productId === productId && i.selectedModel === selectedModel)
          );
        }
        return prev.map((i) =>
          i.productId === productId && i.selectedModel === selectedModel
            ? { ...i, quantity: Math.min(i.stock, Math.max(1, quantity)) }
            : i
        );
      });
    },
    []
  );

  const removeItem = useCallback((productId: string, selectedModel: string) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && i.selectedModel === selectedModel)
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedDiscount(null);
    setPromoError(null);
  }, []);

  const subtotal = useMemo(
    () =>
      Number(
        items
          .reduce((sum, item) => sum + item.price * item.quantity, 0)
          .toFixed(2)
      ),
    [items]
  );

  const applyPromoCode = useCallback(
    async (rawCode: string): Promise<boolean> => {
      const cleaned = rawCode.trim().toUpperCase().replace(/\s+/g, "");
      if (!cleaned) {
        setPromoError("Enter a promo code");
        return false;
      }

      setApplyingPromo(true);
      setPromoError(null);
      try {
        const res = await fetch("/api/discounts/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: cleaned, subtotal }),
        });
        const json = (await res.json()) as {
          error?: string;
          discount?: AppliedDiscount;
        };
        if (!res.ok || !json.discount) {
          throw new Error(json.error ?? "Invalid discount code");
        }
        setAppliedDiscount({
          code: json.discount.code,
          description: json.discount.description,
          type: json.discount.type,
          value: json.discount.value,
          minSubtotal: json.discount.minSubtotal,
        });
        return true;
      } catch (err) {
        setPromoError(
          err instanceof Error ? err.message : "Could not apply promo code"
        );
        return false;
      } finally {
        setApplyingPromo(false);
      }
    },
    [subtotal]
  );

  const removePromoCode = useCallback(() => {
    setAppliedDiscount(null);
    setPromoError(null);
  }, []);

  const metrics = useMemo(() => {
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const threshold = STORE_CONFIG.shipping.freeShippingThreshold;
    const shippingFee =
      items.length === 0 || threshold <= 0 || subtotal >= threshold
        ? 0
        : STORE_CONFIG.shipping.standardFee;

    const discountCalc = computeDiscount(subtotal, appliedDiscount);
    const discountAmount = discountCalc.amount;
    const total =
      items.length === 0
        ? 0
        : Number(
            Math.max(0.01, subtotal - discountAmount + shippingFee).toFixed(2)
          );

    const amountToFreeShipping =
      threshold <= 0
        ? 0
        : Math.max(0, Number((threshold - subtotal).toFixed(2)));
    const freeShippingProgress =
      threshold <= 0
        ? items.length > 0
          ? 100
          : 0
        : Math.min(100, (subtotal / threshold) * 100);

    return {
      totalItems,
      subtotal,
      discountAmount,
      shippingFee,
      total,
      amountToFreeShipping,
      freeShippingProgress,
    };
  }, [items, subtotal, appliedDiscount]);

  const activePromoError = useMemo(() => {
    if (promoError) return promoError;
    if (items.length > 0 && appliedDiscount) {
      return computeDiscount(subtotal, appliedDiscount).invalidReason;
    }
    return null;
  }, [promoError, items.length, appliedDiscount, subtotal]);

  const value = useMemo(
    () => ({
      items,
      isOpen,
      isHydrated,
      appliedDiscount,
      promoError: activePromoError,
      applyingPromo,
      ...metrics,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      applyPromoCode,
      removePromoCode,
    }),
    [
      items,
      isOpen,
      isHydrated,
      appliedDiscount,
      activePromoError,
      applyingPromo,
      metrics,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      applyPromoCode,
      removePromoCode,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
